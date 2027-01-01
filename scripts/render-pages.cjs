// Renders the inner pages' images from the live 3D models. Needs a running server and a global Playwright.
// Usage: node scripts/render-pages.cjs [http://localhost:3000] [views|swarm|cards]
const path = require("node:path");
const root = require("node:child_process").execSync("npm root -g").toString().trim();
const { chromium } = require(root + "/playwright");
const sharp = require("sharp");
const media = (f) => path.join(__dirname, "../public/media", f);
const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const only = process.argv[3];
const INK = { r: 5, g: 9, b: 18 };

async function views(b) {
  const p = await b.newPage({ viewport: { width: 2414, height: 1200 } }); // the turntable takes 58% of the width: 1400 x 1200
  await p.goto(`${base}/products?3d=on`);
  await p.waitForSelector('.tour-view[data-state="ready"]', { timeout: 45000 });
  await p.addStyleTag({ content: ".nav, .to-top, .tour-still { display: none !important } .tour-tools { opacity: 0 }" });
  const press = (name) => p.locator(".tour-tools").getByRole("button", { name, exact: true }).click({ force: true });
  const shot = () => p.locator(".tour-canvas").screenshot();
  const centre = (i) => p.evaluate((i) => {
    const r = document.querySelectorAll(".chapter")[i].getBoundingClientRect();
    scrollTo({ top: r.top + scrollY + r.height / 2 - innerHeight / 2, behavior: "instant" });
  }, i);
  for (let i = 0; i < 4; i++) {
    await p.setViewportSize({ width: 2414, height: 1200 });
    await centre(i);
    await press("Angle");
    await p.waitForTimeout(1800);
    await sharp(await shot()).webp({ quality: 82 }).toFile(media(`view-${i}.webp`));
    await p.setViewportSize({ width: 1000, height: 560 }); // near final size, so lines keep their weight
    await centre(i);
    await press("Line drawing");
    const parts = [];
    for (const [k, v] of ["Front", "Side", "Top"].entries()) {
      await press(v);
      await p.waitForTimeout(1500);
      const cut = await sharp(await shot()).trim({ background: INK, threshold: 12 }).png().toBuffer();
      parts.push({ input: await sharp(cut).resize(320, 290, { withoutEnlargement: true, fit: "contain", background: INK }).png().toBuffer(), left: k * 340, top: 8 });
    }
    await press("Line drawing");
    await sharp({ create: { width: 1000, height: 306, channels: 3, background: INK } }).composite(parts).png().toBuffer().then((x) => sharp(x).linear(1.1, 0).webp({ quality: 88 }).toFile(media(`draw-${i}.webp`)));
  }
  // a large plan view for the capabilities page
  await p.setViewportSize({ width: 1724, height: 1000 });
  await centre(3);
  await press("Line drawing");
  await press("Top");
  await p.waitForTimeout(1500);
  await sharp(await shot()).resize(1000, 1000, { fit: "contain", background: INK }).webp({ quality: 84 }).toFile(media("plan.webp"));
  await p.close();
}

async function swarm(b) {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(`${base}/?3d=on`);
  await p.waitForFunction(() => document.documentElement.dataset.stage === "ready");
  await p.evaluate(() => scrollTo({ top: 1200, behavior: "instant" }));
  await p.waitForFunction(() => document.documentElement.dataset.built, null, { timeout: 45000 });
  await p.evaluate(() => {
    const e = document.getElementById("technology");
    scrollTo({ top: e.getBoundingClientRect().top + scrollY + 0.5 * (e.offsetHeight - innerHeight), behavior: "instant" });
    document.querySelectorAll(".tech-copy button")[3].click();
  });
  await p.addStyleTag({ content: "main, header, footer, .to-top, .stage::after, .stage picture { opacity: 0 !important }" });
  await p.waitForTimeout(4000);
  await sharp(await p.screenshot()).webp({ quality: 82 }).toFile(media("swarm.webp"));
  await p.close();
}

async function cards() {
  // the sensing comparison: the opening scene in daylight grading, and as a white-hot greyscale
  const scene = () => sharp(media("hero.webp"));
  await scene().modulate({ brightness: 1.35, saturation: 0.85 }).webp({ quality: 80 }).toFile(media("sense-day.webp"));
  const grey = await scene().greyscale().normalise({ lower: 1, upper: 97 }).gamma(1.8).png().toBuffer();
  const hot = await sharp(grey).negate({ alpha: false }).png().toBuffer();
  await sharp(hot).linear(1.35, -110).blur(0.6).webp({ quality: 80 }).toFile(media("sense-night.webp"));
  const logo = await sharp(path.join(__dirname, "../public/brand/logo-stacked-white.svg")).resize(300).toBuffer();
  for (const [name, from] of [["about", "contact"], ["products", "view-3"], ["technology", "tech"], ["applications", "mission-0"], ["capabilities", "craft-1"], ["research", "swarm"], ["contact", "craft-2"]])
    await sharp(media(`${from}.webp`)).resize(1200, 630, { fit: "cover", position: from === "view-3" ? "centre" : "right" }).composite([{ input: logo, left: 60, top: 430 }]).jpeg({ quality: 84 }).toFile(media(`og-${name}.jpg`));
}

(async () => {
  const b = await chromium.launch({ channel: "chromium", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
  if (!only || only === "views") await views(b);
  if (!only || only === "swarm") await swarm(b);
  await b.close();
  if (!only || only === "cards") await cards();
})();
