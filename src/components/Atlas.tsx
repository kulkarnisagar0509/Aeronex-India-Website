"use client";
import Link from "next/link";
import { useRef } from "react";
import { missionDetail, missions, slug } from "@/content/site";
import { Still } from "./Still";
import { useSteps } from "./scroll";

/** The mission map held behind four chapters that scroll over it. The camera flies on as each one arrives. */
export function Atlas({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [step] = useSteps(root, missions.length);
  return (
    <section className="atlas">
      {/* the stretch of scroll the camera follows; set so each flight happens between two chapters */}
      <div id="missions" ref={root} className="atlas-mark" aria-hidden="true" />
      <div className="pin">
        {missions.map((m, i) => <Still key={m.name} src={`/media/mission-${i}.webp`} alt="" on={i === step} />)}
        <div className="map-labels" aria-hidden="true">
          {missions.map((m, i) => m.labels.map((l, j) => <span key={l} data-map-label={`${i}:${j}`}>{l}</span>))}
        </div>
      </div>
      <div className="atlas-over">
        <div className="atlas-intro">{children}</div>
        {missions.map((m, i) => (
          <article key={m.name} id={slug(m.name)} className="atlas-chapter" aria-labelledby={`${slug(m.name)}-t`}>
            <div>
              <h2 id={`${slug(m.name)}-t`}>{m.name}</h2>
              <p className="atlas-text">{m.text}</p>
              <ul className="ticks">{missionDetail[i].points.map((p) => <li key={p}>{p}</li>)}</ul>
              <p className="atlas-links">{missionDetail[i].links.map((l) => <Link key={l.href} className="link" href={l.href}>{l.label}</Link>)}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
