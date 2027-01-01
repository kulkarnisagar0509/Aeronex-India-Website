"use client";
import { useEffect, useRef } from "react";
import type { Engine } from "@/engine";
import { PHONE, canRender3D, forced3D, onFirstUse, rememberSlow, whenIdle, whenVisible } from "./gpu";
import { prefersReduced } from "./scroll";

const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** The live 3D scene behind a page. Falls back to still renders, which each section carries itself. */
export function Stage({ scene = "home" }: { scene?: "home" | "map" }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const host = box.current!;
    let engine: Engine | null = null;
    let canvas: HTMLCanvasElement | null = null;
    let stopWaiting = () => {};
    let dead = false, leaving = false, run = 0, tries = 0, tech = 0;
    const phone = window.matchMedia(PHONE).matches && !forced3D();

    const clear = () => {
      run++;
      canvas?.removeEventListener("webglcontextlost", lost);
      engine?.dispose();
      canvas?.remove();
      engine = canvas = null;
      delete root.dataset.built;
    };
    const off = () => {
      clear();
      root.dataset.stage = "off";
    };
    // phones drop the context when memory is short or the app is in the background: show stills, then rebuild
    const lost = (e: Event) => {
      e.preventDefault();
      off();
      if (++tries <= 2) stopWaiting = whenVisible(boot);
    };
    function boot() {
      if (dead) return;
      clear();
      const mine = run;
      const node = (canvas = document.createElement("canvas"));
      node.addEventListener("webglcontextlost", lost);
      host.append(node);
      root.dataset.stage = "loading";
      import("@/engine")
        .then((m) => (mine === run ? m.createEngine({
          canvas: node, scene, reduced: prefersReduced(), calm: phone,
          onReady: () => mine === run && (root.dataset.stage = "ready"),
          onBuilt: () => mine === run && (root.dataset.built = "true"),
          onSlow: () => {
            if (forced3D() || leaving) return;
            leaving = true;
            rememberSlow();
            // have the stills in hand before the live scene goes, so nothing flashes black
            const stills = [...document.querySelectorAll<HTMLImageElement>("img.still")].map((i) => ((i.loading = "eager"), i.decode().catch(() => {})));
            Promise.race([Promise.all(stills), new Promise((r) => setTimeout(r, 2500))]).then(() => mine === run && off());
          },
        }) : null))
        .then((e) => {
          if (mine !== run) return e?.dispose();
          engine = e;
          engine?.setTech(tech); // a choice made while the stage was still loading
        })
        .catch((err) => {
          if (mine !== run) return;
          console.info("3D stage unavailable, showing still images.", err);
          off();
        });
    }

    const onTech = (e: Event) => engine?.setTech((tech = (e as CustomEvent<number>).detail));
    window.addEventListener("aeronex:tech", onTech);
    if (canRender3D()) stopWaiting = phone && window.scrollY < 10 && !location.hash ? onFirstUse(boot) : whenIdle(boot);
    else off();
    return () => {
      dead = true;
      stopWaiting();
      clear();
      window.removeEventListener("aeronex:tech", onTech);
      delete root.dataset.stage;
    };
  }, [scene]);

  const phoneStill = scene === "home" ? "hero" : "map";
  return (
    <div ref={box} className="stage" data-scene={scene} aria-hidden="true">
      {/* phones: the finished opening pose. Elsewhere on the homepage: the landscape, so it is there before the aircraft is */}
      <picture>
        <source media={`${PHONE} and (max-height: 739px)`} srcSet={`/media/${phoneStill}-short.webp`} />
        <source media={PHONE} srcSet={`/media/${phoneStill}-tall.webp`} />
        {scene === "home" && <source media="(min-aspect-ratio: 105/100)" srcSet="/media/plate-wide.webp" />}
        <img src={scene === "home" ? "/media/plate-tall.webp" : EMPTY} alt="" fetchPriority="high" />
      </picture>
    </div>
  );
}
