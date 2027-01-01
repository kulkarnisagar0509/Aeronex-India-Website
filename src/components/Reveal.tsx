"use client";
import { useLayoutEffect, useRef } from "react";
import { gsap, prefersReduced } from "./scroll";

/**
 * Scroll-linked touches for server-rendered pages, switched on with data attributes:
 *   data-drift   the image moves slightly slower than the page
 *   data-open    the slanted mask opens as it arrives
 *   data-run     a line draws along with the scroll
 * Content is complete and visible without any of them.
 */
export function Reveal({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  // a layout effect, so GSAP undoes its work while the elements are still in the page (otherwise Chrome keeps the images forever)
  useLayoutEffect(() => {
    if (prefersReduced()) return;
    const ctx = gsap.context(() => {
      const all = (s: string) => gsap.utils.toArray<HTMLElement>(s, root.current);
      all("[data-drift]").forEach((el) => gsap.fromTo(el, { yPercent: -4 }, { yPercent: 4, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } }));
      all("[data-open]").forEach((el) => gsap.fromTo(el, { "--open": 0 }, { "--open": 1, duration: 1.2, ease: "power3.inOut", scrollTrigger: { trigger: el, start: "top 82%", once: true } }));
      all("[data-run]").forEach((el) => gsap.fromTo(el, { "--run": 0 }, { "--run": 1, ease: "none", scrollTrigger: { trigger: el, start: "top 70%", end: "bottom 70%", scrub: true } }));
    }, root);
    return () => ctx.revert();
  }, []);
  return <div ref={root} className="solid">{children}</div>;
}
