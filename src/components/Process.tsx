"use client";
import { useLayoutEffect, useRef } from "react";
import { principle, process, strengths } from "@/content/site";
import { gsap, prefersReduced } from "./scroll";

export function Process() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (prefersReduced()) return;
    const ctx = gsap.context(() => {
      const st = { trigger: ".steps", start: "top 88%", end: "bottom 88%", scrub: true };
      gsap.fromTo(".steps", { "--run": 0 }, { "--run": 1, ease: "none", scrollTrigger: st });
      gsap.fromTo(".steps li", { opacity: 0.6 }, { opacity: 1, stagger: 0.5, ease: "none", scrollTrigger: st });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section id="approach" ref={root} className="process solid">
      <div className="wrap">
        <div className="principle">
          <h2>{principle.title}</h2>
          <p>{principle.text}</p>
        </div>
        <dl className="strengths">
          {strengths.map((s) => (
            <div key={s.name}><dt>{s.name}</dt><dd>{s.text}</dd></div>
          ))}
        </dl>
        <h2 className="steps-title">From requirement to field-ready system</h2>
        <ol className="steps">
          {process.map((s) => (
            <li key={s.name}><h3>{s.name}</h3><p>{s.text}</p></li>
          ))}
        </ol>
      </div>
    </section>
  );
}
