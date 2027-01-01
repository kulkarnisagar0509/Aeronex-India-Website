"use client";
import { useRef } from "react";
import { missions } from "@/content/site";
import { StepList } from "./StepList";
import { Still } from "./Still";
import { useSteps } from "./scroll";

export function Missions() {
  const root = useRef<HTMLElement>(null);
  const [step, go] = useSteps(root, missions.length);
  return (
    <section id="missions" ref={root} className="missions" aria-labelledby="missions-title">
      <div className="pin">
        {missions.map((m, i) => <Still key={m.name} src={`/media/mission-${i}.webp`} alt={m.alt} on={i === step} />)}
        <div className="map-labels" aria-hidden="true">
          {missions.map((m, i) => m.labels.map((l, j) => <span key={l} data-map-label={`${i}:${j}`}>{l}</span>))}
        </div>
        <div className="missions-copy">
          <h2 id="missions-title" className="pin-title">Where the aircraft go to work</h2>
          <StepList id="mission" items={missions} active={step} onPick={go} />
        </div>
      </div>
    </section>
  );
}
