"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";
import { swarm } from "@/content/site";
import { prefersReduced } from "./scroll";

/** Calls draw(seconds) each frame while the element is on screen. Reduced motion gets one settled frame. */
function useClock(ref: RefObject<Element | null>, draw: (t: number) => void) {
  const fn = useRef(draw);
  useEffect(() => {
    fn.current = draw;
  });
  useEffect(() => {
    if (prefersReduced()) return fn.current(3.2);
    let id = 0, t = 0, last = 0;
    const step = (now: number) => {
      t += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      fn.current(t);
      id = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(id);
      last = 0;
      if (e.isIntersecting) id = requestAnimationFrame(step);
    });
    io.observe(ref.current!);
    return () => {
      io.disconnect();
      cancelAnimationFrame(id);
    };
  }, [ref]);
}

/** The same view through a daylight camera and a thermal sensor. */
export function SenseSlider() {
  const [at, setAt] = useState(52);
  return (
    <figure className="sense" style={{ "--at": `${at}%` } as React.CSSProperties}>
      <div className="sense-frame">
        <Image src="/media/sense-day.webp" fill sizes="100vw" alt="Ridge line and aircraft as a daylight camera shows them" />
        <Image className="sense-night" src="/media/sense-night.webp" fill sizes="100vw" alt="The same scene in a greyscale thermal style" />
        <i aria-hidden="true" />
        <span>Daylight EO</span><span>Low light or thermal</span>
        <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(+e.target.value)} aria-label="Compare daylight and thermal views" />
      </div>
      <figcaption>Illustration of the two sensing modes, not sensor output.</figcaption>
    </figure>
  );
}

/** A tracker box settling on a moving object, leaving geo-tags behind it. */
export function Tracking() {
  const ref = useRef<SVGSVGElement>(null), dot = useRef<SVGGElement>(null), box = useRef<SVGGElement>(null), trail = useRef<SVGPathElement>(null), road = useRef<SVGPathElement>(null);
  const tags = useRef<(SVGGElement | null)[]>([]);
  const lag = useRef({ x: 90, y: 300 });
  useClock(ref, (t) => {
    const path = road.current!, len = path.getTotalLength(), u = (t / 13 + 0.04) % 1, p = path.getPointAtLength(u * len);
    if (u < 0.045) lag.current = { x: p.x, y: p.y };
    const l = lag.current;
    l.x += (p.x - l.x) * 0.14;
    l.y += (p.y - l.y) * 0.14;
    dot.current!.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    box.current!.setAttribute("transform", `translate(${l.x.toFixed(1)} ${l.y.toFixed(1)})`);
    trail.current!.style.strokeDasharray = `${(u * len).toFixed(1)} ${len}`;
    tags.current.forEach((g, i) => g && (g.style.opacity = u > TAGS[i] ? "1" : "0"));
  });
  const TAGS = [0.22, 0.47, 0.71];
  const SPOT = [[196, 237], [372, 222], [540, 148]];
  const road_d = "M60 330 C130 250 190 220 270 250 S400 250 450 180 S600 150 660 60";
  return (
    <svg ref={ref} className="diagram" viewBox="0 0 720 400" role="img" aria-label="Diagram: a tracking box follows a moving object along a route and leaves three geo-tags">
      <g className="d-contour">
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${-20 + i * 26} ${40 + i * 14} C${150 + i * 18} ${-30 + i * 34} ${290 - i * 10} ${120 + i * 16} ${440 + i * 12} ${70 + i * 30} S${640 + i * 8} ${200 + i * 26} 760 ${150 + i * 44}`} />)}
        {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={560} cy={310} rx={130 - i * 30} ry={58 - i * 14} transform="rotate(-9 560 310)" />)}
      </g>
      <path ref={road} className="d-faint" d={road_d} />
      <path ref={trail} className="d-amber" d={road_d} />
      {SPOT.map(([x, y], i) => (
        <g key={x} ref={(n) => { tags.current[i] = n; }} className="d-tag" transform={`translate(${x} ${y})`}>
          <path d="M0 0 L-6 -16 L6 -16 Z" /><text x={12} y={-10}>Geo-tag {i + 1}</text>
        </g>
      ))}
      <g ref={dot}><circle r={5} className="d-dot" /></g>
      <g ref={box} className="d-box"><path d="M-26 -12 V-26 H-12 M12 -26 H26 V-12 M26 12 V26 H12 M-12 26 H-26 V12" /></g>
    </svg>
  );
}

const ROWS = 9, COLS = 26, BUSY = [2, 3, 6];
const HOPS = Array.from({ length: COLS }, (_, i) => {
  const r = (i * 5 + ((i * i) % 7)) % ROWS;
  // the interference arrives part-way; from then on those channels are skipped
  return i > 8 && BUSY.includes(r) ? (r + 2) % ROWS === 6 || BUSY.includes((r + 2) % ROWS) ? 8 : (r + 2) % ROWS : r;
});
/** A link moving between channels and leaving the ones with interference. */
export function Hopping() {
  const ref = useRef<SVGSVGElement>(null), cells = useRef<(SVGRectElement | null)[]>([]), drawn = useRef(-1);
  useClock(ref, (t) => {
    // 15 steps a second is plenty here; repainting the whole chart every frame is slow in Firefox
    const step = Math.floor(t * 15);
    if (step === drawn.current) return;
    drawn.current = step;
    const head = ((step / 15) * 5) % (COLS + 7);
    cells.current.forEach((c, i) => c && (c.style.opacity = i > head ? "0" : String(Math.max(0.28, 1 - (head - i) * 0.09))));
  });
  return (
    <svg ref={ref} className="diagram" viewBox="0 0 720 340" role="img" aria-label="Diagram: a radio link hops between nine channels over time and avoids three that show interference">
      <text x={0} y={16}>Channel</text><text x={720} y={334} textAnchor="end">Time</text>
      {BUSY.map((r) => <rect key={r} className="d-noise" x={9 * 27.7} y={30 + r * 31} width={720 - 9 * 27.7} height={26} />)}
      {Array.from({ length: ROWS }, (_, r) => <line key={r} className="d-rule" x1={0} x2={720} y1={59 + r * 31} y2={59 + r * 31} />)}
      <text className="d-onnoise" x={9 * 27.7 + 10} y={30 + 2 * 31 + 18}>Interference</text>
      {HOPS.map((r, i) => <rect key={i} ref={(n) => { cells.current[i] = n; }} className="d-hop" x={i * 27.7} y={30 + r * 31} width={25} height={26} />)}
    </svg>
  );
}

/* ---------- airborne relay: raise the aircraft until both stations can see it ---------- */
const ridge = (x: number) => 318 - 160 * Math.exp(-(((x - 395) / 142) ** 4)) - 22 * Math.exp(-(((x - 200) / 60) ** 2)) - 14 * Math.exp(-(((x - 600) / 50) ** 2)) - 7 * Math.sin(x / 17);
const LAND = `M0 420 L${Array.from({ length: 91 }, (_, i) => `${i * 8} ${ridge(i * 8).toFixed(1)}`).join(" L")} L720 420 Z`;
const A = { x: 70, y: ridge(70) - 12 }, B = { x: 676, y: ridge(676) - 12 };
function sight(p: { x: number; y: number }, q: { x: number; y: number }) {
  for (let i = 1; i < 80; i++) {
    const x = p.x + ((q.x - p.x) * i) / 80, y = p.y + ((q.y - p.y) * i) / 80;
    if (y > ridge(x) - 2) return { clear: false, x, y };
  }
  return { clear: true, ...q };
}
export function RelayDemo() {
  const [h, setH] = useState(8);
  const R = { x: 395, y: 128 - h * 1.02 };
  const a = sight(A, R), b = sight(B, R), direct = sight(A, B);
  const both = a.clear && b.clear;
  return (
    <figure className="relay">
      <svg viewBox="0 0 720 420" role="img" aria-label={`Cross-section of a ridge between a field team and a ground station. ${both ? "The relay aircraft is high enough to link them." : "The ridge still blocks the relay aircraft from at least one of them."}`}>
        <path className="d-land" d={LAND} />
        <line className="d-faint" x1={A.x} y1={A.y} x2={direct.x} y2={direct.y} strokeDasharray="4 6" />
        {[[A, a], [B, b]].map(([s, e], i) => <line key={i} className={(e as typeof a).clear ? "d-link" : "d-cut"} x1={s.x} y1={s.y} x2={e.x} y2={e.y} />)}
        {[A, B].map((s) => <path key={s.x} className="d-station" d={`M${s.x} ${s.y - 9} l8 16 h-16 Z`} />)}
        <text x={A.x - 46} y={A.y - 22}>Field team</text><text x={B.x + 42} y={B.y - 22} textAnchor="end">Ground station</text>
        <g transform={`translate(${R.x} ${R.y})`} className="d-craft"><path d="M-30 -7 H-10 M10 -7 H30 M-20 -7 V0 M20 -7 V0 M-20 0 H20 M-8 0 L-5 9 H5 L8 0" /></g>
      </svg>
      <div className="slider">
        <label htmlFor="relay-h">Raise the relay aircraft</label>
        <input id="relay-h" type="range" min={0} max={100} value={h} onChange={(e) => setH(+e.target.value)} style={{ "--at": `${h}%` } as React.CSSProperties} aria-valuetext={both ? "Both links clear" : "Link blocked by the ridge"} />
      </div>
      <figcaption aria-live="polite" data-on={both}>{both ? "Both links are clear. The team and the station can talk over the ridge." : "The ridge is still in the way."}</figcaption>
    </figure>
  );
}

/* ---------- task allocation: withdraw an aircraft and its sectors pass to the others ---------- */
const CRAFT = [0, 1, 2, 3].map((i) => ({ x: 135 + i * 150, y: 78 + (i % 2) * 26 }));
const SECTORS = Array.from({ length: 12 }, (_, i) => ({ x: 62 + (i % 6) * 100, y: 200 + Math.floor(i / 6) * 74 }));
export function SwarmDemo() {
  const [out, setOut] = useState<number[]>([]);
  const up = CRAFT.map((_, i) => i).filter((i) => !out.includes(i));
  const share = SECTORS.map((_, i) => up[Math.floor(((i % 6) / 6) * up.length)]);
  return (
    <div className="swarm-demo">
      <svg viewBox="0 0 720 440" role="img" aria-label={`Diagram: ${up.length} aircraft share twelve ground sectors under one operator`}>
        {SECTORS.map((s, i) => {
          const c = CRAFT[share[i]];
          return (
            <g key={i}>
              <line className="d-task" x1={c.x} y1={c.y} x2={s.x + 47} y2={s.y + 33} />
              <rect className="d-sector" x={s.x} y={s.y} width={94} height={66} data-by={share[i]} />
              <text x={s.x + 47} y={s.y + 39} textAnchor="middle">{share[i] + 1}</text>
            </g>
          );
        })}
        {CRAFT.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y})`} className="d-craft" opacity={out.includes(i) ? 0.25 : 1}>
            <path d="M-30 -7 H-10 M10 -7 H30 M-20 -7 V0 M20 -7 V0 M-20 0 H20 M-8 0 L-5 9 H5 L8 0" /><text y={-20} textAnchor="middle">Aircraft {i + 1}</text>
          </g>
        ))}
        <path className="d-super" d="M62 372 H656 M360 372 V392" /><text className="d-operator" x={360} y={418} textAnchor="middle">Operator supervises, and can abort or recall</text>
      </svg>
      <div className="toggles" role="group" aria-label="Withdraw an aircraft">
        {CRAFT.map((_, i) => {
          const gone = out.includes(i);
          return <button key={i} aria-pressed={gone} disabled={!gone && up.length === 1} onClick={() => setOut(gone ? out.filter((o) => o !== i) : [...out, i])}>{gone ? `Return aircraft ${i + 1}` : `Withdraw aircraft ${i + 1}`}</button>;
        })}
      </div>
      <dl className="swarm-list">{swarm.map((s) => <div key={s.name}><dt>{s.name}</dt><dd>{s.text}</dd></div>)}</dl>
    </div>
  );
}
