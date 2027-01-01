// Re-renders public/media from the live 3D stage. Needs a running server and Playwright.
// Usage: node scripts/render-stills.cjs [http://localhost:3000] [name filter, e.g. engage]
const path = require("node:path");
const root = require("node:child_process").execSync("npm root -g").toString().trim();
const { chromium } = require(root + "/playwright");
const sharp = require("sharp");
const out = path.join(__dirname, "../public/media");
const url = process.argv[2] || "http://localhost:3000/";
const only = new RegExp(process.argv[3] || ".");
const stills = [
  ["hero", "top", 0], ["craft-0", "aircraft", 0.125], ["craft-1", "aircraft", 0.375], ["craft-2", "aircraft", 0.625], ["craft-3", "aircraft", 0.95],
  ["tech", "technology", 0.5, 5], ["mission-0", "missions", 0.125], ["mission-1", "missions", 0.375], ["mission-2", "missions", 0.625],
  ["mission-3", "missions", 0.95], ["contact", "contact", 0],
].filter(([name]) => only.test(name));
// upright shots for "Ways to work with us", in page order; the last value is how much of the frame to keep
const engage = [["aircraft", 0.625, undefined, 0.72], ["technology", 0.5, 0, 1], ["technology", 0.5, 2, 1], ["top", 0, undefined, 0.68], ["technology", 0.5, 5, 0.68]];

async function open(browser, width, height, plate, deviceScaleFactor = 1) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
  if (plate) await page.addInitScript((plate) => document.addEventListener("readystatechange", () => (document.documentElement.dataset.plate = plate)), plate);
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.dataset.stage === "ready", null, { timeout: 45000 });
  await page.addStyleTag({ content: "main, header, footer, .to-top, .stage::after, .stage picture { opacity: 0 !important }" });
  await page.waitForTimeout(plate ? 900 : 7000);
  return page;
}
async function go(page, id, pr, tech) {
  await page.evaluate(([id, pr]) => {
    const e = document.getElementById(id);
    scrollTo({ top: e.getBoundingClientRect().top + scrollY + pr * (e.offsetHeight - innerHeight), behavior: "instant" });
  }, [id, pr]);
  if (tech !== undefined) await page.evaluate((t) => document.querySelectorAll(".tech-copy button")[t].click(), tech);
  await page.waitForTimeout(3000);
}
const save = (png, name, quality = 80) => sharp(png).webp({ quality }).toFile(path.join(out, `${name}.webp`));

(async () => {
  const b = await chromium.launch({ channel: "chromium", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
  // landscape without the aircraft, shown while the stage loads
  const jobs = [["plate-wide", 2200, 1000], ["plate-tall", 1000, 1640]].filter(([name]) => only.test(name)).map(async ([name, w, h]) => {
    const p = await open(b, w, h, "land");
    await save(await p.screenshot(), name, 72);
    await p.close();
  });
  await Promise.all(jobs);
  // the four aircraft parked in line, for the footer
  if (only.test("fleet")) {
    const f = await open(b, 2400, 900, "fleet");
    await f.waitForFunction(() => document.documentElement.dataset.built, null, { timeout: 45000 });
    await go(f, "compare", 0.15);
    await save(await f.screenshot(), "fleet", 84);
    await f.close();
  }
  if (stills.length) {
  const p = await open(b, 1920, 1080);
  for (const [name, id, pr, tech] of stills) {
    await go(p, id, pr, tech);
    const png = await p.screenshot();
    await save(png, name);
    if (name === "hero") {
      const logo = await sharp(path.join(out, "../brand/logo-stacked-white.svg")).resize(360).toBuffer();
      await sharp(png).resize(1200, 630, { fit: "cover" }).composite([{ input: logo, left: 70, top: 390 }]).jpeg({ quality: 86 }).toFile(path.join(out, "og.jpg"));
    }
  }
  await p.close();
  }
  if (only.test("engage")) {
  const u = await open(b, 1000, 1150, undefined, 1.5);
  for (const [i, [id, pr, tech, keep]] of engage.entries()) {
    await go(u, id, pr, tech);
    const width = Math.round(1500 * keep), height = Math.round(1725 * keep);
    const crop = sharp(await u.screenshot()).extract({ left: (1500 - width) >> 1, top: Math.round((1725 - height) * 0.25), width, height });
    await save(await crop.resize(1000, 1150).png().toBuffer(), `engage-${i}`);
  }
  }
  await b.close();
})();
