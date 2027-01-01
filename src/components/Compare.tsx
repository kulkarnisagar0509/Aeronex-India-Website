"use client";
import { useRef } from "react";
import { aircraft, measures } from "@/content/site";
import { useSteps } from "./scroll";

const at = (i: number, step: number) => (i === step ? "on" : i < step ? "before" : "after");

/** The four aircraft side by side. In the 3D stage each one climbs to its figure, drawn to scale from the floor. */
export function Compare() {
  const root = useRef<HTMLElement>(null);
  const [step, go] = useSteps(root, measures.length);
  return (
    <section id="compare" ref={root} className="compare" aria-labelledby="compare-title">
      <div className="pin">
        <h2 id="compare-title" className="pin-title">Compare payload, endurance and range</h2>
        <div className="tabs" role="group" aria-label="Choose a figure to compare">
          {measures.map((m, i) => <button key={m.name} aria-pressed={i === step} onClick={() => go(i)}>{m.short}</button>)}
        </div>
        <dl className="lanes">
          {aircraft.map((a, n) => (
            <div key={a.name}>
              {/* stands in for the 3D gauge when the live stage is unavailable */}
              <i aria-hidden="true" style={{ transform: `scaleY(${measures[step].scale[n] / Math.max(...measures[step].scale)})` }} />
              <dt>{a.name}</dt>
              <dd className="swap">
                {a.specs.map((s, i) => (
                  <span key={s.label} data-at={at(i, step)} aria-hidden={i !== step}>
                    {s.pre && <small>{s.pre} </small>}<b>{s.value}</b> <small>{s.unit}</small>
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <p className="lanes-note">{measures[step].name}. Heights are drawn to scale from the upper figure.</p>
      </div>
    </section>
  );
}
