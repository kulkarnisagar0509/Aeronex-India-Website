"use client";
import { useEffect, useState, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { stepAt } from "@/engine/motion";

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => (lenis = l);
export const pauseScroll = (on: boolean) => (on ? lenis?.stop() : lenis?.start());

export const scrollToTop = () => {
  if (lenis) lenis.scrollTo(0, { duration: 1.6, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });
  else window.scrollTo({ top: 0, behavior: "auto" });
};

export const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Active step of a tall sticky section, in lockstep with the 3D stage. Also publishes --p for the progress rail. */
export function useSteps(ref: RefObject<HTMLElement | null>, n: number) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const el = ref.current;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (s) => {
        el?.style.setProperty("--p", s.progress.toFixed(4));
        setStep(stepAt(s.progress, n));
      },
    });
    return () => st.kill();
  }, [ref, n]);
  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY + ((i + 0.5) / n) * (el.offsetHeight - window.innerHeight);
    if (lenis) lenis.scrollTo(top, { duration: 1.1, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });
    else window.scrollTo({ top, behavior: "auto" });
  };
  return [step, go] as const;
}
