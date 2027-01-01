"use client";
import { useState } from "react";
import { technology } from "@/content/site";
import { StepList } from "./StepList";
import { Still } from "./Still";

export function Technology() {
  const [active, setActive] = useState(0);
  const pick = (i: number) => {
    setActive(i);
    window.dispatchEvent(new CustomEvent("aeronex:tech", { detail: i }));
  };
  return (
    <section id="technology" className="tech" aria-labelledby="tech-title">
      <div className="pin">
        <Still src="/media/tech.webp" alt="Exploded view of the surveillance quadcopter" />
        <div className="tech-copy">
          <h2 id="tech-title" className="pin-title">Technology and systems integration</h2>
          <StepList id="tech" items={technology} active={active} onPick={pick} />
        </div>
      </div>
    </section>
  );
}
