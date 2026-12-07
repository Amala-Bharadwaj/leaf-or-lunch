import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:4173/leaf-or-lunch/";
const out = process.argv[3];
const browser = await chromium.launch();
const shots = [
  ["tool-desktop", "", { width: 1440, height: 1000 }],
  ["tool-phone", "", { width: 390, height: 844, isMobile: true, deviceScaleFactor: 2 }],
  ["deck-desktop", "deck.html", { width: 1440, height: 900 }],
  ["deck-phone", "deck.html", { width: 390, height: 844, isMobile: true, deviceScaleFactor: 2 }],
];
for (const [name, path, viewport] of shots) {
  const { isMobile, deviceScaleFactor, ...size } = viewport;
  const page = await browser.newPage({ viewport: size, isMobile, deviceScaleFactor });
  page.on("pageerror", (e) => console.log(name, "error", e.message));
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: name.startsWith("tool") });
  if (name === "deck-desktop") {
    for (let i = 2; i <= 9; i++) {
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(2600);
      await page.screenshot({ path: `${out}/deck-slide-${i}.png` });
    }
  }
  if (name === "tool-desktop") {
    await page.selectOption("select", "MN03");
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/tool-declined.png` });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    console.log("desktop scrollWidth", sw);
  }
  if (name === "tool-phone") console.log("phone scrollWidth", await page.evaluate(() => document.documentElement.scrollWidth));
  await page.close();
}
await browser.close();
