"use client";
import Image from "next/image";
import { useState } from "react";
import { engagement } from "@/content/site";

export function Engage() {
  const [open, setOpen] = useState(0);
  return (
    <section id="engage" className="engage solid" aria-labelledby="engage-title">
      <h2 id="engage-title" className="wrap">Ways to work with us</h2>
      <ul className="slices">
        {engagement.map((e, i) => (
          <li key={e.name} data-on={i === open}>
            <button aria-pressed={i === open} onClick={() => setOpen(i)} onPointerEnter={(p) => p.pointerType === "mouse" && setOpen(i)} onFocus={() => setOpen(i)}>
              <Image src={`/media/engage-${i}.webp`} width={1000} height={1150} sizes="(max-width: 900px) 100vw, 46vw" alt="" />
              <span>{e.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
