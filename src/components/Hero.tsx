"use client";
import { useLayoutEffect, useRef } from "react";
import { gsap, prefersReduced } from "./scroll";
import { Still } from "./Still";

export function Hero() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (prefersReduced()) return;
    const ctx = gsap.context(() => {
      gsap.to(".hero-copy", {
        yPercent: -14, autoAlpha: 0, ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "38% top", scrub: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="top" ref={root} className="hero">
      <div className="pin">
        <Still src="/media/hero.webp" alt="Aeronex surveillance quadcopter above ridges at first light" />
        <div className="hero-copy">
          <h1>
            <span className="line"><span>Aerial capability,</span></span>
            <span className="line"><span>built around the mission</span></span>
          </h1>
          <div className="hero-foot">
            <p>Aeronex India designs, builds and integrates unmanned aircraft for defence, security, logistics and field support.</p>
            <div className="actions">
              <a className="btn" href="#aircraft">See the aircraft</a>
              <a className="link" href="#contact">Contact us</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
