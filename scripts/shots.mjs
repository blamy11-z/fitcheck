// Screenshots of every page at desktop and phone size, for checking the design.
import { chromium } from "@playwright/test";
const base = process.argv[2] ?? "http://localhost:5180/";
const out = process.argv[3] ?? "../tmp/shots";
const pages = ["#/", "#/room", "#/model", "#/looks"];
const browser = await chromium.launch({ channel: "chrome" });
for (const [name, vp] of [["desk", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  page.on("console", (m) => m.type() === "error" && console.log("console", m.text()));
  for (const p of pages) {
    await page.goto(base + p);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/${name}-${p.replace(/[#/]/g, "") || "home"}.png`, fullPage: name === "phone" ? false : true });
  }
  await ctx.close();
}
await browser.close();
