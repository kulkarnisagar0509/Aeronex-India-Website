"use client";
import { useState } from "react";
import { aircraft, measures, slug } from "@/content/site";

const ASK = [
  { label: "Payload", unit: "kg", max: 50, step: 1, start: 4 },
  { label: "Endurance", unit: "min", max: 180, step: 5, start: 25 },
  { label: "Range", unit: "km", max: 25, step: 1, start: 8 },
];
const say = (i: number, v: number) => (i === 1 && v >= 60 ? `${+(v / 60).toFixed(1)} h` : `${v} ${ASK[i].unit}`);

/** Sets a requirement against each aircraft's upper figure. */
export function Finder() {
  const [need, setNeed] = useState(ASK.map((a) => a.start));
  const fits = aircraft.map((_, n) => measures.every((m, i) => m.scale[n] >= need[i]));
  const names = aircraft.filter((_, n) => fits[n]).map((a) => a.name);
  return (
    <div className="finder">
      <div className="finder-ask">
        {ASK.map((a, i) => (
          <div key={a.label} className="slider">
            <label htmlFor={`need-${i}`}>{a.label} needed</label>
            <output htmlFor={`need-${i}`}>{say(i, need[i])}</output>
            <input
              id={`need-${i}`} type="range" min={0} max={a.max} step={a.step} value={need[i]} aria-valuetext={say(i, need[i])}
              style={{ "--at": `${(need[i] / a.max) * 100}%` } as React.CSSProperties}
              onChange={(e) => setNeed(need.map((v, k) => (k === i ? +e.target.value : v)))}
            />
          </div>
        ))}
        <p className="finder-answer" aria-live="polite">
          {names.length ? <>Within target figures: <strong>{names.join(", ")}</strong></> : <>No standard configuration covers all three. <a className="link" href="/contact">Ask about a customised system</a></>}
        </p>
      </div>
      <ul className="finder-list">
        {aircraft.map((a, n) => (
          <li key={a.name} data-fits={fits[n]}>
            <a href={`#${slug(a.name)}`}>{a.name}<span className="sr"> {fits[n] ? "meets" : "does not meet"} the requirement</span></a>
            <div className="finder-bars" aria-hidden="true">
              {measures.map((m, i) => (
                <span key={m.short} data-short={m.scale[n] < need[i]}>
                  <i style={{ transform: `scaleX(${m.scale[n] / ASK[i].max})` }} />
                  <b style={{ left: `${(need[i] / ASK[i].max) * 100}%` }} />
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
