import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Mats } from "./materials";

export type V3 = [number, number, number];
type Xf = { p?: V3; r?: V3; s?: V3 | number };

const M = () => new THREE.Matrix4();

export function xf({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }: Xf) {
  const sc = typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
  return M().compose(
    new THREE.Vector3(...p),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
    sc,
  );
}

/** Collects many small parts and merges them to one mesh per material. */
export class Kit {
  base = M();
  private bins = new Map<keyof Mats, THREE.BufferGeometry[]>();

  add(mat: keyof Mats, geo: THREE.BufferGeometry, t: Xf | THREE.Matrix4 = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv)
      g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const m = t instanceof THREE.Matrix4 ? t : xf(t);
    g.applyMatrix4(M().multiplyMatrices(this.base, m));
    const bin = this.bins.get(mat) ?? [];
    bin.push(g);
    this.bins.set(mat, bin);
    return this;
  }

  box(mat: keyof Mats, size: V3, t: Xf = {}) {
    return this.add(mat, new THREE.BoxGeometry(...size), t);
  }

  cyl(mat: keyof Mats, r0: number, r1: number, h: number, t: Xf = {}, seg = 28) {
    return this.add(mat, new THREE.CylinderGeometry(r0, r1, h, seg), t);
  }

  /** Tube between two points. */
  rod(mat: keyof Mats, a: V3, b: V3, r: number, r2 = r, seg = 20) {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    const len = d.length();
    const g = new THREE.CylinderGeometry(r2, r, len, seg);
    const uv = g.attributes.uv;
    const around = Math.max(2, Math.round((r * 2 * Math.PI) / 0.08));
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around, (uv.getY(i) * len) / 0.08);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return this.add(mat, g, M().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  }

  build(mats: Mats, name = "") {
    const group = new THREE.Group();
    group.name = name;
    this.bins.forEach((geos, key) => {
      const mesh = new THREE.Mesh(mergeGeometries(geos), mats[key]);
      const overlay = key === "decalNavy" || key === "decalWhite" || key === "lamp";
      mesh.castShadow = !overlay;
      mesh.receiveShadow = !overlay;
      group.add(mesh);
    });
    return group;
  }
}

/** Skin a list of closed rings (all the same length), with flat caps. */
export function loft(rings: THREE.Vector3[][], caps = true) {
  const pos: number[] = [];
  const push = (...v: THREE.Vector3[]) => v.forEach((p) => pos.push(p.x, p.y, p.z));
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i];
    const b = rings[i + 1];
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length;
      push(a[j], b[k], b[j], a[j], a[k], b[k]);
    }
  }
  if (caps) {
    const cap = (r: THREE.Vector3[], flip: boolean) => {
      const c = r.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(r.length);
      r.forEach((p, j) => {
        const q = r[(j + 1) % r.length];
        if (flip) push(c, q, p);
        else push(c, p, q);
      });
    };
    cap(rings[0], true);
    cap(rings[rings.length - 1], false);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Smooth-shaded variant of loft, for the VTOL fuselage and flying surfaces. */
export function loftSmooth(rings: THREE.Vector3[][]) {
  const n = rings[0].length;
  const pos: number[] = [];
  const idx: number[] = [];
  rings.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      const a = i * n + j, b = (i + 1) * n + j, c = (i + 1) * n + k, d = i * n + k;
      idx.push(a, c, b, a, d, c);
    }
  const cap = (row: number, flip: boolean) => {
    const c = pos.length / 3;
    const m = rings[row].reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(n);
    pos.push(m.x, m.y, m.z);
    for (let j = 0; j < n; j++) {
      const a = row * n + j, b = row * n + ((j + 1) % n);
      if (flip) idx.push(c, b, a);
      else idx.push(c, a, b);
    }
  };
  cap(0, true);
  cap(rings.length - 1, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Horizontal octagon with chamfered corners. Winding suits loft() from bottom to top. */
export function octagon(y: number, w: number, d: number, c: number, z = 0) {
  return (
    [
      [w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d], [-w, -d + c], [-w, d - c], [-w + c, d],
    ] as [number, number][]
  ).map(([x, zz]) => new THREE.Vector3(x, y, zz + z));
}

/** One propeller blade: twisted, tapered, thin. Extends along +X from the hub. */
export function blade(len: number, chord: number, dir: 1 | -1, from = 0.05, to = 1) {
  const N = 14;
  const rings: THREE.Vector3[][] = [];
  for (let i = 0; i <= N; i++) {
    const t = from + (to - from) * (i / N);
    const shape = t < 0.28 ? 0.34 + 0.66 * Math.sin((t / 0.28) * (Math.PI / 2)) : 1 - 0.62 * Math.pow((t - 0.28) / 0.72, 1.35);
    const c = chord * shape * (t > 0.97 ? 0.55 : 1);
    const tw = dir * (0.42 - 0.32 * t);
    const th = 0.012 * (1.15 - t);
    const sweep = dir * chord * 0.16 * Math.sin(t * Math.PI);
    const ring = [
      [-0.5 * c, 0], [-0.1 * c, th], [0.5 * c, 0], [-0.1 * c, -th * 0.4],
    ].map(([z, y]) => {
      const zz = z + sweep;
      return new THREE.Vector3(t * len, y * Math.cos(tw) + zz * Math.sin(tw) + 0.03 * t * t * len * 0.6, zz * Math.cos(tw) - y * Math.sin(tw));
    });
    rings.push(ring);
  }
  return loftSmooth(rings);
}
