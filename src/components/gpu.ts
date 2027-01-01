/** Decides, per device, whether live 3D is worth starting. Everything else gets the still renders. */
const KEY = "aeronex:stills";

export function rememberSlow() {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {} // storage can be blocked; the next page will simply measure again
}

let verdict: boolean | undefined;
export function canRender3D() {
  const ask = new URLSearchParams(location.search).get("3d");
  if (ask === "off") return false;
  try {
    if (ask === "on") sessionStorage.removeItem(KEY);
    else if (sessionStorage.getItem(KEY)) return false;
  } catch {}
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 2) return false;
  return (verdict ??= probe());
}

/** `?3d=on` keeps the live scene however slow it gets. For rendering stills and for support calls. */
export const forced3D = () => new URLSearchParams(location.search).get("3d") === "on";

/** True only for a real GPU with WebGL 2. Software renderers are recognised by name where the browser reveals it. */
function probe() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    let name = String(gl.getParameter(gl.RENDERER));
    // Firefox gives the real name here; Chrome and Safari need the extension
    if (/^webkit webgl$/i.test(name)) {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      if (info) name = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|basic render|software/i.test(name);
  } catch {
    return false;
  }
}

/** Waits for the page to finish loading and go quiet, so text and images are never held up by 3D. Returns a cancel. */
export function whenIdle(fn: () => void) {
  let idle = 0, timer = 0;
  const ask = () => {
    if ("requestIdleCallback" in window) idle = requestIdleCallback(fn, { timeout: 1200 });
    else timer = setTimeout(fn, 200) as unknown as number; // Safari
  };
  if (document.readyState === "complete") ask();
  else window.addEventListener("load", ask, { once: true });
  return () => {
    window.removeEventListener("load", ask);
    if (idle) cancelIdleCallback(idle);
    clearTimeout(timer);
  };
}

/** Calls back once when the tab is in front again, or straight away if it already is. */
export function whenVisible(fn: () => void) {
  if (!document.hidden) {
    const t = setTimeout(fn, 1200);
    return () => clearTimeout(t);
  }
  const seen = () => {
    if (document.hidden) return;
    document.removeEventListener("visibilitychange", seen);
    fn();
  };
  document.addEventListener("visibilitychange", seen);
  return () => document.removeEventListener("visibilitychange", seen);
}

/** Phones open on stills; live 3D starts at the first touch or scroll. */
export const PHONE = "(max-width: 600px) and (pointer: coarse)";
const FIRST = ["scroll", "touchstart", "pointerdown", "keydown"] as const;
export function onFirstUse(fn: () => void) {
  const stop = new AbortController();
  const go = () => {
    stop.abort();
    fn();
  };
  for (const e of FIRST) window.addEventListener(e, go, { passive: true, signal: stop.signal });
  return () => stop.abort();
}
