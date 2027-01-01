import * as THREE from "three";
import { heavyLift, payloadHexa, surveillanceQuad, vtol, type Aircraft } from "./aircraft";
import { SUN, loadTerrain, makeNoise, makeSky, makeTerrain } from "./field";
import { loadDecal, makeMaterials, radial } from "./materials";
import { logistics, protection, relay, survey, type Mission } from "./missions";
import { measures } from "@/content/site";
import { Spring, stepAt } from "./motion";
import { STUDIO_PANELS, V, disposeAll, explodeQuad, makeBackdrop, makeEnv, makeRotors, restOf, shadowLight, prepare } from "./shared";

const { lerp, clamp, damp, smoothstep, smootherstep } = THREE.MathUtils;

export interface EngineOptions {
  canvas: HTMLCanvasElement;
  reduced: boolean;
  /** "home" runs every scene; "map" only the mission map. */
  scene?: "home" | "map";
  /** The opening scene is on screen. */
  onReady: () => void;
  /** Every scene is built. */
  onBuilt: () => void;
  /** This device cannot keep up, even at the lowest quality. */
  /** Skip the fly-in, because a still of the finished pose is already on screen. */
  calm?: boolean;
  onSlow: () => void;
}
export interface Engine {
  setTech(i: number): void;
  dispose(): void;
}

/* ---- technology close-ups. Positions are relative to the aircraft centre ---- */
interface Shot { pos: THREE.Vector3; look: THREE.Vector3; explode: number; swarm: number; yaw: number; fly: number }
const TECH: Shot[] = [
  { pos: V(0.95, -0.75, 2.5), look: V(0, -0.42, 0.2), explode: 0, swarm: 0, yaw: 0.1, fly: 1 },
  { pos: V(-1.9, -0.1, 3.7), look: V(0, -0.3, 0), explode: 0, swarm: 0, yaw: 0.5, fly: 1 },
  { pos: V(1.7, 1.55, -2.3), look: V(0, 0.22, -0.25), explode: 0, swarm: 0, yaw: 0.2, fly: 1 },
  { pos: V(-3.5, 4.2, 15), look: V(0, 0.2, -2.5), explode: 0, swarm: 1, yaw: 0.35, fly: 1 },
  { pos: V(2.2, -2.7, 7.4), look: V(0, 0.15, 0), explode: 0, swarm: 0, yaw: -0.35, fly: 1 },
  { pos: V(4.3, 1.8, 8.3), look: V(0, -0.1, 0), explode: 1, swarm: 0, yaw: 0.25, fly: 0 },
  { pos: V(-3.5, 4.4, 7.3), look: V(0, -0.1, 0), explode: 0.55, swarm: 0, yaw: -0.2, fly: 0 },
];
const FORMATION = [V(-2.7, 1.1, -5.2), V(4.3, 0.7, -4.2), V(1.3, 2.1, -10), V(8.2, 1.6, -9.2)];
const HERO_ALT = 45;
const CRUISE = V(-30, 58, -8);

/** Learns the display's frame interval while the stage loads, before the GPU is busy. Seconds. */
function measureRefresh() {
  const seen: number[] = [];
  let prev = 0, id = requestAnimationFrame(function sample(t) {
    if (prev) seen.push(t - prev);
    prev = t;
    id = requestAnimationFrame(sample);
  });
  return () => {
    cancelAnimationFrame(id);
    if (seen.length < 8) return 1 / 60;
    seen.sort((a, b) => a - b);
    return clamp(seen[Math.floor(seen.length * 0.3)] / 1000, 1 / 60, 1 / 30);
  };
}

export async function createEngine({ canvas, reduced, scene = "home", calm = false, onReady, onBuilt, onSlow }: EngineOptions): Promise<Engine> {
  const map = scene === "map";
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  // for scripts/render-stills.cjs: "land" is the landscape alone, "fleet" the four aircraft parked in line
  const still = document.documentElement.dataset.plate;
  const plate = still === "land", fleet = still === "fleet";

  const refresh = measureRefresh();
  const terrainReady = loadTerrain(640, small ? 230 : 340);
  const decalsReady = Promise.all([loadDecal("/brand/logo-stacked-white.svg"), loadDecal("/brand/logo-stacked-navy.svg")]);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = fleet ? 1.7 : 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor("#050912");
  let dpr = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75);
  renderer.setPixelRatio(dpr);

  let alive = true;
  /** Yields to the browser between build steps so input and animation never stall. */
  const pause = () => new Promise<void>((done) => setTimeout(done));

  const mats = makeMaterials(...(await decalsReady));
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 1600);

  /* ---------------- image-based light ---------------- */
  await pause();
  const env = makeEnv(renderer);
  const rotors = makeRotors();
  const own = rotors.own;
  /** Shadows follow every frame, or every other frame once quality has had to step down. */
  let frames = 0, thrifty = false;
  const castShadows = () => (renderer.shadowMap.needsUpdate = !thrifty || frames % 2 === 0);

  /* ---------------- field scene, first stage: what the opening screen needs ---------------- */
  const field = new THREE.Scene();
  field.environment = await env.from([
    [V(6, 1.4, -14), 26, 2.6, "#ff9a3c", 9], [V(-8, 5, 9), 8, 6, "#8fb0ff", 5.5], [V(0, 14, 0), 16, 16, "#2a4a90", 1.7],
    [V(10, 3, 6), 2, 8, "#6d93e6", 3],
  ], "#070e20");
  const sun = new THREE.DirectionalLight("#ffb163", 5.5);
  sun.position.copy(SUN).setY(0.32).multiplyScalar(50);
  const key = new THREE.DirectionalLight("#b4ccff", 3.8);
  shadowLight(key, 4.2, small ? 1024 : 1536);
  const mapLight = new THREE.DirectionalLight("#cfe0ff", 0);
  mapLight.position.set(-30, 60, 40);
  field.add(sun, key, key.target, mapLight);

  await pause();
  const quad = surveillanceQuad(mats);
  await pause();
  const hero = quad.root.clone();
  own(hero);
  const lampGlow = new THREE.SpriteMaterial({
    map: radial([[0, "rgba(255,220,170,1)"], [0.2, "rgba(240,170,80,.45)"], [1, "rgba(240,160,60,0)"]]),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7,
  });
  for (const a of [1, 3, 5, 7]) {
    const s = new THREE.Sprite(lampGlow);
    s.position.set(Math.sin((a * Math.PI) / 4) * 1.84, 0.04, Math.cos((a * Math.PI) / 4) * 1.84);
    s.scale.setScalar(0.26);
    hero.add(s);
  }
  const heroGimbal = hero.getObjectByName("gimbal-yaw");
  field.add(hero);

  const terrainData = await terrainReady;
  const noise = makeNoise(terrainData);
  const terrain = makeTerrain(terrainData, noise);
  await pause();
  const sky = makeSky(noise);
  field.add(sky.mesh, terrain.mesh);

  /* ---------------- page state ---------------- */
  const el = (id: string) => document.getElementById(id);
  const sections = { hero: el("top"), aircraft: el("aircraft"), compare: el("compare"), tech: el("technology"), missions: el("missions"), contact: el("contact") };
  type Rects = Record<keyof typeof sections, DOMRect | undefined>;
  const labels = Array.from(document.querySelectorAll<HTMLElement>("[data-map-label]")).map((node) => {
    const [m, i] = node.dataset.mapLabel!.split(":").map(Number);
    return { node, m, i, w: 0, x: 0, y: 0, clear: 1, shown: false };
  });
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const drag = { on: false, x: 0, yaw: 0, v: 0 };
  let tech = 0;
  // scroll-linked values follow closely; stepped values glide on a spring and always come to rest
  const S = { hero: 0, compare: 0, enter: 0, contact: 0, craft: new Spring(0, 0.62), mission: new Spring(0, 0.8), init: false };
  let W = 0, H = 0, raf = 0, last = performance.now(), time = 0, born = -1;

  const resize = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    labels.forEach((l) => (l.w = 0));
    renderer.setSize(W, H, false);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const events = new AbortController();
  const on = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void) =>
    window.addEventListener(type, fn, { passive: true, signal: events.signal });
  on("pointermove", (e) => {
    if (e.pointerType === "mouse") {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    }
    if (!drag.on) return;
    const d = (e.clientX - drag.x) * 0.0075;
    drag.x = e.clientX;
    drag.yaw += d;
    drag.v = lerp(drag.v, d * 60, 0.4);
  });
  on("pointerup", () => (drag.on = false));
  on("pointercancel", () => (drag.on = false));
  sections.aircraft?.addEventListener("pointerdown", (e) => {
    if ((e.target as HTMLElement).closest("a,button")) return;
    Object.assign(drag, { on: true, x: e.clientX, v: 0 });
  }, { signal: events.signal });

  /** Frame the subject beside the copy on wide screens, above it on tall ones. */
  const frame = (wideX: number, wideY: number, tallY: number, fov: number) => {
    const wide = W / H > 1.05;
    const short = !wide && H < 740; // small phones: lift the subject clear of the copy
    camera.aspect = W / H;
    camera.fov = wide ? fov : Math.min(short ? 78 : 66, fov * clamp(1.28 / (W / H), 1, 2.1) * (short ? 1.2 : 1));
    camera.setViewOffset(W, H, wide ? -wideX * W : 0, -(wide ? wideY : tallY - (short ? 0.055 : 0)) * H, W, H);
    camera.updateProjectionMatrix();
    return wide;
  };
  /** Idle motion that disappears for visitors who prefer less of it. */
  const sway = (speed: number, amount: number, phase = 0) => (reduced || plate ? 0 : Math.sin(time * speed + phase) * amount);
  const keyOn = (p: THREE.Vector3, height: number) => {
    key.position.copy(p).add(tmp.set(-6.4, height, 7.2));
    key.target.position.copy(p);
    castShadows();
  };

  const tmp = V(0, 0, 0), tmp2 = V(0, 0, 0), look = V(0, 0, 0);

  function drawHero(dt: number) {
    terrain.uniforms.uContour.value = sky.uniforms.uContour.value = 0;
    terrain.uniforms.uDay.value = sky.uniforms.uDay.value = 0;
    terrain.uniforms.uFog.value = 0.0105;
    sky.uniforms.uTime.value = plate ? 0 : time;
    mapLight.intensity = 0;
    sun.intensity = 5.5;
    hero.visible = !plate;
    if (world) {
      world.cruiser.visible = false;
      world.missions.forEach((m) => (m.group.visible = false));
    }

    const t = clamp((time - born) / 2.8, 0, 1);
    const intro = reduced || plate || calm ? 1 : 1 - Math.pow(1 - t, 4);
    const p = smootherstep(S.hero, 0, 1);
    frame(0.185 * (1 - p), -0.085 * (1 - p), -0.15, 30);
    hero.position.set(
      sway(0.53, 0.05) + (1 - intro) * 5, HERO_ALT + sway(1.05, 0.045) + (1 - intro) * 1.2 + p * p * 1.7, -(1 - intro) * 26 + p * p * 6.2);
    // pitch and roll follow the lateral drift, the way a hovering aircraft corrects itself
    hero.rotation.set(
      0.1 + pointer.sy * 0.08 + p * 0.34 + sway(0.9, 0.012),
      -0.42 + pointer.sx * 0.28 + p * 0.42 + (1 - intro) * 0.9,
      sway(0.53, 0.022, Math.PI / 2) - pointer.sx * 0.06 + (1 - intro) * 0.2, "YXZ");
    if (heroGimbal) heroGimbal.rotation.y = damp(heroGimbal.rotation.y, 0.42 - pointer.sx * 0.5, 3, dt);
    camera.position.set(0.4 + pointer.sx * 0.12, HERO_ALT + 0.62 - p * 1.9, 9.4 - p * 0.9);
    camera.lookAt(look.set(0, HERO_ALT - 0.12 + p * 0.55, 0));
    if (!plate) keyOn(hero.position, 7.4);
    renderer.render(field, camera);
  }

  /* ---------------- second stage: everything below the opening screen ---------------- */
  type World = Awaited<ReturnType<typeof buildWorld>>;
  type Studio = Awaited<ReturnType<typeof buildStudio>>;
  let world: World | null = null;
  /** Draws one pixel, so buffers, textures and shadow programs reach the GPU before they are needed on screen. */
  const warm = (s: THREE.Scene) => {
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(s, camera);
    renderer.setScissorTest(false);
  };

  async function buildWorld() {
    const sVtol = map ? null : vtol(mats);
    await pause();
    const sHeavy = heavyLift(mats);
    await pause();

    /* missions and closing flight share the field scene */
    const mini = (a: Aircraft, scale: number) => {
      const c = a.root.clone();
      const g = new THREE.Group();
      c.scale.setScalar(scale);
      g.add(c);
      own(c);
      return g;
    };
    const missions: Mission[] = [];
    for (const make of [
      () => survey(mini(quad, 2.1)), () => logistics(mini(sHeavy, 1.7)), () => protection(mini(quad, 1.9)), () => relay(mini(quad, 2.3)),
    ]) {
      const m = make();
      m.group.visible = false;
      missions.push(m);
      await pause();
    }
    const cruiser = sVtol ? sVtol.root.clone() : new THREE.Group();
    cruiser.visible = false;
    own(cruiser);
    field.add(cruiser, ...missions.map((m) => m.group));
    // programs compile in the driver's own threads; nothing is drawn until they are ready
    await prepare(renderer, field, camera);
    if (!alive) return { missions, cruiser, set: null };
    for (const g of [cruiser, ...missions.map((m) => m.group)]) {
      g.visible = true;
      warm(field);
      g.visible = false;
      await pause();
      if (!alive) return { missions, cruiser, set: null };
    }
    return { missions, cruiser, set: sVtol && (await buildStudio(sVtol, sHeavy)) };
  }

  async function buildStudio(sVtol: Aircraft, sHeavy: Aircraft) {
    const sHexa = payloadHexa(mats);
    await pause();
    const studio = new THREE.Scene();
    studio.environment = await env.from(STUDIO_PANELS, "#0a1020");
    await pause();
    const { mesh: backdrop, glow } = makeBackdrop();
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(17, 12).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: radial([[0, "rgba(125,150,200,.4)"], [0.45, "rgba(90,115,165,.16)"], [1, "rgba(60,80,130,0)"]]), transparent: true, depthWrite: false,
      }),
    );
    pool.position.y = -0.008;
    pool.renderOrder = 2;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.5, color: "#02040a", depthWrite: false }));
    floor.receiveShadow = true;
    floor.renderOrder = 3;
    const lamp = new THREE.DirectionalLight("#ffffff", 2.6);
    lamp.position.set(3.5, 9, 4);
    shadowLight(lamp, 6, small ? 1024 : 2048);
    // height gauges for the comparison: a thin rod from the floor to each aircraft
    const amber = new THREE.MeshBasicMaterial({ color: "#eba63c", toneMapped: false });
    const rod = new THREE.CylinderGeometry(0.035, 0.035, 1, 10).translate(0, 0.5, 0);
    const gauges = measures[0].scale.map(() => {
      const m = new THREE.Mesh(rod, amber);
      studio.add(m);
      return { m, h: new Spring(0, 0.75) };
    });
    studio.add(backdrop, pool, floor, lamp);

    const bench = [
      { a: { root: quad.root.clone(), parts: {} } as Aircraft, foot: 1.2, dist: 8.4, y: 0.95, yaw: 0.5, el: 0.2 },
      { a: sHexa, foot: 1.47, dist: 9.8, y: 1.1, yaw: 0.42, el: 0.15 },
      { a: sVtol, foot: 0.75, dist: 10.8, y: 0.85, yaw: 0.72, el: 0.27 },
      { a: sHeavy, foot: 1.42, dist: 10.4, y: 1.05, yaw: 0.55, el: 0.13 },
      { a: quad, foot: 1.2, dist: 8.4, y: 1.4, yaw: 0.35, el: 0.2 },
    ].map((b) => {
      const pivot = new THREE.Group();
      pivot.add(b.a.root);
      studio.add(pivot);
      const size = new THREE.Box3().setFromObject(b.a.root).getSize(V(0, 0, 0));
      return { ...b, pivot, span: Math.max(size.x, size.z), owner: own(b.a.root) };
    });
    await pause();
    const rest = restOf(quad.parts);
    const wing = FORMATION.map((home) => {
      const g = new THREE.Group();
      g.add(quad.root.clone());
      own(g);
      g.visible = false;
      studio.add(g);
      return { g, home };
    });

    await prepare(renderer, studio, camera);
    for (const b of bench) b.pivot.visible = false;
    for (const b of bench) {
      if (!alive) break;
      b.pivot.visible = true;
      warm(studio);
      b.pivot.visible = false;
      await pause();
    }
    return { studio, bench, rest, wing, glow, lamp, gauges };
  }

  function drawMissions(w: World, dt: number, contactIn: number) {
    const mission = S.mission.value;
    const map = 1 - smoothstep(contactIn, 0.12, 0.72);
    terrain.uniforms.uContour.value = sky.uniforms.uContour.value = map;
    terrain.uniforms.uDay.value = sky.uniforms.uDay.value = 1;
    terrain.uniforms.uFog.value = 0.0075;
    sky.uniforms.uTime.value = time;
    hero.visible = false;
    w.cruiser.visible = contactIn > 0.35;
    mapLight.intensity = 6 * map;
    sun.intensity = lerp(5.5, 1.2, map);

    const wide = frame(lerp(0.17, 0.2, contactIn), lerp(0, -0.05, contactIn), lerp(-0.2, -0.24, contactIn), 34);
    const i = Math.min(3, Math.floor(mission)), f = mission - i;
    const a = w.missions[i].camera, b = w.missions[Math.min(3, i + 1)].camera;
    camera.position.lerpVectors(a.pos, b.pos, f);
    camera.position.y += Math.sin(f * Math.PI) * 26;
    look.lerpVectors(a.look, b.look, f);
    tmp.copy(camera.position).sub(look).applyAxisAngle(camera.up, sway(0.12, 0.1) + pointer.sx * 0.05);
    if (!wide) tmp.multiplyScalar(0.92);
    camera.position.copy(look).add(tmp);
    terrain.uniforms.uCenter.value.set(look.x, look.z);
    terrain.uniforms.uRadius.value = 190 + contactIn * 300;
    if (contactIn > 0) {
      const k = smootherstep(contactIn, 0, 1);
      w.cruiser.position.copy(CRUISE).add(tmp.set(sway(0.35, 0.35), sway(0.8, 0.07), (1 - k) * 9));
      w.cruiser.rotation.set(-0.03 + pointer.sy * 0.04, -0.78 + pointer.sx * 0.12 - (1 - k) * 0.5, 0.1 + sway(0.35, 0.04, Math.PI / 2), "YXZ");
      camera.position.lerp(tmp.copy(CRUISE).add(tmp2.set(1.2, 4.1, 10.2)), k);
      look.lerp(tmp.copy(CRUISE).add(tmp2.set(0, 0.05, 0)), k);
      if (w.cruiser.visible) keyOn(w.cruiser.position, 1.6);
    }
    camera.lookAt(look);

    const weights = w.missions.map((m, n) => {
      const v = clamp(1 - Math.abs(mission - n) * 2.2, 0, 1) * (1 - smoothstep(contactIn, 0, 0.35));
      m.group.visible = v > 0.01;
      if (m.group.visible) m.update(reduced ? 0.62 : (time * [0.032, 0.085, 0.04, 0.1][n] + 0.18) % 1, v, reduced ? 0 : time, dt);
      return v;
    });
    camera.updateMatrixWorld();
    labels.forEach((l, n) => {
      const v = weights[l.m];
      if (v < 0.02) {
        if (l.shown) l.node.style.opacity = "0";
        l.shown = false;
        return;
      }
      l.shown = true;
      tmp.copy(w.missions[l.m].labels[l.i]).project(camera);
      l.w ||= l.node.offsetWidth;
      l.x = clamp(((tmp.x + 1) / 2) * W, l.w / 2 + 8, W - l.w / 2 - 8);
      l.y = ((1 - tmp.y) / 2) * H;
      // give way when an aircraft carries its label across another one
      const hit = labels.some((o, k) => k < n && o.m === l.m && Math.abs(o.x - l.x) < (o.w + l.w) / 2 + 6 && Math.abs(o.y - l.y) < 32);
      l.clear = damp(l.clear, hit ? 0 : 1, 9, dt);
      l.node.style.opacity = (v * l.clear).toFixed(3);
      l.node.style.transform = `translate3d(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    });
    renderer.render(field, camera);
  }

  const T: Shot = { ...TECH[0], pos: TECH[0].pos.clone(), look: TECH[0].look.clone() };
  function drawStudio(w: Studio, dt: number, techIn: number, measure: number) {
    const line = smootherstep(S.compare, 0.1, 1) * (1 - smootherstep(techIn, 0, 0.7)); // 1 when all four stand side by side
    const idx = lerp(S.craft.value, 4, smootherstep(techIn, 0.1, 0.95));
    const i = Math.min(4, Math.floor(idx)), f = idx - i;
    const a = w.bench[i], b = w.bench[Math.min(4, i + 1)];
    const wide = frame(lerp(0.13, 0.19, techIn) * (1 - line), -0.045 * (1 - line), -0.17 * (1 - line), 30);
    const dist = lerp(a.dist, b.dist, f), ty = lerp(a.y, b.y, f), tilt = lerp(a.el, b.el, f);
    look.set(0, ty, 0);
    camera.position.set(pointer.sx * 0.35, ty + Math.sin(tilt) * dist - pointer.sy * 0.2, Math.cos(tilt) * dist);
    if (!wide) camera.position.sub(look).multiplyScalar(0.94).add(look);
    // comparison: lanes line up with the page's four columns whatever the window shape
    const D = fleet ? 15 : 24, viewH = 2 * D * Math.tan((camera.fov * Math.PI) / 360), viewW = (viewH * W) / H;
    const lane = (viewW * (1 - (2 * clamp(W * 0.042, 20, 72)) / W)) / 4;
    if (line > 0) {
      camera.position.lerp(tmp.set(pointer.sx * 0.5, viewH * 0.2 + (fleet ? 0.5 : 1.6), D), line);
      look.lerp(tmp.set(0, viewH * 0.2, 0), line);
    }
    const reach = lerp(6, Math.max(6, lane * 2.1), line), cam = w.lamp.shadow.camera;
    if (Math.abs(cam.right - reach) > 0.01) {
      Object.assign(cam, { left: -reach, right: reach, top: reach, bottom: -reach });
      cam.updateProjectionMatrix();
      w.lamp.position.set(3.5, 9, 4).multiplyScalar(1 + line * 2);
    }
    if (!drag.on) {
      drag.yaw += drag.v * dt;
      drag.v = damp(drag.v, 0, 2.6, dt);
      // unwind to the presentation angle while changing aircraft
      if (Math.abs(f - Math.round(f)) > 0.02) drag.yaw = damp(drag.yaw, Math.round(drag.yaw / (2 * Math.PI)) * 2 * Math.PI, 5, dt);
    }

    w.bench.forEach((s, n) => {
      const o = clamp(n - idx, -1.6, 1.6);
      const inLine = n < 4 ? line : 0;
      s.pivot.visible = Math.abs(o) < 0.995 || inLine > 0.01;
      if (n < 4) w.gauges[n].m.visible = inLine > 0.01 && !fleet;
      if (!s.pivot.visible) return;
      const lift = smootherstep(clamp(1 - Math.abs(o) * 1.6, 0, 1), 0, 1);
      s.pivot.position.set(o * 11.5, s.foot + (n === 4 ? 0.32 : 0.2) * lift + sway(1.05, 0.03, n) * lift, -Math.abs(o) * 3);
      s.pivot.rotation.set(pointer.sy * 0.04, s.yaw + drag.yaw + sway(0.22, 0.16) + pointer.sx * 0.14 + o * 1.25, o * 0.16);
      s.pivot.scale.setScalar(1);
      if (n < 4) {
        const { m, h } = w.gauges[n], { scale } = measures[measure];
        const goal = fleet ? 0 : (scale[n] / Math.max(...scale)) * viewH * 0.36;
        if (reduced || inLine === 0) h.set(goal);
        else h.to(goal, dt);
        if (inLine > 0.01) {
          const size = Math.min(1.05, lane / s.span), x = (n - 1.5) * lane, top = h.value * inLine;
          m.position.set(lerp(s.pivot.position.x, x, inLine), 0, lerp(s.pivot.position.z, 0, inLine));
          m.scale.y = Math.max(0.001, top);
          s.pivot.scale.setScalar(lerp(1, size, inLine));
          s.pivot.position.lerp(tmp.set(x, top + s.foot * size + 0.05, 0), inLine);
          if (fleet) s.pivot.rotation.set(0, [0.5, 0.62, -0.6, -0.5][n], 0);
          s.pivot.rotation.z += clamp(h.velocity * 0.012, -0.12, 0.12) * inLine;
        }
      }
      s.owner.spin = damp(s.owner.spin, n === 4 ? lerp(1, T.fly, techIn) : lift > 0.5 || inLine > 0.5 ? 1 : 0.25, 3.5, dt);
    });

    /* technology close-ups */
    const k = smootherstep(techIn, 0.75, 1);
    const goal = TECH[tech];
    const d = reduced ? 1 : 1 - Math.exp(-3.4 * dt);
    T.pos.lerp(goal.pos, d);
    T.look.lerp(goal.look, d);
    T.explode = lerp(T.explode, goal.explode, d);
    T.swarm = lerp(T.swarm, goal.swarm, d);
    T.yaw = lerp(T.yaw, goal.yaw, d);
    T.fly = goal.fly;
    const lead = w.bench[4].pivot;
    if (k > 0) {
      lead.rotation.set(pointer.sy * 0.05 * k, lerp(lead.rotation.y, T.yaw + pointer.sx * 0.16 + sway(0.3, 0.06), k), 0);
      lead.position.y = lerp(lead.position.y, 2.1 + T.swarm * 0.5 + sway(1.05, 0.025), k);
      camera.position.lerp(tmp.copy(T.pos).add(lead.position), k);
      look.lerp(tmp.copy(T.look).add(lead.position), k);
      if (!wide) camera.position.sub(look).multiplyScalar(1.12).add(look);
    }
    explodeQuad(quad.parts, w.rest, T.explode * k);
    const s = T.swarm * k;
    w.wing.forEach(({ g, home }, n) => {
      g.visible = s > 0.02;
      if (!g.visible) return;
      g.position.set(home.x * (0.6 + 0.4 * s), lead.position.y + home.y + (1 - s) * 5 + sway(1.05, 0.05, n * 1.7), home.z - (1 - s) * 14);
      g.rotation.y = lead.rotation.y;
    });

    camera.lookAt(look);
    renderer.getDrawingBufferSize(w.glow.uRes.value);
    w.glow.uC.value.set(wide ? 0.5 + lerp(0.13, 0.19, techIn) * (1 - line) : 0.5, lerp(wide ? 0.55 : 0.67, 0.45, line));
    castShadows();
    renderer.render(w.studio, camera);
  }

  /* ---------------- frame loop ---------------- */
  /** 0 when the section pins to the top, 1 when its last screen is reached. */
  const progress = (r: DOMRect | undefined, vh: number) => (r ? clamp(-r.top / Math.max(1, r.height - vh), 0, 1) : 0);
  const onScreen = (r: DOMRect | undefined, vh: number) => !!r && r.top < vh && r.bottom > 0;

  // quality steps down only when a sustained run of frames is slow
  const budget = { sum: 0, n: 0, limit: 1, slow: 0 };
  function pace(raw: number) {
    if (raw > 1) return; // the tab was away
    budget.sum += raw;
    if (++budget.n < 50 && budget.sum < 2.5) return;
    const avg = budget.sum / budget.n;
    budget.sum = budget.n = 0;
    if (avg < budget.limit) return void (budget.slow = 0);
    // Safari hides the GPU's name, so software rendering can only be recognised by its speed
    if (avg > 0.075 && ++budget.slow >= 2) return onSlow();
    if (!world) return;
    if (dpr > 0.8) {
      dpr = Math.max(0.8, dpr * (avg > budget.limit * 1.6 ? 0.74 : 0.88));
      thrifty = dpr < 1.2;
      renderer.setPixelRatio(dpr);
      resize();
    } else if (avg > 0.045 && ++budget.slow >= 4) onSlow();
  }

  // with nobody at the controls for a while, half the frames are enough
  let stirred = performance.now();
  const stir = () => (stirred = performance.now());
  for (const type of ["pointermove", "pointerdown", "scroll", "keydown", "wheel"] as const) on(type, stir);

  let ready = false;
  function tick(now: number) {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    frames++;
    const idle = now - stirred > 12000;
    if (idle && frames % 2) return;
    const raw = (now - last) / 1000;
    last = now;
    if (document.hidden) return;
    const vh = window.innerHeight;
    const r = {} as Rects;
    for (const k in sections) r[k as keyof Rects] = sections[k as keyof Rects]?.getBoundingClientRect();
    const heroOn = onScreen(r.hero, vh), craftOn = onScreen(r.aircraft, vh), compareOn = onScreen(r.compare, vh), techOn = onScreen(r.tech, vh);
    const missionsOn = onScreen(r.missions, vh), contactOn = onScreen(r.contact, vh);
    if (!heroOn && !craftOn && !compareOn && !techOn && !missionsOn && !contactOn) return; // covered by page content

    const dt = Math.min(0.05, raw);
    time += dt;
    if (born < 0) born = time + 0.25;

    const goal = {
      hero: progress(r.hero, vh),
      compare: r.compare ? clamp(1 - r.compare.top / vh, 0, 1) : 0,
      enter: r.tech ? clamp(1 - r.tech.top / vh, 0, 1) : 0,
      // the closing shot arrives from under page content, so it starts already framed
      contact: r.contact ? lerp(0.74, 1, clamp(1 - r.contact.top / vh, 0, 1)) : 0,
    };
    for (const k of ["hero", "compare", "enter", "contact"] as const) {
      S[k] = reduced || !S.init ? goal[k] : damp(S[k], goal[k], 16, dt);
      if (Math.abs(S[k] - goal[k]) < 0.0004) S[k] = goal[k];
    }
    const craft = stepAt(progress(r.aircraft, vh), 4), mission = stepAt(progress(r.missions, vh), 4);
    if (reduced || !S.init || !(craftOn || compareOn || techOn)) S.craft.set(craft);
    else S.craft.to(craft, dt);
    if (reduced || !S.init || !missionsOn) S.mission.set(mission);
    else S.mission.to(mission, dt);
    S.init = true;
    if (!reduced) {
      pointer.sx = damp(pointer.sx, pointer.x, 4, dt);
      pointer.sy = damp(pointer.sy, pointer.y, 4, dt);
    }

    rotors.turn(dt, reduced);

    if (heroOn) drawHero(dt);
    else if (!world) renderer.clear();
    else if (world.set && (craftOn || compareOn || techOn)) drawStudio(world.set, dt, S.enter, stepAt(progress(r.compare, vh), measures.length));
    else drawMissions(world, dt, contactOn ? S.contact : 0);
    if (!idle) pace(raw);
    if (!alive) return;
    if (!ready && (!map || world)) {
      ready = true;
      onReady();
    }
  }

  await prepare(renderer, field, camera);
  budget.limit = refresh() * 1.3;
  raf = requestAnimationFrame(tick);

  // build the rest once the entrance has played, or at once if the visitor is already moving on
  void (async () => {
    const until = performance.now() + (reduced || map || calm ? 0 : 2600);
    while (alive && performance.now() < until && window.scrollY < window.innerHeight * 0.15) await new Promise((d) => setTimeout(d, 80));
    if (!alive) return;
    const built = await buildWorld();
    if (!alive) return;
    world = built;
    requestAnimationFrame(() => requestAnimationFrame(() => alive && onBuilt()));
  })();

  return {
    setTech(i) {
      tech = clamp(i, 0, TECH.length - 1);
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      events.abort();
      env.dispose();
      disposeAll(renderer, world?.set ? [field, world.set.studio] : [field], Object.values(mats), [noise]);
    },
  };
}
