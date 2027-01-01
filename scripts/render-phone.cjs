// Renders the phone opening images from the live scenes: node scripts/render-phone.cjs [base]
const { execSync } = require("child_process");
const { chromium } = require(require("path").join(execSync("npm root -g").toString().trim(), "playwright"));
const sharp = require("sharp");
const BASE = process.argv[2] || "http://localhost:3000";
const HIDE = "header,footer,.totop,.map-labels,.stage::after,nextjs-portal{visibility:hidden!important} .stage img{display:none!important}";
const JOBS = [
  ["hero-tall", 412, 892, "/", '[data-stage="ready"]'], ["hero-short", 390, 664, "/", '[data-stage="ready"]'],
  ["map-tall", 412, 892, "/applications", "[data-built]"], ["map-short", 390, 664, "/applications", "[data-built]"],
  ["quad-pose", 412, 839, "/technology", '.exploded[data-state="ready"]'],
];
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  for (const [name, width, height, path, ready] of JOBS) {
    const pose = name === "quad-pose"; // with reduced motion this one would open already taken apart
    const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true, reducedMotion: pose ? "no-preference" : "reduce" });
    const p = await c.newPage();
    await p.goto(`${BASE}${path}?3d=on`);
    await p.waitForSelector(ready, { timeout: 40000, state: "attached" });
    await p.addStyleTag({ content: HIDE + (pose ? ".exploded-copy,.tags{visibility:hidden!important}" : "main{visibility:hidden!important}") });
    await p.waitForTimeout(2500);
    const shot = pose ? await p.locator(".exploded-canvas").screenshot() : await p.screenshot();
    const info = await sharp(shot).resize(900).webp({ quality: 80 }).toFile(`public/media/${name}.webp`);
    console.log(name, info.width, info.height, info.size);
    await c.close();
  }
  await b.close();
})();
