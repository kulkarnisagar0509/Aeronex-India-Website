"use client";
import { useEffect, useRef } from "react";
import { aircraft, specNote } from "@/content/site";
import { useSteps } from "./scroll";
import { Still } from "./Still";

export function AircraftShowcase() {
  const root = useRef<HTMLElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const [step, go] = useSteps(root, aircraft.length);
  useEffect(() => {
    // on phones the picker scrolls sideways: keep the current aircraft in view
    const p = picker.current;
    const b = p?.children[step] as HTMLElement | undefined;
    if (p && b && p.scrollWidth > p.clientWidth) p.scrollTo({ left: b.offsetLeft - 24, behavior: "smooth" });
  }, [step]);

  return (
    <section id="aircraft" ref={root} className="aircraft" aria-labelledby="aircraft-title">
      <div className="pin">
        <h2 id="aircraft-title" className="pin-title">Four aircraft, matched to the task</h2>
        <div ref={picker} className="picker" role="group" aria-label="Choose an aircraft">
          {aircraft.map((a, i) => (
            <button key={a.name} aria-pressed={i === step} onClick={() => go(i)}>{a.name}</button>
          ))}
        </div>
        {aircraft.map((a, i) => (
          <article key={a.name} className="craft" data-at={i === step ? "on" : i < step ? "before" : "after"} inert={i !== step}>
            <Still src={`/media/craft-${i}.webp`} alt={a.alt} on={i === step} />
            <div className="craft-copy">
              <h3 className="mask"><span>{a.name}</span></h3>
              <p className="craft-config mask"><span>{a.config}</span></p>
              <p className="craft-text">{a.text}</p>
            </div>
            <dl className="specs">
              {a.specs.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd className="mask"><span>{s.pre && <small>{s.pre} </small>}<b>{s.value}</b> <small>{s.unit}</small></span></dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
        <p className="spec-note">{specNote}</p>
      </div>
    </section>
  );
}
