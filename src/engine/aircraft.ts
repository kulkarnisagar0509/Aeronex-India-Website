import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Kit, blade, loft, loftSmooth, octagon, type V3 } from "./kit";
import type { Mats } from "./materials";

/** Every aircraft faces +Z. Rotor groups are tagged so the engine can spin them. */
export interface Aircraft {
  root: THREE.Group;
  parts: Record<string, THREE.Object3D>;
}

function rotor(mats: Mats, radius: number, dir: 1 | -1, opts: { chord?: number; tip?: boolean; inverted?: boolean } = {}) {
  const chord = opts.chord ?? radius * 0.17;
  const still = new Kit();
  for (const a of [0, Math.PI]) {
    still.add("prop", blade(radius, chord, dir, 0.06, opts.tip ? 0.9 : 1), { r: [0, a, 0] });
    if (opts.tip) still.add("tip", blade(radius, chord, dir, 0.9, 1), { r: [0, a, 0] });
  }
  still.cyl("metal", 0.05, 0.05, 0.03, { p: [0, 0.012, 0] });
  still.box("black", [0.17, 0.022, 0.06], { p: [0, 0.012, 0] });
  still.cyl("steel", 0.016, 0.016, 0.05, { p: [0, 0.03, 0] }, 12);
  const g = new THREE.Group();
  const blades = still.build(mats, "blades");
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 48).rotateX(-Math.PI / 2), mats.blur);
  disc.name = "disc";
  disc.position.y = 0.03;
  disc.renderOrder = 8;
  g.add(blades, disc);
  if (opts.inverted) g.scale.y = -1;
  g.userData.rotor = dir;
  g.rotation.y = dir * (0.5 + radius);
  return g;
}

/** Motor: finned base, slotted bell, collar. Sits with its mounting face at y = 0. */
function motor(k: Kit, p: V3, r: number, flip = false) {
  const s = flip ? -1 : 1;
  const at = (y: number): V3 => [p[0], p[1] + y * s, p[2]];
  k.cyl("black", r * 0.92, r * 0.92, r * 0.3, { p: at(r * 0.15) });
  k.cyl("metal", r, r, r * 0.34, { p: at(r * 0.5) }, 36);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    k.box("black", [r * 0.14, r * 0.36, r * 0.12], {
      p: [p[0] + Math.cos(a) * r * 0.97, p[1] + r * 0.5 * s, p[2] + Math.sin(a) * r * 0.97],
      r: [0, -a, 0],
    });
  }
  k.cyl("metal", r * (flip ? 1 : 0.62), r * (flip ? 0.62 : 1), r * 0.14, { p: at(r * 0.74) }, 36);
  k.cyl("steel", r * 0.22, r * 0.22, r * 0.2, { p: at(r * 0.88) }, 16);
}

/** Carbon arm with clamp, folding knuckle and motor pod. */
function arm(k: Kit, a: number, r0: number, r1: number, y0: number, y1: number, tube: number, podR: number) {
  const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
  const at = (r: number, y: number): V3 => [dir.x * r, y, dir.z * r];
  const lerpY = (r: number) => y0 + ((y1 - y0) * (r - r0)) / (r1 - r0);
  const seg = (f: number, t: number, rad: number, m: keyof Mats, rad2 = rad) =>
    k.rod(m, at(f, lerpY(f)), at(t, lerpY(t)), rad, rad2, 24);
  seg(r0, r1, tube, "carbon");
  seg(r0 - 0.05, r0 + 0.17, tube * 1.75, "black", tube * 1.6);
  for (let i = 0; i < 4; i++) seg(r0 + 0.0 + i * 0.045, r0 + 0.018 + i * 0.045, tube * 1.95, "metal");
  seg(r0 + 0.17, r0 + 0.21, tube * 1.35, "metal");
  seg(r1 - 0.26, r1 - 0.02, tube * 1.45, "black", tube * 1.8);
  for (let i = 0; i < 3; i++) seg(r1 - 0.25 + i * 0.05, r1 - 0.232 + i * 0.05, tube * 1.7, "metal");
  // pod under the motor, with a small lamp facing outward
  k.cyl("black", podR * 1.02, podR * 0.72, podR * 1.25, { p: at(r1, y1 - podR * 0.45) }, 24);
  k.box("lamp", [podR * 0.3, podR * 0.5, 0.012], { p: at(r1 + podR * 0.87, y1 - podR * 0.45), r: [0.22, a, 0] });
}

function gimbal(mats: Mats, s = 1) {
  const mount = new Kit();
  mount.cyl("black", 0.13, 0.13, 0.025, { p: [0, 0.1, 0] });
  mount.cyl("metal", 0.1, 0.1, 0.02, { p: [0, 0.045, 0] });
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const)
    mount.add("black", new THREE.SphereGeometry(0.02, 12, 10), { p: [x * 0.075, 0.073, z * 0.075], s: [1, 1.1, 1] });
  const g = mount.build(mats, "gimbal");

  const yaw = new Kit();
  yaw.cyl("black", 0.05, 0.05, 0.07, { p: [0, 0, 0] });
  yaw.add("black", new RoundedBoxGeometry(0.34, 0.05, 0.08, 3, 0.02), { p: [0, -0.045, 0] });
  for (const x of [-1, 1]) {
    yaw.add("black", new RoundedBoxGeometry(0.045, 0.2, 0.09, 3, 0.018), { p: [x * 0.16, -0.13, 0] });
    yaw.cyl("metal", 0.05, 0.05, 0.03, { p: [x * 0.19, -0.18, 0], r: [0, 0, Math.PI / 2] });
  }
  const yawG = yaw.build(mats, "gimbal-yaw");

  const head = new Kit();
  head.add("shell", new RoundedBoxGeometry(0.25, 0.25, 0.24, 4, 0.055), {});
  head.add("amber", new RoundedBoxGeometry(0.19, 0.2, 0.012, 4, 0.006), { p: [0, 0, 0.121] });
  head.add("black", new RoundedBoxGeometry(0.17, 0.18, 0.02, 4, 0.008), { p: [0, 0, 0.122] });
  const eye = (x: number, y: number, r: number) => {
    head.cyl("metal", r * 1.2, r * 1.2, 0.02, { p: [x, y, 0.133], r: [Math.PI / 2, 0, 0] });
    head.add("lens", new THREE.SphereGeometry(r, 24, 16), { p: [x, y, 0.137], s: [1, 1, 0.45] });
  };
  eye(0.0, 0.035, 0.045);
  eye(-0.045, -0.048, 0.025);
  eye(0.045, -0.048, 0.025);
  const headG = head.build(mats, "gimbal-head");
  headG.position.y = -0.18;
  yawG.add(headG);
  g.add(yawG);
  g.scale.setScalar(s);
  return g;
}

/** 01. Surveillance quadcopter: faceted hull, folding carbon arms, stabilised camera. */
export function surveillanceQuad(mats: Mats): Aircraft {
  const root = new THREE.Group();
  const parts: Aircraft["parts"] = {};

  const lower = new Kit();
  lower.add("shell", loft([
    octagon(-0.3, 0.24, 0.3, 0.07), octagon(-0.24, 0.32, 0.4, 0.1), octagon(-0.06, 0.44, 0.53, 0.17), octagon(0.0, 0.47, 0.56, 0.19),
  ]));
  lower.box("black", [0.5, 0.02, 0.62], { p: [0, -0.31, 0] });
  lower.add("black", new RoundedBoxGeometry(0.3, 0.07, 0.02, 2, 0.008), { p: [0, -0.15, 0.49], r: [-0.55, 0, 0] });
  for (const x of [-1, 1]) for (let i = 0; i < 4; i++)
    lower.box("black", [0.02, 0.018, 0.16], { p: [x * (0.355 + i * 0.024), -0.19 + i * 0.036, -0.08], r: [0, 0, x * -0.5] });
  parts.lower = lower.build(mats, "lower");

  const upper = new Kit();
  upper.add("shell", loft([
    octagon(0.0, 0.48, 0.57, 0.19), octagon(0.05, 0.47, 0.55, 0.19), octagon(0.235, 0.32, 0.3, 0.12, -0.05), octagon(0.265, 0.27, 0.25, 0.1, -0.05),
  ]));
  upper.add("shell", loft([octagon(0.26, 0.17, 0.2, 0.07, -0.08), octagon(0.31, 0.13, 0.15, 0.05, -0.08)]));
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const)
    upper.cyl("steel", 0.012, 0.012, 0.01, { p: [x * 0.345, 0.12, z * 0.32], r: [z * 0.6, 0, -x * 0.7] }, 10);
  const rise = 0.235 - 0.05;
  const run = 0.55 - 0.25;
  const tilt = Math.atan2(rise, run);
  upper.add("decalWhite", new THREE.PlaneGeometry(0.56, 0.253), { p: [0, 0.1445, 0.4025], r: [-(Math.PI / 2 - tilt), 0, 0] });
  // satellite navigation pucks and datalink antennas
  for (const x of [-1, 1]) {
    upper.rod("black", [x * 0.2, 0.2, -0.3], [x * 0.23, 0.42, -0.34], 0.011);
    upper.cyl("black", 0.055, 0.06, 0.035, { p: [x * 0.23, 0.43, -0.34] });
  }
  parts.upper = upper.build(mats, "upper");

  const core = new Kit();
  core.add("metal", new RoundedBoxGeometry(0.52, 0.035, 0.66, 2, 0.01), { p: [0, -0.03, 0] });
  core.add("black", new RoundedBoxGeometry(0.34, 0.13, 0.5, 3, 0.02), { p: [0, -0.12, 0] });
  core.box("amber", [0.345, 0.018, 0.505], { p: [0, -0.1, 0] });
  core.add("steel", new RoundedBoxGeometry(0.2, 0.045, 0.24, 2, 0.01), { p: [0, 0.02, 0.05] });
  core.box("black", [0.15, 0.02, 0.18], { p: [0, 0.05, 0.05] });
  for (let i = 0; i < 6; i++) core.box("steel", [0.012, 0.022, 0.16], { p: [-0.06 + i * 0.024, 0.062, 0.05] });
  core.add("metal", new RoundedBoxGeometry(0.12, 0.04, 0.12, 2, 0.01), { p: [0, 0.02, -0.18] });
  parts.core = core.build(mats, "core");

  const R = 1.72;
  const arms = new THREE.Group();
  arms.name = "arms";
  [1, 3, 5, 7].forEach((q, i) => {
    const a = (q * Math.PI) / 4;
    const k = new Kit();
    arm(k, a, 0.5, R, -0.02, 0.09, 0.042, 0.1);
    motor(k, [Math.sin(a) * R, 0.115, Math.cos(a) * R], 0.125);
    const g = k.build(mats, `arm${i}`);
    const rot = rotor(mats, 0.92, i % 2 ? 1 : -1);
    rot.position.set(Math.sin(a) * R, 0.245, Math.cos(a) * R);
    g.add(rot);
    g.userData.dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    arms.add(g);
  });
  parts.arms = arms;

  const legs = new Kit();
  for (const x of [-1, 1]) {
    const foot: V3 = [x * 0.72, -1.16, 0];
    legs.rod("black", [x * 0.3, -0.24, 0], [x * 0.37, -0.4, 0], 0.055);
    legs.rod("carbon", [x * 0.33, -0.3, 0], foot, 0.036);
    legs.rod("black", [x * 0.66, -1.02, 0], [x * 0.73, -1.19, 0], 0.052);
    legs.rod("carbon", [x * 0.72, -1.17, -0.44], [x * 0.72, -1.17, 0.44], 0.032);
    for (const z of [-1, 1]) legs.rod("black", [x * 0.72, -1.17, z * 0.4], [x * 0.72, -1.17, z * 0.52], 0.05);
  }
  parts.legs = legs.build(mats, "legs");

  parts.gimbal = gimbal(mats);
  parts.gimbal.position.set(0, -0.43, 0.2);

  root.add(...Object.values(parts));
  return { root, parts };
}

/** 02. Payload-dropping hexacopter: six arms, side modules, two under-slung stations. */
export function payloadHexa(mats: Mats): Aircraft {
  const root = new THREE.Group();
  const k = new Kit();
  k.add("shell", loft([
    octagon(-0.42, 0.2, 0.26, 0.08, 0.1), octagon(-0.3, 0.38, 0.5, 0.16, 0.06), octagon(-0.04, 0.6, 0.74, 0.26),
    octagon(0.05, 0.62, 0.74, 0.26), octagon(0.3, 0.42, 0.4, 0.16, -0.06), octagon(0.36, 0.34, 0.32, 0.12, -0.06),
  ]));
  const tilt = Math.atan2(0.25, 0.74 - 0.34);
  k.add("decalWhite", new THREE.PlaneGeometry(0.72, 0.325), { p: [0, 0.177, 0.5425], r: [-(Math.PI / 2 - tilt), 0, 0] });
  for (const x of [-1, 1]) {
    // white side modules with cooling slots
    k.add("whiteFlat", new RoundedBoxGeometry(0.2, 0.82, 0.62, 3, 0.02), { p: [x * 0.72, -0.13, 0] });
    k.add("whiteFlat", new RoundedBoxGeometry(0.16, 0.06, 0.5, 3, 0.02), { p: [x * 0.72, 0.3, 0] });
    for (let i = 0; i < 4; i++) {
      k.box("black", [0.13, 0.03, 0.006], { p: [x * 0.72, -0.2 - i * 0.085, 0.31], r: [0, 0, x * 0.22] });
      k.box("black", [0.006, 0.03, 0.4], { p: [x * 0.82, -0.2 - i * 0.085, 0] });
    }
    k.add("decalNavy", new THREE.PlaneGeometry(0.165, 0.0746), { p: [x * 0.72, 0.08, 0.3125] });
    k.add("decalNavy", new THREE.PlaneGeometry(0.46, 0.208), { p: [x * 0.8225, 0.07, 0], r: [0, (x * Math.PI) / 2, 0] });
    // landing legs
    for (const z of [-1, 1]) {
      k.rod("black", [x * 0.42, -0.24, z * 0.28], [x * 0.56, -0.62, z * 0.36], 0.036);
      k.rod("black", [x * 0.56, -0.62, z * 0.36], [x * 0.86, -1.42, z * 0.52], 0.036, 0.03);
      k.add("black", new THREE.SphereGeometry(0.05, 14, 10), { p: [x * 0.86, -1.42, z * 0.52] });
    }
    k.rod("black", [x * 0.56, -0.62, -0.36], [x * 0.56, -0.62, 0.36], 0.026);
  }
  k.rod("black", [-0.56, -0.5, 0.2], [0.56, -0.5, 0.2], 0.022);
  k.rod("black", [-0.56, -0.5, -0.2], [0.56, -0.5, -0.2], 0.022);
  const body = k.build(mats, "body");

  const load = new Kit();
  const prof = [[0.001, -0.3], [0.045, -0.29], [0.095, -0.06], [0.1, 0.02], [0.1, 0.16], [0.07, 0.24], [0.045, 0.3], [0.001, 0.3]].map(([x, y]) => new THREE.Vector2(x, y));
  for (const x of [-0.26, 0.26]) {
    load.add("canister", new THREE.LatheGeometry(prof, 28), { p: [x, -0.72, 0.05] });
    load.cyl("black", 0.103, 0.103, 0.025, { p: [x, -0.62, 0.05] });
    load.box("metal", [0.06, 0.12, 0.42], { p: [x, -0.45, 0.02] });
  }
  const payload = load.build(mats, "payload");

  const R = 1.95;
  const arms = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3 + (i % 3 === 0 ? 0.1 : i % 3 === 2 ? -0.1 : 0);
    const side = i === 1 || i === 4;
    const s = new Kit();
    arm(s, a, side ? 0.86 : 0.72, R, 0.0, 0.05, 0.05, 0.13);
    motor(s, [Math.sin(a) * R, 0.09, Math.cos(a) * R], 0.155);
    const g = s.build(mats, `arm${i}`);
    const rot = rotor(mats, 0.86, i % 2 ? 1 : -1, { chord: 0.17 });
    rot.position.set(Math.sin(a) * R, 0.25, Math.cos(a) * R);
    g.add(rot);
    arms.add(g);
  }
  root.add(body, payload, arms);
  return { root, parts: { body, payload, arms } };
}

/** Fuselage half-width, half-height and centre height at station z. */
const STATIONS: [number, number, number, number][] = [
  [1.72, 0.012, 0.012, -0.05], [1.68, 0.085, 0.08, -0.05], [1.58, 0.165, 0.155, -0.045], [1.4, 0.24, 0.225, -0.03],
  [1.1, 0.3, 0.285, -0.01], [0.7, 0.325, 0.31, 0.0], [0.25, 0.31, 0.3, 0.01], [-0.2, 0.255, 0.255, 0.04],
  [-0.6, 0.18, 0.18, 0.08], [-1.0, 0.115, 0.12, 0.12], [-1.4, 0.088, 0.095, 0.15], [-1.75, 0.08, 0.085, 0.17], [-1.98, 0.05, 0.055, 0.18],
];
function station(z: number) {
  let i = 0;
  while (i < STATIONS.length - 2 && STATIONS[i + 1][0] > z) i++;
  const a = STATIONS[i];
  const b = STATIONS[i + 1];
  const t = THREE.MathUtils.clamp((a[0] - z) / (a[0] - b[0]), 0, 1);
  return [1, 2, 3].map((j) => THREE.MathUtils.lerp(a[j], b[j], t));
}
function hullPoint(z: number, ang: number, grow = 1) {
  const [w, h, y] = station(z);
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const e = 0.88; // slightly squared section
  return new THREE.Vector3(Math.sign(c) * Math.pow(Math.abs(c), e) * w * grow, y + Math.sign(s) * Math.pow(Math.abs(s), e) * h * grow, z);
}
function airfoil(x: number, y: number, zLead: number, chord: number, thick: number, vertical = false) {
  const pts: THREE.Vector3[] = [];
  const N = 12;
  const t = (u: number) => thick * chord * 5 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4);
  const camber = (u: number) => (vertical ? 0 : 0.03 * chord * Math.sin(Math.PI * u));
  for (let i = 0; i <= N; i++) {
    const u = 0.5 * (1 - Math.cos((Math.PI * i) / N));
    pts.push(vertical ? new THREE.Vector3(t(u), y, zLead - u * chord) : new THREE.Vector3(x, y + camber(u) + t(u), zLead - u * chord));
  }
  for (let i = N - 1; i > 0; i--) {
    const u = 0.5 * (1 - Math.cos((Math.PI * i) / N));
    pts.push(vertical ? new THREE.Vector3(-t(u), y, zLead - u * chord) : new THREE.Vector3(x, y + camber(u) - t(u) * 0.7, zLead - u * chord));
  }
  return pts;
}

/** 03. Fixed-wing VTOL: high wing, four lift rotors on carbon booms, T-tail. */
export function vtol(mats: Mats): Aircraft {
  const root = new THREE.Group();
  const k = new Kit();
  const rings: THREE.Vector3[][] = [];
  for (let i = 0; i <= 64; i++) {
    const z = 1.72 - Math.pow(i / 64, 1.25) * 3.7;
    const ring: THREE.Vector3[] = [];
    for (let j = 0; j < 40; j++) ring.push(hullPoint(z, (j / 40) * Math.PI * 2));
    rings.push(ring);
  }
  k.add("white", loftSmooth(rings));

  const wing = [
    [0, 0.56, 0.86, 0.13], [0.3, 0.52, 0.8, 0.125], [0.9, 0.44, 0.66, 0.12], [1.9, 0.36, 0.52, 0.115],
    [2.6, 0.29, 0.4, 0.11], [2.86, 0.22, 0.29, 0.1], [2.96, 0.13, 0.16, 0.09], [2.99, 0.06, 0.05, 0.08],
  ];
  const span: THREE.Vector3[][] = [];
  for (let i = wing.length - 1; i > 0; i--) span.push(airfoil(-wing[i][0], 0.265 + wing[i][0] * 0.03, wing[i][1], wing[i][2], wing[i][3]));
  for (const w of wing) span.push(airfoil(w[0], 0.265 + w[0] * 0.03, w[1], w[2], w[3]));
  k.add("white", loftSmooth(span));

  const fin = [[-0.36, -1.7, 0.2, 0.1], [-0.2, -1.62, 0.32, 0.11], [0.18, -1.5, 0.46, 0.12], [0.5, -1.56, 0.4, 0.12], [0.66, -1.6, 0.36, 0.12]];
  k.add("white", loftSmooth(fin.reverse().map((f) => airfoil(0, f[0], f[1], f[2], f[3], true))));
  const stab = [[0, -1.54, 0.44], [0.5, -1.58, 0.38], [0.86, -1.64, 0.3], [0.98, -1.7, 0.18], [1.01, -1.76, 0.06]];
  const st: THREE.Vector3[][] = [];
  for (let i = stab.length - 1; i > 0; i--) st.push(airfoil(-stab[i][0], 0.67, stab[i][1], stab[i][2], 0.1));
  for (const s of stab) st.push(airfoil(s[0], 0.67, s[1], s[2], 0.1));
  k.add("white", loftSmooth(st));

  // pitot, navigation puck, gear, control surface breaks
  k.rod("steel", [0, -0.05, 1.68], [0, -0.05, 1.95], 0.012, 0.008, 12);
  k.cyl("black", 0.09, 0.1, 0.05, { p: [0, 0.345, -0.32] });
  k.cyl("black", 0.03, 0.05, 0.05, { p: [0, 0.31, -0.32] });
  for (const x of [-1, 1]) {
    k.rod("black", [x * 0.16, -0.22, 0.95], [x * 0.46, -0.72, 1.02], 0.026, 0.02);
    k.add("black", new RoundedBoxGeometry(0.09, 0.025, 0.2, 2, 0.01), { p: [x * 0.47, -0.73, 1.03] });
    k.box("metal", [0.9, 0.003, 0.006], { p: [x * 2.05, 0.35, 0.02], r: [0, x * 0.05, x * 0.03] });
  }
  k.cyl("lens", 0.055, 0.055, 0.02, { p: [0, -0.31, 0.75] });
  k.add("shell", new THREE.SphereGeometry(0.11, 24, 18), { p: [0, -0.35, 0.75] });
  k.add("lens", new THREE.SphereGeometry(0.05, 20, 14), { p: [0, -0.37, 0.835] });

  // logo wraps the nose on both flanks
  for (const side of [1, -1]) {
    const g = new THREE.PlaneGeometry(1, 1, 24, 12);
    const p = g.attributes.position;
    const len = 0.78;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i);
      const v = p.getY(i);
      const z = 0.92 - side * u * len;
      const a = 0.2 + v * 1.12;
      const h = hullPoint(z, side === 1 ? a : Math.PI - a, 1.008);
      p.setXYZ(i, h.x, h.y, h.z);
    }
    g.computeVertexNormals();
    k.add("decalNavy", g);
  }

  const rotors = new THREE.Group();
  for (const x of [-1.08, 1.08]) {
    k.rod("carbon", [x, 0.24, 0.98], [x, 0.24, -0.82], 0.034);
    for (const z of [0.42, -0.2]) k.rod("black", [x, 0.24, z + 0.05], [x, 0.24, z - 0.05], 0.052);
    for (const z of [0.98, -0.82]) {
      k.rod("black", [x, 0.24, z - 0.09], [x, 0.24, z + 0.09], 0.05);
      motor(k, [x, 0.27, z], 0.09);
      const r = rotor(mats, 0.56, (x > 0) === (z > 0) ? 1 : -1, { chord: 0.09 });
      r.position.set(x, 0.365, z);
      rotors.add(r);
    }
  }
  const body = k.build(mats, "body");
  root.add(body, rotors);
  return { root, parts: { body, rotors } };
}

/** 04. Heavy logistics multirotor: four arms, coaxial rotor pairs, slung cargo. */
export function heavyLift(mats: Mats): Aircraft {
  const root = new THREE.Group();
  const k = new Kit();
  k.add("whiteFlat", loft([
    octagon(0.02, 0.5, 0.66, 0.18), octagon(0.12, 0.52, 0.7, 0.2), octagon(0.32, 0.4, 0.5, 0.16, -0.04), octagon(0.38, 0.3, 0.38, 0.12, -0.04),
  ]));
  k.add("shell", loft([octagon(-0.3, 0.36, 0.46, 0.12), octagon(-0.12, 0.5, 0.64, 0.18), octagon(0.02, 0.51, 0.67, 0.18)]));
  const tilt = Math.atan2(0.2, 0.7 - 0.46);
  k.add("decalNavy", new THREE.PlaneGeometry(0.5, 0.226), { p: [0, 0.223, 0.583], r: [-(Math.PI / 2 - tilt), 0, 0] });
  k.add("lens", new THREE.SphereGeometry(0.05, 20, 14), { p: [0, -0.1, 0.63] });
  k.cyl("black", 0.075, 0.075, 0.05, { p: [0, -0.1, 0.62], r: [Math.PI / 2, 0, 0] });
  for (const x of [-1, 1]) {
    k.add("black", new RoundedBoxGeometry(0.2, 0.3, 0.78, 3, 0.03), { p: [x * 0.52, -0.08, -0.06] });
    k.box("amber", [0.205, 0.016, 0.785], { p: [x * 0.52, 0.02, -0.06] });
    k.rod("black", [x * 0.16, 0.34, -0.3], [x * 0.18, 0.56, -0.32], 0.012);
    k.cyl("black", 0.05, 0.055, 0.03, { p: [x * 0.18, 0.57, -0.32] });
    // tubular landing frame
    for (const z of [-1, 1]) {
      k.rod("black", [x * 0.42, -0.2, z * 0.42], [x * 0.74, -1.36, z * 0.62], 0.04);
      k.rod("black", [x * 0.74, -1.36, z * 0.62], [x * 0.74, -1.4, z * 0.86], 0.036);
    }
    k.rod("black", [x * 0.74, -1.38, -0.66], [x * 0.74, -1.38, 0.66], 0.036);
    k.rod("metal", [x * 0.58, -0.8, -0.52], [x * 0.58, -0.8, 0.52], 0.02);
  }
  const arms = new THREE.Group();
  const R = 2.0;
  [1, 3, 5, 7].forEach((q, i) => {
    const a = (q * Math.PI) / 4 + (i % 2 ? 0.08 : -0.08);
    const s = new Kit();
    arm(s, a, 0.66, R, -0.02, 0.02, 0.06, 0.12);
    const c: V3 = [Math.sin(a) * R, 0, Math.cos(a) * R];
    motor(s, [c[0], 0.08, c[2]], 0.16);
    motor(s, [c[0], -0.12, c[2]], 0.16, true);
    const g = s.build(mats, `arm${i}`);
    for (const up of [1, -1] as const) {
      const r = rotor(mats, 1.06, (i % 2 ? 1 : -1) * up > 0 ? 1 : -1, { chord: 0.2, tip: true, inverted: up < 0 });
      r.position.set(c[0], up > 0 ? 0.25 : -0.29, c[2]);
      r.rotation.y += up * 0.9;
      g.add(r);
    }
    arms.add(g);
  });
  const body = k.build(mats, "body");

  const c = new Kit();
  c.add("shell", new RoundedBoxGeometry(0.78, 0.5, 0.92, 4, 0.035), { p: [0, -0.82, 0] });
  for (const z of [-0.26, 0.26]) c.box("amber", [0.79, 0.51, 0.035], { p: [0, -0.82, z] });
  c.box("black", [0.79, 0.02, 0.93], { p: [0, -0.7, 0] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) c.rod("steel", [x * 0.3, -0.58, z * 0.34], [x * 0.2, -0.28, z * 0.24], 0.01);
  const cargo = c.build(mats, "cargo");
  root.add(body, cargo, arms);
  return { root, parts: { body, cargo, arms } };
}
