/* ---------- height field: layered, flat-topped Deccan ridges ---------- */

const hash = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function vnoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = x - xi, v = y - yi;
  const a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10);
  const n00 = hash(xi, yi), n10 = hash(xi + 1, yi), n01 = hash(xi, yi + 1), n11 = hash(xi + 1, yi + 1);
  return (n00 + (n10 - n00) * a) * (1 - b) + (n01 + (n11 - n01) * a) * b;
}
function fbm(x: number, y: number, o: number) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < o; i++) {
    s += a * vnoise(x, y);
    n += a;
    a *= 0.5;
    const t = x * 1.62 - y * 1.18 + 7.3;
    y = x * 1.18 + y * 1.62 - 3.1;
    x = t;
  }
  return s / n;
}
const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bump = (x: number, z: number, cx: number, cz: number, r: number, soft: number) =>
  1 - ss(r, r + soft, Math.hypot(x - cx, z - cz));

export function heightAt(x: number, z: number) {
  const n = fbm(x * 0.0125 + 11.7, z * 0.0125 + 4.2, 5);
  let base = Math.pow(ss(0.3, 0.82, n), 1.25) * 44;
  // open valley beneath the hero camera
  base *= 1 - 0.72 * bump(x, z, 0, 4, 26, 44);
  // logistics site: a low field base and an isolated plateau
  base += (3 - base) * bump(x, z, 104, 58, 12, 20);
  base += (29 - base) * bump(x, z, 142, 22, 13, 17);
  // observation post on a rise
  base += (15 - base) * bump(x, z, 34, 112, 7, 26);
  // relay site: a ridge that blocks line of sight between two low stations
  const ridge = Math.exp(-Math.pow((x + 84) / 13, 2)) * ss(150, 90, Math.abs(z - 80)) * (0.85 + 0.3 * vnoise(z * 0.06, 3.3));
  base = base * (1 - bump(x, z, -84, 80, 44, 26)) + (4 + ridge * 30 + 5 * n) * bump(x, z, -84, 80, 44, 26);
  const step = 6.2;
  const k = base / step;
  const f = Math.floor(k);
  const terrace = step * (f + ss(0.5, 0.96, k - f));
  const h = base * 0.34 + terrace * 0.66;
  return h + (fbm(x * 0.13, z * 0.13, 3) - 0.5) * 2.1;
}

/* ---------- arrays handed to the GPU, computed in a worker ---------- */

export interface TerrainData {
  position: Float32Array;
  normal: Float32Array;
  /** Low-passed height, so contour lines draw as clean curves. */
  smooth: Float32Array;
  index: Uint32Array;
  noise: Uint8Array;
}
export const NOISE_SIZE = 256;

export function buildTerrain(size: number, seg: number): TerrainData {
  const row = seg + 1, n = row * row, cell = size / seg;
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3);
  let smooth = new Float32Array(n);
  for (let j = 0, i = 0; j < row; j++)
    for (let k = 0; k < row; k++, i++) {
      const x = k * cell - size / 2, z = j * cell - size / 2, y = heightAt(x, z);
      position[i * 3] = x;
      position[i * 3 + 1] = smooth[i] = y;
      position[i * 3 + 2] = z;
    }
  const at = (k: number, j: number) => position[(Math.min(seg, Math.max(0, j)) * row + Math.min(seg, Math.max(0, k))) * 3 + 1];
  for (let j = 0, i = 0; j < row; j++)
    for (let k = 0; k < row; k++, i++) {
      const x = at(k - 1, j) - at(k + 1, j), y = 2 * cell, z = at(k, j - 1) - at(k, j + 1), l = Math.hypot(x, y, z);
      normal[i * 3] = x / l;
      normal[i * 3 + 1] = y / l;
      normal[i * 3 + 2] = z / l;
    }
  // separable 1-4-6-4-1 blur, twice
  for (let pass = 0; pass < 4; pass++) {
    const out = new Float32Array(n), horizontal = pass % 2 === 0;
    for (let j = 0, i = 0; j < row; j++)
      for (let k = 0; k < row; k++, i++) {
        const get = (o: number) => {
          const kk = horizontal ? Math.min(seg, Math.max(0, k + o)) : k, jj = horizontal ? j : Math.min(seg, Math.max(0, j + o));
          return smooth[jj * row + kk];
        };
        out[i] = (get(-2) + get(2) + 4 * (get(-1) + get(1)) + 6 * get(0)) / 16;
      }
    smooth = out;
  }
  const index = new Uint32Array(seg * seg * 6);
  for (let j = 0, i = 0; j < seg; j++)
    for (let k = 0; k < seg; k++) {
      const a = j * row + k, c = a + row;
      // split each cell along the flatter diagonal, so edges run with the slope and contours stay smooth
      if (Math.abs(smooth[a] - smooth[c + 1]) > Math.abs(smooth[c] - smooth[a + 1])) index.set([a, c, a + 1, c, c + 1, a + 1], i);
      else index.set([a, c, c + 1, a, c + 1, a + 1], i);
      i += 6;
    }
  // tiling fractal noise in two channels, replaces per-pixel noise in the shaders
  const S = NOISE_SIZE, noise = new Uint8Array(S * S * 4);
  const tile = (x: number, y: number, cells: number, seed: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
    const h = (p: number, q: number) => hash((p % cells) + seed * 131, (q % cells) + seed * 57);
    const e = u * u * u * (u * (u * 6 - 15) + 10), f = v * v * v * (v * (v * 6 - 15) + 10);
    return (h(xi, yi) * (1 - e) + h(xi + 1, yi) * e) * (1 - f) + (h(xi, yi + 1) * (1 - e) + h(xi + 1, yi + 1) * e) * f;
  };
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++)
      for (let c = 0; c < 2; c++) {
        let v = 0, w = 0;
        for (let o = 0, cells = 8, amp = 1; o < 4; o++, cells *= 2, amp *= 0.5) {
          v += amp * tile((x / S) * cells, (y / S) * cells, cells, c * 9 + o + 1);
          w += amp;
        }
        noise[(y * S + x) * 4 + c] = Math.min(255, Math.max(0, (v / w - 0.5) * 1.7 + 0.5) * 255);
      }
  return { position, normal, smooth, index, noise };
}
