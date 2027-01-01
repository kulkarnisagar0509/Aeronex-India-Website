import * as THREE from "three";
import { heavyLift, payloadHexa, surveillanceQuad, vtol, type Aircraft } from "./aircraft";
import { loadDecal, makeMaterials, radial } from "./materials";
import { Spring } from "./motion";
import { STUDIO_PANELS, disposeAll, explodeQuad, makeBackdrop, makeEnv, makeRotors, restOf, shadowLight, type RotorOwner, prepare } from "./shared";

/**
 * A single aircraft on a turntable. Draws only while something is moving and the viewer is on screen,
 * so an untouched model costs nothing.
 */
export interface ViewerOptions {
  canvas: HTMLCanvasElement;
  reduced: boolean;
  craft: number;
  onReady: () => void;
  onSlow: () => void;
  /** Screen position of each named part after every frame. Surveillance aircraft only. */
  onAnchors?: (at: { x: number; y: number }[], spread: number) => void;
}
export interface Viewer {
  show(i: number): void;
  aim(view: View): void;
  turn(by: number): void;
  rotors(on: boolean): void;
  lines(on: boolean): void;
  explode(amount: number): void;
  dispose(): void;
}
export type View = "angle" | "front" | "side" | "top";

const { lerp, clamp, damp, smootherstep } = THREE.MathUtils;
const VIEWS: Record<View, [yaw: number, pitch: number]> = { angle: [0.55, 0.24], front: [0, 0.03], side: [-Math.PI / 2, 0.03], top: [0, 1.5] };
const MAKERS = [surveillanceQuad, payloadHexa, vtol, heavyLift];
const FEET = [1.2, 1.47, 0.75, 1.42];
/** Parts called out in the exploded view, and where on each the label points. */
const ANCHORS: [part: string, at: THREE.Vector3][] = [
  ["upper", new THREE.Vector3(0.32, 0.2, 0.1)], ["core", new THREE.Vector3(0.24, 0, 0.2)], ["arm", new THREE.Vector3(1.22, -0.22, 1.22)],
  ["gimbal", new THREE.Vector3(0.12, -0.15, 0.1)], ["legs", new THREE.Vector3(0.72, -1.15, 0.3)],
];
const INK = "#050912";

export async function createViewer({ canvas, reduced, craft, onReady, onSlow, onAnchors }: ViewerOptions): Promise<Viewer> {
  const decals = await Promise.all([loadDecal("/brand/logo-stacked-white.svg"), loadDecal("/brand/logo-stacked-navy.svg")]);
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(INK);
  let dpr = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2);
  renderer.setPixelRatio(dpr);

  const mats = makeMaterials(...decals);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 80);
  const env = makeEnv(renderer);
  scene.environment = await env.from(STUDIO_PANELS, "#0a1020");
  const { mesh: backdrop, glow } = makeBackdrop();
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(17, 12).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(125,150,200,.4)"], [0.45, "rgba(90,115,165,.16)"], [1, "rgba(60,80,130,0)"]]), transparent: true, depthWrite: false }),
  );
  pool.position.y = -0.008;
  pool.renderOrder = 2;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.5, color: "#02040a", depthWrite: false }));
  floor.receiveShadow = true;
  floor.renderOrder = 3;
  const lamp = new THREE.DirectionalLight("#ffffff", 2.6);
  lamp.position.set(3.5, 9, 4);
  shadowLight(lamp, 5, small ? 1024 : 2048);
  scene.add(backdrop, pool, floor, lamp);

  /* ---------------- aircraft, built the first time each is shown ---------------- */
  interface Model { a: Aircraft; pivot: THREE.Group; foot: number; mid: number; across: number; tall: number; flat: number; owner: RotorOwner; rest: Map<THREE.Object3D, THREE.Vector3>; drawn: boolean }
  const rig = makeRotors();
  const models: (Model | undefined)[] = [];
  const model = (i: number) => (models[i] ??= build(i));
  function build(i: number): Model {
    const a = MAKERS[i](mats);
    const box = new THREE.Box3().setFromObject(a.root), size = box.getSize(new THREE.Vector3());
    const pivot = new THREE.Group();
    pivot.add(a.root);
    pivot.visible = false;
    scene.add(pivot);
    return {
      a, pivot, foot: FEET[i], mid: (box.max.y + box.min.y) / 2, tall: size.y, flat: size.z,
      across: Math.max(size.x, size.z), owner: rig.own(a.root, 0), rest: restOf(a.parts), drawn: false,
    };
  }

  /* ---------------- line drawing: hidden-line edges over flat fills ---------------- */
  const fill = new THREE.MeshBasicMaterial({ color: "#0a1428", toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const ink = new THREE.LineBasicMaterial({ color: "#c5d4ef", toneMapped: false });
  // smooth surfaces have no hard edges: their outline is the back faces, pushed out by a pixel or so
  const rim = new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uRes: glow.uRes, uC: { value: new THREE.Color("#c5d4ef") }, uPx: { value: 1.3 } },
    vertexShader: `uniform vec2 uRes; uniform float uPx; void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.);
      vec2 n = (projectionMatrix * vec4(normalMatrix * normal, 0.)).xy; p.xy += normalize(n + 1e-5) * uPx * 2. / uRes * p.w; gl_Position = p; }`,
    fragmentShader: `uniform vec3 uC; void main(){ gl_FragColor = vec4(uC,1.);
      #include <colorspace_fragment>
    }`,
  });
  // the VTOL's white surfaces are wound the other way round
  const rimIn = rim.clone();
  rimIn.side = THREE.FrontSide;
  rimIn.uniforms.uRes = glow.uRes;
  function drawLines(m: Model, on: boolean) {
    if (on === m.drawn) return;
    m.drawn = on;
    const meshes: THREE.Mesh[] = [];
    m.a.root.traverse((o) => {
      if (o instanceof THREE.Mesh && o.name !== "disc" && o.material !== rim && o.material !== rimIn) meshes.push(o);
    });
    for (const o of meshes) {
      const d = (o.userData.drawing ??= { real: o.material, edges: null }) as { real: THREE.Material; edges: THREE.Group | null };
      const decal = d.real === mats.decalNavy || d.real === mats.decalWhite || d.real === mats.lamp;
      if (!decal && !d.edges) {
        d.edges = new THREE.Group();
        d.edges.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 26), ink), new THREE.Mesh(o.geometry, d.real === mats.white ? rimIn : rim));
        o.add(d.edges);
      }
      if (d.edges) d.edges.visible = on;
      o.material = on ? fill : d.real;
      o.visible = !(on && decal);
    }
  }

  /* ---------------- state ---------------- */
  let now = craft, was = craft, dir = 1, wantLines = false, wantRotors = false, wantSpread = 0;
  const swap = new Spring(1, 0.6), yaw = new Spring(VIEWS.angle[0], 0.55), pitch = new Spring(VIEWS.angle[1], 0.55), spread = new Spring(0, 0.5);
  const goal = { yaw: VIEWS.angle[0], pitch: VIEWS.angle[1] };
  const drag = { on: false, x: 0, y: 0, v: 0 };
  let W = 1, H = 1, raf = 0, last = 0, alive = true, seen = true, linked = false, ready = false;
  const look = new THREE.Vector3(), tmp = new THREE.Vector3();
  const points = ANCHORS.map(() => ({ x: 0, y: 0 }));

  const request = () => {
    if (!raf && alive && seen && linked) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  };

  /** Distance at which the model fills the frame. */
  const fit = (m: Model) => {
    const t = Math.tan((camera.fov * Math.PI) / 360), e = spread.value;
    const up = lerp(m.tall, m.flat, Math.sin(clamp(pitch.value, 0, 1.5))) + e * 1.5;
    return Math.max((m.across * (1 + e * 0.16)) / (2 * t * camera.aspect), up / (2 * t)) * 1.1 + m.across * 0.42;
  };

  const place = (m: Model, x: number, turn: number) => {
    m.pivot.visible = true;
    m.pivot.position.set(x, m.foot + spread.value * 0.5, -Math.abs(x) * 0.25);
    m.pivot.rotation.y = yaw.value + turn;
  };

  function draw() {
    const a = model(was), b = model(now), t = swap.value;
    for (const m of models) if (m) m.pivot.visible = false;
    const reach = 11;
    if (t < 1 && was !== now) place(a, -dir * t * reach, -dir * t * 1.1);
    place(b, dir * (1 - t) * reach, dir * (1 - t) * 1.1);
    for (const m of new Set([a, b])) drawLines(m, wantLines);
    if (now === 0 || was === 0) explodeQuad(model(0).a.parts, model(0).rest, spread.value);

    const dist = lerp(fit(a), fit(b), was === now ? 1 : t), y = lerp(a.foot + a.mid, b.foot + b.mid, t) + spread.value * 0.62;
    look.set(0, y, 0);
    camera.position.set(0, y + Math.sin(pitch.value) * dist, Math.cos(pitch.value) * dist);
    camera.lookAt(look);
    backdrop.visible = pool.visible = floor.visible = !wantLines;
    renderer.getDrawingBufferSize(glow.uRes.value);
    rim.uniforms.uPx.value = 1.1 * dpr;
    rimIn.uniforms.uPx.value = -1.1 * dpr;
    renderer.shadowMap.needsUpdate = !wantLines;
    renderer.render(scene, camera);

    if (onAnchors && now === 0) {
      ANCHORS.forEach(([part, at], i) => {
        const o = part === "arm" ? b.a.parts.arms.children[0].children[0] : b.a.parts[part];
        o.localToWorld(tmp.copy(at)).project(camera);
        points[i].x = ((tmp.x + 1) / 2) * W;
        points[i].y = ((1 - tmp.y) / 2) * H;
      });
      onAnchors(points, spread.value);
    }
  }

  const budget = { sum: 0, n: 0, slow: 0 };
  function pace(raw: number) {
    if (raw > 1) return;
    budget.sum += raw;
    if (++budget.n < 30) return;
    const avg = budget.sum / budget.n;
    budget.sum = budget.n = 0;
    if (avg < 0.026) return void (budget.slow = 0);
    if (dpr > 0.75) {
      dpr = Math.max(0.75, dpr * 0.8);
      renderer.setPixelRatio(dpr);
      resize();
    } else if (avg > 0.075 && ++budget.slow >= 2) onSlow();
  }

  const to = (s: Spring, v: number, dt: number) => {
    if (reduced) s.set(v);
    else s.to(v, dt);
    return s.value !== v;
  };
  function tick(t: number) {
    raf = 0;
    if (!alive) return;
    const raw = last ? (t - last) / 1000 : 0, dt = last ? Math.min(0.05, raw) : 1 / 60;
    last = t;
    if (!drag.on && Math.abs(drag.v) > 0.002) {
      goal.yaw += drag.v * dt;
      drag.v = reduced ? 0 : damp(drag.v, 0, 3, dt);
    } else if (!drag.on) drag.v = 0;
    if (drag.on) { yaw.set(goal.yaw); pitch.set(goal.pitch); }
    const moving = [to(swap, 1, dt), to(yaw, goal.yaw, dt), to(pitch, goal.pitch, dt), to(spread, now === 0 ? wantSpread : 0, dt)].some(Boolean);
    const own = model(now).owner, fast = wantRotors && !wantLines ? 1 : 0;
    own.spin = reduced ? fast : damp(own.spin, fast, 2.6, dt);
    if (Math.abs(own.spin - fast) < 0.01) own.spin = fast;
    for (const m of models) if (m && m.owner !== own) m.owner.spin = 0;
    rig.turn(dt, false);
    draw();
    if (raw) pace(raw);
    if (!alive) return;
    if (!ready) {
      ready = true;
      onReady();
    }
    if (moving || own.spin > 0 || drag.v) raf = requestAnimationFrame(tick);
  }

  function resize() {
    W = canvas.clientWidth || 1;
    H = canvas.clientHeight || 1;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    // sizing clears the canvas: draw in the same frame so it never blinks
    if (ready) draw();
    else request();
  }
  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) request();
    else {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  });

  const events = new AbortController(), signal = events.signal;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    Object.assign(drag, { on: true, x: e.clientX, y: e.clientY, v: 0 });
    canvas.setPointerCapture(e.pointerId);
  }, { signal });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag.on) return;
    const d = (e.clientX - drag.x) * 0.0085;
    goal.yaw += d;
    drag.v = lerp(drag.v, d * 60, 0.35);
    // on touch, vertical movement belongs to the page
    if (e.pointerType === "mouse") goal.pitch = clamp(goal.pitch + (e.clientY - drag.y) * 0.006, 0.02, 1.5);
    drag.x = e.clientX;
    drag.y = e.clientY;
    request();
  }, { signal });
  for (const end of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    canvas.addEventListener(end, () => {
      drag.on = false;
      request();
    }, { signal });

  await new Promise((r) => setTimeout(r));
  model(now).pivot.visible = true; // so its shadow shaders are requested too
  resize();
  await prepare(renderer, scene, camera);
  linked = true;
  ro.observe(canvas);
  io.observe(canvas);
  request();

  // the others are prepared one at a time once the page has settled
  const later = window.setInterval(() => {
    const next = MAKERS.findIndex((_, i) => !models[i]);
    if (next < 0 || onAnchors) return clearInterval(later);
    if (!raf) model(next);
  }, 900);

  return {
    show(i) {
      if (i === now) return;
      was = now;
      dir = i > now ? 1 : -1;
      now = i;
      swap.set(0);
      request();
    },
    aim(view) {
      const [y, p] = VIEWS[view];
      goal.yaw = y + Math.round((goal.yaw - y) / (2 * Math.PI)) * 2 * Math.PI;
      goal.pitch = p;
      drag.v = 0;
      request();
    },
    turn(by) {
      goal.yaw += by;
      request();
    },
    rotors(on) {
      wantRotors = on;
      request();
    },
    lines(on) {
      wantLines = on;
      request();
    },
    explode(amount) {
      wantSpread = smootherstep(amount, 0, 1);
      request();
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      clearInterval(later);
      ro.disconnect();
      io.disconnect();
      events.abort();
      env.dispose();
      disposeAll(renderer, [scene], [...Object.values(mats), fill, ink, rim, rimIn]);
    },
  };
}
