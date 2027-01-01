"use client";
import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { company } from "@/content/site";
import { gsap, prefersReduced } from "./scroll";

export function About() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (prefersReduced()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".about-statement span", { opacity: 0.45 }, {
        opacity: 1, stagger: 0.1, ease: "none",
        scrollTrigger: { trigger: ".about-statement", start: "top 82%", end: "bottom 48%", scrub: true },
      });
      gsap.fromTo(".about-photo", { "--open": 0 }, {
        "--open": 1, duration: 1.3, ease: "power3.inOut", scrollTrigger: { trigger: ".about-photo", start: "top 78%", once: true },
      });
      gsap.fromTo(".about-photo img", { yPercent: -5 }, {
        yPercent: 5, ease: "none", scrollTrigger: { trigger: ".about-photo", start: "top bottom", end: "bottom top", scrub: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="about" ref={root} className="about solid">
      <div className="wrap">
        <h2 className="about-statement">
          {company.statement.split(" ").map((w, i) => <span key={i}>{w} </span>)}
        </h2>
        <figure className="about-photo">
          <Image src="/media/quad-photo.webp" width={1184} height={760} sizes="(max-width: 900px) 100vw, 58vw" alt="Aeronex India surveillance quadcopter with folding carbon arms and stabilised camera" />
        </figure>
        <div className="about-body">
          <p className="about-objective">{company.objective}</p>
          <p>{company.scope}</p>
          <h3>Sectors we work in</h3>
          <ul className="sectors">{company.sectors.map((s) => <li key={s}>{s}</li>)}</ul>
          <p className="about-more"><Link className="link" href="/about">More about the company</Link></p>
        </div>
      </div>
    </section>
  );
}
