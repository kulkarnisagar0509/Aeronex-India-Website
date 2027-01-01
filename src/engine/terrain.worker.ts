import { buildTerrain } from "./height";

self.onmessage = (e: MessageEvent<{ size: number; seg: number }>) => {
  const d = buildTerrain(e.data.size, e.data.seg);
  const buffers = [d.position, d.normal, d.smooth, d.index, d.noise].map((a) => a.buffer as ArrayBuffer);
  (self as unknown as Worker).postMessage(d, buffers);
};
