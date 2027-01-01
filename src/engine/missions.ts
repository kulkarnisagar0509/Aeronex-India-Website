import * as THREE from "three";
import { heightAt } from "./height";

/** One animated mission drawn on the map. weight fades it, t is its own looping clock (0..1). */
export interface Mission {
  group: THREE.Group;
  camera: { pos: THREE.Vector3; look: THREE.Vector3 };
  labels: THREE.Vector3[];
  update(t: number, weight: number, time: number, dt: number): void;
}

const AMBER = new THREE.Color("#f0ab3f");
const FROST = new THREE.Color("#b9cdf2");

function lineMat(color: THREE.Color, dash = 0) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uC: { value: color }, uP: { value: 1 }, uO: { value: 1 }, uT: { value: 0 }, uDash: { value: dash } },
    vertexShader: `varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying float u; uniform vec3 uC; uniform float uP,uO,uT,uDash;
      void main(){ if(u>uP) discard; float a=uO; if(uDash>0.){ float f=fract(u*uDash-uT); a*=smoothstep(.0,.06,f)*smoothstep(.56,.5,f); }
      if(a<.01) discard; gl_FragColor=vec4(uC,a);
      #include <colorspace_fragment>
      }`,
  });
}
function line(pts: THREE.Vector3[], color: THREE.Color, r = 0.2, dash = 0, tension = 0) {
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", tension);
  const mat = lineMat(color, dash);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.min(900, pts.length * 8), r, 6), mat);
  mesh.frustumCulled = false;
  return { mesh, mat, curve };
}
const flat = (color: THREE.Color, o: number) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });

function drapedRing(x: number, z: number, r: number, lift = 0.7, n = 120) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    return new THREE.Vector3(px, heightAt(px, pz) + lift, pz);
  });
}
function marker(x: number, z: number) {
  const g = new THREE.Group();
  const y = heightAt(x, z);
  const mats = [flat(AMBER, 1), flat(AMBER, 0.35)];
  const a = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), mats[0]);
  a.position.y = 2.2;
  const b = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.95, 48).rotateX(-Math.PI / 2), mats[1]);
  b.position.y = 1.1;
  g.add(a, b);
  g.position.set(x, y, z);
  return { g, mats, top: new THREE.Vector3(x, y + 3.6, z) };
}
/** Points an aircraft along its path, turning and banking smoothly at any frame rate. */
function face(o: THREE.Object3D, curve: THREE.Curve<THREE.Vector3>, u: number, dt: number, bank = 0.25) {
  const p = curve.getPointAt(u);
  const t = curve.getTangentAt(u);
  o.position.copy(p);
  const yaw = Math.atan2(t.x, t.z);
  const prev = (o.userData.yaw as number | undefined) ?? yaw;
  let d = yaw - prev;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  o.userData.yaw = prev + d * (1 - Math.exp(-6 * dt));
  o.userData.roll = THREE.MathUtils.damp(o.userData.roll ?? 0, THREE.MathUtils.clamp(-d * bank, -0.4, 0.4), 5, dt);
  o.rotation.set(0.14, o.userData.yaw, o.userData.roll, "YXZ");
}
const fade = (t: number) => Math.min(1, t * 14, (1 - t) * 14);

export function survey(craft: THREE.Object3D): Mission {
  const cx = 62, cz = -46, W = 58, rows = 7, gap = 9.5, alt = 50;
  const pts: THREE.Vector3[] = [];
  const x0 = cx - W / 2, z0 = cz - ((rows - 1) * gap) / 2;
  for (let r = 0; r < rows; r++) {
    const dir = r % 2 ? -1 : 1;
    for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(cx + dir * (i / 10 - 0.5) * W, alt, z0 + r * gap));
  }
  const g = new THREE.Group();
  const path = line(pts, AMBER, 0.16, 0, 0.2);
  // imaged swath, draped on the ground
  const S = 60, C = 8;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const leg = W + gap, total = rows * W + (rows - 1) * gap;
  for (let r = 0; r < rows; r++) {
    const dir = r % 2 ? -1 : 1, first = pos.length / 3;
    for (let i = 0; i <= S; i++) for (let j = 0; j <= C; j++) {
      const x = cx + dir * (i / S - 0.5) * (W + gap * 0.5), z = z0 + r * gap + (j / C - 0.5) * gap * 0.93;
      pos.push(x, heightAt(x, z) + 1.25, z);
      uv.push((r * leg + (i / S) * W) / total, j / C);
      if (i < S && j < C) {
        const a = first + i * (C + 1) + j;
        idx.push(a, a + 1, a + C + 1, a + 1, a + C + 2, a + C + 1);
      }
    }
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  sg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  sg.setIndex(idx);
  const swath = new THREE.Mesh(sg, lineMat(AMBER));
  swath.material.side = THREE.DoubleSide;
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(gap * 0.66, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, -0.5, 0), flat(AMBER, 0.12),
  );
  g.add(path.mesh, swath, cone, craft);
  const lab = new THREE.Vector3();
  return {
    group: g,
    camera: { pos: new THREE.Vector3(cx - 36, 124, cz + 98), look: new THREE.Vector3(cx, 36, cz - 4) },
    labels: [lab, new THREE.Vector3(x0, heightAt(x0, z0) + 3, z0)],
    update(t, w, _time, dt) {
      const u = Math.min(0.9999, t);
      face(craft, path.curve, u, dt, 0.5);
      lab.copy(craft.position).y += 4;
      const ground = heightAt(craft.position.x, craft.position.z);
      cone.position.copy(craft.position);
      cone.scale.y = alt - ground;
      path.mat.uniforms.uP.value = 1;
      path.mat.uniforms.uO.value = 0.42 * w;
      swath.material.uniforms.uP.value = u;
      swath.material.uniforms.uO.value = 0.24 * w * fade(t);
      cone.material.opacity = 0.16 * w;
    },
  };
}

export function logistics(craft: THREE.Object3D): Mission {
  const a = new THREE.Vector2(104, 58), b = new THREE.Vector2(142, 22);
  const ha = heightAt(a.x, a.y), hb = heightAt(b.x, b.y);
  const pts = Array.from({ length: 15 }, (_, i) => {
    const u = i / 14;
    const lift = Math.pow(Math.sin(u * Math.PI), 0.55) * 21;
    return new THREE.Vector3(
      THREE.MathUtils.lerp(a.x, b.x, u) + Math.sin(u * Math.PI) * -7,
      THREE.MathUtils.lerp(ha, hb, u) + 5.5 + lift, THREE.MathUtils.lerp(a.y, b.y, u) + Math.sin(u * Math.PI) * -7);
  });
  const g = new THREE.Group();
  const path = line(pts, AMBER, 0.2, 0, 0.5);
  const ghost = line(pts, FROST, 0.1, 40, 0.5);
  const base = marker(a.x, a.y), drop = marker(b.x, b.y);
  g.add(path.mesh, ghost.mesh, base.g, drop.g, craft);
  return {
    group: g,
    camera: { pos: new THREE.Vector3(44, 96, 120), look: new THREE.Vector3(122, 19, 40) },
    labels: [base.top, drop.top],
    update(t, w, time, dt) {
      const u = THREE.MathUtils.smootherstep(Math.min(1, t * 1.25), 0, 1);
      face(craft, path.curve, Math.min(0.999, Math.max(0.001, u)), dt);
      path.mat.uniforms.uP.value = u;
      path.mat.uniforms.uO.value = 0.95 * w * fade(t);
      ghost.mat.uniforms.uO.value = 0.5 * w;
      ghost.mat.uniforms.uT.value = 0;
      for (const m of [base, drop]) {
        m.mats[0].opacity = w;
        m.mats[1].opacity = 0.7 * w;
        m.g.children[0].rotation.y = time;
      }
    },
  };
}

export function protection(craft: THREE.Object3D): Mission {
  const cx = 34, cz = 112, R = 27;
  const g = new THREE.Group();
  const post = marker(cx, cz);
  const rings = [12, R].map((r) => line(drapedRing(cx, cz, r), r === R ? AMBER : FROST, r === R ? 0.17 : 0.1));
  const alt = heightAt(cx, cz) + 20;
  const orbit = new THREE.CatmullRomCurve3(
    Array.from({ length: 48 }, (_, i) => {
      const a = (-i / 48) * Math.PI * 2;
      return new THREE.Vector3(cx + Math.cos(a) * R, alt, cz + Math.sin(a) * R);
    }), true);
  const orbitLine = line(orbit.getPoints(160), FROST, 0.09, 90);
  // sensor view, looking outward from the post
  const sector = new THREE.BufferGeometry();
  const N = 28, M = 12;
  sector.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3));
  const si: number[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const q = i * (M + 1) + j;
    si.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1);
  }
  sector.setIndex(si);
  const view = new THREE.Mesh(sector, flat(AMBER, 0.2));
  view.frustumCulled = false;
  g.add(post.g, orbitLine.mesh, view, craft, ...rings.map((r) => r.mesh));
  const lab = new THREE.Vector3();
  return {
    group: g,
    camera: { pos: new THREE.Vector3(cx + 58, 104, cz + 80), look: new THREE.Vector3(cx, 21, cz) },
    labels: [post.top, lab],
    update(t, w, time, dt) {
      face(craft, orbit, t % 1, dt, 0.6);
      lab.copy(craft.position).y += 4;
      const a0 = Math.atan2(craft.position.z - cz, craft.position.x - cx);
      const p = sector.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
        const a = a0 + (i / N - 0.5) * 0.85, r = R - 2 + (j / M) * 19;
        const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        p.setXYZ(i * (M + 1) + j, x, heightAt(x, z) + 0.9, z);
      }
      p.needsUpdate = true;
      view.material.opacity = 0.26 * w;
      orbitLine.mat.uniforms.uO.value = 0.5 * w;
      rings[0].mat.uniforms.uO.value = 0.4 * w;
      rings[1].mat.uniforms.uO.value = 0.75 * w;
      post.mats[0].opacity = w;
      post.mats[1].opacity = 0.7 * w;
      post.g.children[0].rotation.y = time;
    },
  };
}

export function relay(craft: THREE.Object3D): Mission {
  const cx = -84, cz = 80;
  const A = marker(cx - 35, cz + 7), B = marker(cx + 35, cz - 7);
  const top = new THREE.Vector3(cx, 56, cz);
  const g = new THREE.Group();
  const la = line([A.top.clone(), A.top.clone().lerp(top, 0.5), top], AMBER, 0.17, 12);
  const lb = line([top, B.top.clone().lerp(top, 0.5), B.top.clone()], AMBER, 0.17, 12);
  // the direct path the ridge blocks
  const hit = (from: THREE.Vector3, to: THREE.Vector3) => {
    const p = new THREE.Vector3();
    for (let i = 1; i < 100; i++) {
      p.lerpVectors(from, to, i / 100);
      if (heightAt(p.x, p.z) > p.y) break;
    }
    return p.clone();
  };
  const ba = hit(A.top, B.top), bb = hit(B.top, A.top);
  const da = line([A.top.clone(), A.top.clone().lerp(ba, 0.5), ba], FROST, 0.1);
  const db = line([B.top.clone(), B.top.clone().lerp(bb, 0.5), bb], FROST, 0.1);
  g.add(A.g, B.g, la.mesh, lb.mesh, da.mesh, db.mesh, craft);
  const lab = top.clone().add(new THREE.Vector3(0, 4, 0));
  return {
    group: g,
    camera: { pos: new THREE.Vector3(cx + 16, 84, cz + 128), look: new THREE.Vector3(cx, 33, cz) },
    labels: [A.top, B.top, lab],
    update(_t, w, time) {
      craft.position.copy(top).y += Math.sin(time * 1.1) * 0.5;
      craft.rotation.set(0, 0.5 + Math.sin(time * 0.3) * 0.2, 0);
      for (const l of [la, lb]) {
        l.mat.uniforms.uO.value = 0.95 * w;
        l.mat.uniforms.uT.value = time * 0.9;
      }
      for (const l of [da, db]) l.mat.uniforms.uO.value = 0.4 * w;
      for (const m of [A, B]) {
        m.mats[0].opacity = w;
        m.mats[1].opacity = 0.7 * w;
        m.g.children[0].rotation.y = time;
      }
    },
  };
}
