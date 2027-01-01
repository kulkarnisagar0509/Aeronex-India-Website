"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { Viewer } from "@/engine/viewer";
import { PHONE, canRender3D, forced3D, onFirstUse, rememberSlow, whenIdle, whenVisible } from "./gpu";
import { prefersReduced } from "./scroll";

type Anchors = (at: { x: number; y: number }[], spread: number) => void;
export type ViewerState = "wait" | "ready" | "off";

/** Runs a product viewer inside box: starts when it comes near, recovers from a lost context, frees everything on the way out. */
export function useViewer(box: RefObject<HTMLElement | null>, craft: number, onAnchors?: Anchors) {
  const [state, setState] = useState<ViewerState>("wait");
  const viewer = useRef<Viewer | null>(null);
  const wanted = useRef(craft);
  const anchors = useRef(onAnchors);

  useEffect(() => {
    const host = box.current!;
    let canvas: HTMLCanvasElement | null = null, run = 0, tries = 0, dead = false, stopWaiting = () => {};
    const clear = () => {
      run++;
      canvas?.removeEventListener("webglcontextlost", lost);
      viewer.current?.dispose();
      viewer.current = null;
      canvas?.remove();
    };
    const off = () => {
      clear();
      setState("off");
    };
    const lost = (e: Event) => {
      e.preventDefault();
      off();
      if (++tries <= 2) stopWaiting = whenVisible(boot);
    };
    async function boot() {
      if (dead) return;
      clear();
      const mine = run, node = (canvas = document.createElement("canvas"));
      node.addEventListener("webglcontextlost", lost);
      host.append(node);
      try {
        const { createViewer } = await import("@/engine/viewer");
        if (mine !== run) return;
        const v = await createViewer({
          canvas: node, reduced: prefersReduced(), craft: wanted.current, onAnchors: anchors.current,
          onReady: () => mine === run && setState("ready"),
          onSlow: () => {
            if (forced3D()) return;
            rememberSlow();
            off();
          },
        });
        if (mine !== run) return v.dispose();
        viewer.current = v;
        v.show(wanted.current);
      } catch (err) {
        if (mine !== run) return;
        console.info("3D viewer unavailable, showing still images.", err);
        off();
      }
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (canRender3D()) {
        const wait = window.matchMedia(PHONE).matches && window.scrollY < 10 && !forced3D() ? onFirstUse : whenIdle;
        stopWaiting = wait(() => void boot());
      } else setState("off");
    }, { rootMargin: "300px" });
    io.observe(host);
    return () => {
      dead = true;
      io.disconnect();
      stopWaiting();
      clear();
    };
  }, [box]);

  useEffect(() => {
    wanted.current = craft;
    viewer.current?.show(craft);
  }, [craft]);

  return [viewer, state] as const;
}
