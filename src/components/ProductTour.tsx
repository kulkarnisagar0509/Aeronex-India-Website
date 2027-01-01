"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { aircraft, aircraftDetail, modelNote, slug, specNote } from "@/content/site";
import type { View } from "@/engine/viewer";
import { useViewer } from "./useViewer";

const VIEWS: [View, string][] = [["angle", "Angle"], ["front", "Front"], ["side", "Side"], ["top", "Top"]];

/** One turntable that stays in view while the four product chapters scroll past it. */
export function ProductTour() {
  const list = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [view, setView] = useState<View | null>("angle");
  const [lines, setLines] = useState(false);
  const [rotors, setRotors] = useState(false);
  const [viewer, state] = useViewer(box, at);

  useEffect(() => {
    const chapters = Array.from(list.current!.querySelectorAll(".chapter"));
    // the chapter crossing the reading line owns the turntable
    const io = new IntersectionObserver((seen) => {
      for (const e of seen) if (e.isIntersecting) setAt(chapters.indexOf(e.target));
    }, { rootMargin: "-62% 0px -37% 0px" });
    chapters.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);

  const key = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setView(null);
    viewer.current?.turn(e.key === "ArrowLeft" ? -0.35 : 0.35);
  };
  const a = aircraft[at];
  return (
    <div className="tour">
      <div className="tour-view" data-state={state}>
        {aircraft.map((c, i) => (
          <Image key={c.name} className="tour-still" data-on={i === at} src={`/media/view-${i}.webp`} width={1400} height={1200} sizes="(max-width: 900px) 100vw, 58vw" alt="" preload={i === 0} />
        ))}
        <div
          ref={box} className="tour-canvas" tabIndex={state === "ready" ? 0 : -1} role="img" onKeyDown={key} onPointerDown={() => setView(null)}
          aria-label={state === "ready" ? `3D model of the ${a.name} aircraft. Use the left and right arrow keys to turn it.` : a.alt}
        />
        {state === "ready" && (
          <div className="tour-tools">
            <div role="group" aria-label="View">
              {VIEWS.map(([v, label]) => (
                <button key={v} aria-pressed={view === v} onClick={() => { setView(v); viewer.current?.aim(v); }}>{label}</button>
              ))}
            </div>
            <div role="group" aria-label="Display">
              <button aria-pressed={lines} onClick={() => { setLines(!lines); viewer.current?.lines(!lines); }}>Line drawing</button>
              <button aria-pressed={rotors} disabled={lines} onClick={() => { setRotors(!rotors); viewer.current?.rotors(!rotors); }}>Rotors</button>
            </div>
          </div>
        )}
      </div>

      <div ref={list} className="tour-list">
        {aircraft.map((c, i) => {
          const d = aircraftDetail[i];
          return (
            <section key={c.name} id={slug(c.name)} className="chapter" aria-labelledby={`${slug(c.name)}-title`}>
              <h2 id={`${slug(c.name)}-title`}>{c.name}</h2>
              <p className="chapter-config">{c.config}</p>
              <p className="chapter-lead">{d.lead}</p>
              <dl className="chapter-specs">
                {c.specs.map((s) => (
                  <div key={s.label}>
                    <dt>{s.label}</dt>
                    <dd>{s.pre && <small>{s.pre} </small>}<b>{s.value}</b> <small>{s.unit}</small></dd>
                  </div>
                ))}
              </dl>
              <dl className="rows">
                {d.build.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                <div><dt>Used for</dt><dd>{d.fit.join(", ")}</dd></div>
              </dl>
              <Image className="chapter-drawing" src={`/media/draw-${i}.webp`} width={1000} height={306} sizes="(max-width: 900px) 92vw, 40vw" alt={`Line drawing of the ${c.name} aircraft from the front, side and top`} />
              <p><Link className="link" href={`/contact?about=${i}`}>Ask about this aircraft</Link></p>
            </section>
          );
        })}
        <p className="tour-note">{specNote} {modelNote}</p>
      </div>
    </div>
  );
}
