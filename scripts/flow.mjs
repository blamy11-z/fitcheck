// Runs the main flow in Chrome against the real models: wear a style, size up, try on, turn around, save.
import { chromium } from "@playwright/test";
const base = process.argv[2] ?? "http://localhost:5180/";
const out = process.argv[3] ?? "../tmp/shots";
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("pageerror", e.message));
page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log("console", m.type(), m.text().slice(0, 200)));
const t0 = Date.now();
const log = (s) => console.log(((Date.now() - t0) / 1000).toFixed(1), s);

await page.goto(base);
await page.click("text=Wear this look");
await page.waitForURL(/#\/room/);
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/flow-1-look.png` });
log("ready-made look shown: " + (await page.locator(".caption").innerText()));

// size the sweater up two sizes
await page.locator('[aria-label="Size of Cream cable-knit sweater"] button', { hasText: /^XL$/ }).click();
log("fit now: " + (await page.locator(".outfit li").nth(1).locator(".label").innerText()));
await page.click("button:has-text('Try it on')");
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/flow-2-curtain.png` });
await page.waitForFunction(() => !document.querySelector(".curtain.closed"), null, { timeout: 240000 });
const err = await page.locator(".problem").count();
log(err ? "ERROR: " + (await page.locator(".problem p").innerText()) : "front done: " + (await page.locator(".caption").innerText()));
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/flow-3-front.png` });
await page.locator(".mirror").screenshot({ path: `${out}/flow-front-mirror.png` });

await page.click(".controls button:has-text('Back')");
await page.waitForTimeout(1000);
await page.waitForFunction(() => !document.querySelector(".curtain.closed"), null, { timeout: 240000 });
log("back done: " + (await page.locator(".caption").innerText()));
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/flow-4-back.png` });
await page.locator(".mirror").screenshot({ path: `${out}/flow-back-mirror.png` });

await page.click("button:has-text('Save look')");
await page.click('nav a[href="#/looks"]');
await page.waitForTimeout(800);
await page.locator(".vote button", { hasText: "Skip" }).first().click();
await page.screenshot({ path: `${out}/flow-5-looks.png`, fullPage: true });
log("looks page: " + (await page.locator(".impact dl").innerText()).replace(/\n/g, " | "));
await browser.close();
