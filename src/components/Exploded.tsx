"use client";
import { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, prefersReduced } from "./scroll";
import { PHONE } from "./gpu";
import { useViewer } from "./useViewer";

const STILL = getImageProps({ src: "/media/tech.webp", width: 1920, height: 1080, sizes: "100vw", alt: "", loading: "eager", fetchPriority: "high" }).props;
const PARTS = ["Navigation sensors and antennas", "Flight controller and power distribution", "Motors and folding arms", "Payload interface and camera", "Landing gear"];

/** The surveillance aircraft taken apart. Scrolling opens it; the slider puts it back under the visitor's hand. */
export function Exploded({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const tags = useRef<(HTMLLIElement | null)[]>([]);
  const held = useRef(false);
  const [open, setOpen] = useState(0);
  const [viewer, state] = useViewer(box, 0, (at, spread) => {
    const w = box.current?.clientWidth ?? 0;
    at.forEach((p, i) => {
      const t = tags.current[i];
      if (!t) return;
      t.style.opacity = String(Math.max(0, spread * 2.2 - 1.2));
      const flip = p.x + t.offsetWidth + 64 > w;
      t.dataset.flip = String(flip);
      t.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(${flip ? "-100%" : "0"}, -50%)`;
    });
  });

  useEffect(() => viewer.current?.explode(open), [open, state, viewer]);
  useEffect(() => {
    if (state !== "ready") return;
    if (prefersReduced()) return setOpen(1);
    // opens over the first half screen of scrolling, until the visitor takes the slider
    const st = gsap.to({}, {
      scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: (s) => !held.current && setOpen(Math.min(1, s.progress * 1.35)) },
    });
    return () => {
      st.scrollTrigger?.kill();
      st.kill();
    };
  }, [state]);

  return (
    <section ref={root} className="exploded" data-state={state}>
      <div className="pin">
        <picture>
          {/* phones open on the assembled aircraft, in the pose the live model starts from */}
          {state !== "off" && <source media={PHONE} srcSet="/media/quad-pose.webp" />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...STILL} alt="" className="exploded-still" />
        </picture>
        <div ref={box} className="exploded-canvas" role="img" aria-label="Surveillance aircraft separated into its main modules" />
        <ul className="tags" aria-label="Main modules">
          {PARTS.map((p, i) => <li key={p} ref={(n) => { tags.current[i] = n; }}>{p}</li>)}
        </ul>
        <div className="exploded-copy">{children}
          {/* always in the layout, hidden only when there is no live model, so the copy never jumps */}
          <div className="exploded-tools" data-on={state !== "off"}>
            <div className="slider exploded-slider">
              <label htmlFor="take-apart">Take it apart</label>
              <input
                id="take-apart" type="range" min={0} max={100} value={Math.round(open * 100)} style={{ "--at": `${open * 100}%` } as React.CSSProperties}
                onChange={(e) => { held.current = true; setOpen(+e.target.value / 100); }}
              />
            </div>
            <ol className="legend" aria-hidden="true">{PARTS.map((p) => <li key={p}>{p}</li>)}</ol>
          </div>
        </div>
      </div>
    </section>
  );
}
