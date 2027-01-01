"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ScrollTrigger, scrollToTop } from "./scroll";

export function ToTop() {
  const button = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  useEffect(() => {
    button.current?.removeAttribute("data-on");
    const st = ScrollTrigger.create({
      start: () => window.innerHeight * 0.9,
      end: "max",
      onUpdate: (s) => button.current?.toggleAttribute("data-on", s.progress > 0),
    });
    return () => st.kill();
  }, [path]);
  return <button ref={button} className="to-top" aria-label="Back to top" title="Back to top" onClick={scrollToTop} />;
}
