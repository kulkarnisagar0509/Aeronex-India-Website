import * as THREE from "three";

/** Building blocks used by both the page-wide stage and the product viewer. */

export type Panel = [at: THREE.Vector3, w: number, h: number, color: string, power: number];
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const rest = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Resolves once every shader requested so far has linked, without holding up the page. */
async function linked(renderer: THREE.WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext, until = performance.now() + 5000;
  if (gl.getExtension("KHR_parallel_shader_compile")) {
    while (performance.now() < until && !gl.isContextLost() && !(renderer.info.programs ?? []).every((p) => (p as unknown as { isReady(): boolean }).isReady())) await rest(12);
    return;
  }
  // Firefox cannot be asked about a shader, but it can say when its queue has drained
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  while (fence && performance.now() < until && !gl.isContextLost() && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) await rest(16);
  gl.deleteSync(fence);
}

/**
 * Requests the shaders a scene needs, shadow pass included, then waits for them off the main thread.
 * three's own compileAsync leaves out the shadow shaders, which otherwise freeze the first frame.
 */
export async function prepare(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const batch = !!renderer.getContext().getExtension("KHR_parallel_shader_compile");
  if (!batch) {
    // Firefox links in the same process that draws the page: one shader at a time, with frames in between
    const mats = new Set<THREE.Material>(), solo = new THREE.Scene();
    const meshes: THREE.Mesh[] = [];
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || Array.isArray(o.material) || mats.has(o.material)) return;
      mats.add(o.material);
      meshes.push(o);
    });
    for (const m of meshes) {
      const had = renderer.info.programs?.length;
      const twin = new THREE.Mesh(m.geometry, m.material);
      twin.receiveShadow = m.receiveShadow;
      renderer.compile(solo.clear().add(twin), camera, scene);
      if (renderer.info.programs?.length !== had) await linked(renderer);
      if (renderer.getContext().isContextLost()) return;
    }
  }
  renderer.compile(scene, camera);
  const real = renderer.renderBufferDirect, asked = new Set<string>(), one = new THREE.Scene();
  renderer.renderBufferDirect = (_c, _s, geometry, material) => {
    const key = material.uuid + material.side;
    if (!(material instanceof THREE.MeshDepthMaterial) || asked.has(key)) return;
    asked.add(key);
    one.clear().add(new THREE.Mesh(geometry, material));
    renderer.compile(one, camera, scene); // the lit scene decides which variant is needed
  };
  // parts that are hidden or out of view now will need their shadow shaders later
  const kept: [THREE.Object3D, boolean, boolean][] = [];
  scene.traverse((o) => {
    if (o instanceof THREE.Light || (o.visible && !o.frustumCulled)) return;
    kept.push([o, o.visible, o.frustumCulled]);
    o.visible = true;
    o.frustumCulled = false;
  });
  try {
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  } finally {
    for (const [o, v, f] of kept) Object.assign(o, { visible: v, frustumCulled: f });
    renderer.renderBufferDirect = real;
    renderer.shadowMap.needsUpdate = true;
  }
  await linked(renderer);
}

/** Image-based light made from a few glowing panels. Keeps its render targets so they can be freed. */
export function makeEnv(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const targets: THREE.WebGLRenderTarget[] = [];
  return {
    async from(panels: Panel[], ambient: string) {
      const s = new THREE.Scene();
      s.background = new THREE.Color(ambient);
      const meshes = panels.map(([p, w, h, c, i]) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }),
        );
        m.position.copy(p);
        m.lookAt(0, 0, 0);
        s.add(m);
        return m;
      });
      // a first pass that only asks for the filter shaders, so the real one does not wait on them
      const draw = renderer.render;
      renderer.render = (what, cam) => void renderer.compile(what, cam);
      try {
        pmrem.fromScene(s, 0.02).dispose();
      } finally {
        renderer.render = draw;
      }
      await linked(renderer);
      const target = pmrem.fromScene(s, 0.02);
      targets.push(target);
      meshes.forEach((m) => {
        m.geometry.dispose();
        m.material.dispose();
      });
      return target.texture;
    },
    dispose() {
      targets.forEach((t) => t.dispose());
      pmrem.dispose();
    },
  };
}
export const STUDIO_PANELS: Panel[] = [
  [V(0, 9, 1), 9, 4, "#ffffff", 8], [V(-9, 3, 3), 2.4, 9, "#bcd0ff", 7], [V(9, 3.5, 1), 1.6, 9, "#dfe8ff", 6],
  [V(5, 2, -10), 10, 2.5, "#ffb050", 5], [V(-4, 1, 11), 8, 3, "#7c93c4", 1.9],
];

export function shadowLight(light: THREE.DirectionalLight, span: number, res: number) {
  light.castShadow = true;
  light.shadow.mapSize.setScalar(res);
  Object.assign(light.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 70 });
  light.shadow.radius = 4;
  light.shadow.bias = -0.0003;
  light.shadow.normalBias = 0.045;
}

/** Dark studio backdrop with a soft glow behind the subject. */
export function makeBackdrop() {
  const glow = { uC: { value: new THREE.Vector2(0.5, 0.55) }, uRes: { value: new THREE.Vector2(1, 1) } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: glow, depthWrite: false,
    vertexShader: `void main(){ gl_Position=vec4(position.xy,1.,1.); }`,
    fragmentShader: /* glsl */ `uniform vec2 uC,uRes;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec2 d=(gl_FragCoord.xy/uRes-uC)*vec2(min(uRes.x/uRes.y,1.8),1.);
      vec3 c=mix(vec3(.018,.027,.05), vec3(.19,.245,.35), exp(-dot(d,d)*4.2));
      gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/200., 1.); }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return { mesh, glow };
}

export interface RotorOwner { spin: number }
interface Rotor { o: THREE.Object3D; blades: THREE.Object3D; disc: THREE.Object3D; dir: number; owner: RotorOwner }
export function makeRotors() {
  const rotors: Rotor[] = [];
  return {
    /** Registers every rotor under root and returns the handle that sets their speed. */
    own(root: THREE.Object3D, spin = 1): RotorOwner {
      const owner = { spin };
      root.traverse((o) => {
        if (o.userData.rotor)
          rotors.push({ o, blades: o.getObjectByName("blades")!, disc: o.getObjectByName("disc")!, dir: o.userData.rotor, owner });
      });
      return owner;
    },
    turn(dt: number, still: boolean) {
      for (const q of rotors) {
        const s = still ? 0 : q.owner.spin;
        q.disc.visible = s > 0.4;
        q.blades.visible = s <= 0.55;
        q.o.rotation.y += q.dir * dt * (s > 0.4 ? 17 : s * 9);
      }
    },
  };
}

/** Pulls the surveillance quadcopter apart along its assembly order. e runs 0 (assembled) to 1. */
export function explodeQuad(parts: Record<string, THREE.Object3D>, rest: Map<THREE.Object3D, THREE.Vector3>, e: number) {
  const move = (o: THREE.Object3D, y: number, z = 0) => {
    const r = rest.get(o)!;
    o.position.set(r.x, r.y + y * e, r.z + z * e);
  };
  move(parts.upper, 0.82);
  move(parts.core, 0.3);
  move(parts.lower, -0.18);
  move(parts.gimbal, -0.42, 0.25);
  move(parts.legs, -0.62);
  parts.arms.children.forEach((c) => c.position.copy(c.userData.dir as THREE.Vector3).multiplyScalar(0.5 * e));
}
export const restOf = (parts: Record<string, THREE.Object3D>) => new Map(Object.values(parts).map((o) => [o, o.position.clone()]));

/** Frees every geometry, material, texture and shadow map reachable from the scenes, then the context itself. */
export function disposeAll(renderer: THREE.WebGLRenderer, scenes: THREE.Scene[], materials: THREE.Material[], more: { dispose(): void }[] = []) {
  const seen = new Set<{ dispose(): void }>(more);
  const material = (m: THREE.Material) => {
    seen.add(m);
    const held: unknown[] = Object.values(m);
    if (m instanceof THREE.ShaderMaterial) held.push(...Object.values(m.uniforms).map((u) => u.value));
    for (const x of held) if (x instanceof THREE.Texture) seen.add(x);
  };
  materials.forEach(material);
  for (const s of scenes)
    s.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) seen.add(m.geometry);
      if (m.material) [m.material].flat().forEach(material);
      if (o instanceof THREE.DirectionalLight) o.dispose();
    });
  seen.forEach((x) => x.dispose());
  renderer.dispose();
  // browsers cap live contexts (Safari hardest), so hand this one back now instead of at garbage collection
  renderer.forceContextLoss();
}
