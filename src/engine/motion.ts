/** Critically damped spring. Eases in and out, never overshoots, independent of frame rate. */
export class Spring {
  velocity = 0;
  constructor(public value: number, private time: number) {}

  to(target: number, dt: number) {
    if (dt <= 0) return this.value;
    const w = 2 / this.time, x = w * dt;
    const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const change = this.value - target;
    const t = (this.velocity + w * change) * dt;
    this.velocity = (this.velocity - w * t) * e;
    this.value = target + (change + t) * e;
    if (Math.abs(this.value - target) < 0.0005 && Math.abs(this.velocity) < 0.002) this.set(target);
    return this.value;
  }

  set(v: number) {
    this.value = v;
    this.velocity = 0;
  }
}

/** Which of n equal parts a 0..1 progress falls in. Shared by the page copy and the 3D stage. */
export const stepAt = (progress: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(progress * n)));
