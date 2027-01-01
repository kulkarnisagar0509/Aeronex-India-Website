import * as THREE from "three";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

/** 2x2 twill weave, used as both colour and roughness variation on the tubes. */
function twill() {
  const [c, g] = canvas(64, 64);
  const n = 8;
  const s = 64 / n;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const over = (x + y) % 4 < 2;
      const grad = over
        ? g.createLinearGradient(x * s, 0, (x + 1) * s, 0)
        : g.createLinearGradient(0, y * s, 0, (y + 1) * s);
      grad.addColorStop(0, over ? "#4a4e55" : "#1b1d21");
      grad.addColorStop(0.5, over ? "#6a6f78" : "#2b2e34");
      grad.addColorStop(1, over ? "#4a4e55" : "#1b1d21");
      g.fillStyle = grad;
      g.fillRect(x * s, y * s, s, s);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Motion-blurred two-blade rotor, as seen by a slow shutter. */
function rotorBlur() {
  const N = 256;
  const [c, g] = canvas(N, N);
  const img = g.createImageData(N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = (x - N / 2) / (N / 2);
      const dy = (y - N / 2) / (N / 2);
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const blade = Math.pow(Math.abs(Math.cos(a)), 14);
      const radial = r > 0.985 || r < 0.05 ? 0 : 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, r * 1.05));
      const alpha = radial * (0.1 + 0.62 * blade);
      const i = (y * N + x) * 4;
      const v = 70 + 60 * blade * r;
      img.data[i] = v;
      img.data[i + 1] = v + 4;
      img.data[i + 2] = v + 12;
      img.data[i + 3] = alpha * 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Radial falloff used for lamp glows and contact shadows. */
export function radial(stops: [number, string][]) {
  const [c, g] = canvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, s]) => grad.addColorStop(o, s));
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function loadDecal(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = 1024;
      const h = Math.round((w * img.height) / img.width);
      const [c, g] = canvas(w, h);
      g.drawImage(img, 0, 0, w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      resolve(t);
    };
    img.onerror = reject;
    img.src = url;
  });
}

export type Mats = ReturnType<typeof makeMaterials>;

export function makeMaterials(decalWhite: THREE.Texture, decalNavy: THREE.Texture) {
  const weave = twill();
  const decal = (map: THREE.Texture) =>
    new THREE.MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  return {
    shell: new THREE.MeshPhysicalMaterial({
      color: "#262a32", roughness: 0.4, metalness: 0.2, clearcoat: 0.45, clearcoatRoughness: 0.3,
    }),
    white: new THREE.MeshPhysicalMaterial({
      color: "#dfe4ec", roughness: 0.36, metalness: 0.0, clearcoat: 0.5, clearcoatRoughness: 0.25, side: THREE.DoubleSide,
    }),
    whiteFlat: new THREE.MeshPhysicalMaterial({
      color: "#ccd2dc", roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3,
    }),
    carbon: new THREE.MeshStandardMaterial({ map: weave, roughness: 0.38, metalness: 0.35 }),
    black: new THREE.MeshStandardMaterial({ color: "#101216", roughness: 0.62, metalness: 0.2 }),
    metal: new THREE.MeshStandardMaterial({ color: "#3a3f48", roughness: 0.32, metalness: 0.95 }),
    steel: new THREE.MeshStandardMaterial({ color: "#aab2be", roughness: 0.28, metalness: 1 }),
    prop: new THREE.MeshStandardMaterial({ color: "#23262c", roughness: 0.48, metalness: 0.1, side: THREE.DoubleSide }),
    tip: new THREE.MeshStandardMaterial({ color: "#e5a23b", roughness: 0.5, side: THREE.DoubleSide }),
    amber: new THREE.MeshStandardMaterial({ color: "#e5a23b", roughness: 0.4, metalness: 0.4 }),
    lens: new THREE.MeshPhysicalMaterial({
      color: "#05070c", roughness: 0.04, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02,
      emissive: "#0a2a66", emissiveIntensity: 0.25,
    }),
    canister: new THREE.MeshPhysicalMaterial({ color: "#3f7a52", roughness: 0.3, clearcoat: 0.6 }),
    lamp: new THREE.MeshBasicMaterial({ color: "#ffd9a0", toneMapped: false }),
    blur: new THREE.MeshBasicMaterial({
      map: rotorBlur(), transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }),
    decalWhite: decal(decalWhite),
    decalNavy: decal(decalNavy),
  };
}
