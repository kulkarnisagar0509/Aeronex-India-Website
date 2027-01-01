"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import Lenis from "lenis";
import { ScrollTrigger, gsap, prefersReduced, setLenis } from "./scroll";

/** Wheel smoothing for the whole site. Touch scrolling stays native. Renewed on each page so positions never carry over. */
export function SmoothScroll() {
  const path = usePathname();
  useEffect(() => {
    // fonts and images settle the page height after the first paint
    const settle = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(settle);
    if (prefersReduced()) return;
    const lenis = new Lenis({ lerp: 0.105, anchors: { duration: 1.4 } });
    const raf = (t: number) => lenis.raf(t * 1000);
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, [path]);
  return null;
}
