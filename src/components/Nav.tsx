"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { nav } from "@/content/site";
import { ScrollTrigger, pauseScroll } from "./scroll";

const WIDE = "(min-width: 901px) and (min-aspect-ratio: 105/100)";

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(-1);
  const bar = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const leaving = useRef(0);

  // the bar steps aside while reading down and returns on the way up
  useEffect(() => {
    let from = window.scrollY;
    const node = bar.current!;
    node.dataset.hidden = "false";
    node.dataset.top = String(from < 40);
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (s) => {
        const y = s.scroll();
        node.dataset.top = String(y < 40);
        if (y < 120) node.dataset.hidden = "false";
        else if (Math.abs(y - from) > 12) node.dataset.hidden = String(y > from);
        if (Math.abs(y - from) > 12) from = y;
      },
    });
    return () => st.kill();
  }, [path]);

  useEffect(() => {
    if (!open) return;
    pauseScroll(true);
    document.documentElement.dataset.menu = "open";
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    // the full-screen menu only exists on narrow layouts
    const wide = window.matchMedia(WIDE);
    const grew = () => wide.matches && setOpen(false);
    window.addEventListener("keydown", key);
    wide.addEventListener("change", grew);
    return () => {
      pauseScroll(false);
      delete document.documentElement.dataset.menu;
      window.removeEventListener("keydown", key);
      wide.removeEventListener("change", grew);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setMenu(-1);
  };
  const hover = (i: number) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !window.matchMedia(WIDE).matches) return;
    window.clearTimeout(leaving.current);
    if (i < 0) leaving.current = window.setTimeout(() => setMenu(-1), 160);
    else setMenu(i);
  };
  const current = (href: string) => path === href.split("#")[0];

  return (
    <header ref={bar} className="nav" data-top="true" data-open={open} data-menu={menu >= 0}>
      <Link href="/" className="nav-logo" onClick={close} aria-label="Aeronex India home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-horizontal-white.svg" width={198} height={30} alt="" />
      </Link>
      <button ref={toggle} className="nav-toggle" aria-expanded={open} aria-controls="nav-links" onClick={() => (open ? close() : setOpen(true))}>
        {open ? "Close" : "Menu"}
      </button>
      <nav id="nav-links" aria-label="Main">
        <ul className="nav-list">
          {nav.map((n, i) => {
            const on = menu === i;
            const here = current(n.href) || !!n.children?.some((c) => !c.href.includes("#") && current(c.href));
            return (
              <li
                key={n.href} className="nav-item" data-open={on} onPointerEnter={hover(i)} onPointerLeave={hover(-1)}
                onBlur={(e) => !open && !e.currentTarget.contains(e.relatedTarget) && setMenu((m) => (m === i ? -1 : m))}
                onKeyDown={(e) => {
                  if (e.key !== "Escape" || !on) return;
                  e.stopPropagation();
                  setMenu(-1);
                  e.currentTarget.querySelector("button")?.focus();
                }}
              >
                <Link href={n.href} className="nav-link" onClick={close} data-here={here} aria-current={path === n.href ? "page" : undefined}>{n.label}</Link>
                {n.children && (
                  <>
                    <button className="nav-more" aria-expanded={on} aria-controls={`nav-${i}`} aria-label={`${n.label} menu`} onClick={() => setMenu(on ? -1 : i)} />
                    <div id={`nav-${i}`} className="nav-drop">
                      <ul>
                        {n.children.map((c) => (
                          <li key={c.label}>
                            <Link href={c.href} onClick={close} aria-current={!c.href.includes("#") && path === c.href ? "page" : undefined}>
                              {c.label}{c.note && <small>{c.note}</small>}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <Link href="/contact" onClick={close} className="btn btn-small" aria-current={path === "/contact" ? "page" : undefined}>Contact us</Link>
      </nav>
    </header>
  );
}
