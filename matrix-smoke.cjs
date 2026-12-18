"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseArgs } = require("node:util");
const { pathToFileURL } = require("node:url");
const { chromium, launch } = require("./local-browser.cjs");

const settings = parseArgs({ options: { "stop-file": { type: "string" }, output: { type: "string" } } }).values;
const output = settings.output ?? path.join(__dirname, "evidence");
const url = pathToFileURL(path.join(__dirname, "matrix.html")).href;
const checks = [];
const external = [];
const errors = [];

function running() {
  if (settings["stop-file"] && fs.existsSync(settings["stop-file"])) throw new Error("Stopped by host resource guard.");
}

function check(name, actual, expected) {
  assert.deepEqual(actual, expected, name);
  checks.push(name);
}

async function matrix(browser, width, height) {
  running();
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, offline: true });
  const page = await context.newPage();
  page.on("request", (request) => {
    const address = new URL(request.url());
    if (address.protocol !== "file:") external.push(address.protocol);
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url, { waitUntil: "load" });
  return { context, page };
}

async function run() {
  running();
  fs.mkdirSync(output, { recursive: true });
  const browser = await launch(chromium);
  try {
    const desktop = await matrix(browser, 1440, 900);
    const page = desktop.page;
    check("desktop displays verified candidate", await page.locator("#verdict").textContent(), "Fixed candidate verified");
    check("evidence KPIs", await page.locator(".metric-value").allTextContents(), ["32 / 32", "14", "0"]);
    check("eight semantic matrix rows", await page.locator("tbody th[scope=row]").count(), 8);
    check("four matrix profiles", await page.locator("thead th[scope=col]").count(), 5);
    check("baseline failed cells", await page.locator("td .tag.fail").count(), 14);
    check("fixed passing cells", await page.locator("td .tag.pass").count(), 32);
    check("cell announces baseline and fixed states", await page.locator("td").filter({ hasText: "Fail" }).first().getAttribute("aria-label"),
      "Baseline fail, fixed pass");
    check("actual quote delta", await page.locator(".change .value").first().textContent(), "$61.00 → $68.50");
    check("actual mobile geometry delta", await page.locator(".change .value").nth(2).textContent(), "745 → 390 px");
    check("desktop viewport without horizontal page overflow", await page.evaluate(() => document.documentElement.scrollWidth), 1440);
    await page.screenshot({ path: path.join(output, "release-matrix.png"), scale: "device", animations: "disabled" });
    await desktop.context.close();

    const mobile = await matrix(browser, 390, 844);
    check("mobile viewport without horizontal page overflow", await mobile.page.evaluate(() => document.documentElement.scrollWidth), 390);
    const scroll = mobile.page.getByRole("region", { name: "Release checks by viewport and theme" });
    await scroll.focus();
    check("wide matrix remains focusable and horizontally scrollable on mobile",
      await scroll.evaluate((element) => document.activeElement === element && element.scrollWidth > element.clientWidth), true);
    await mobile.context.close();
    check("no external requests", external, []);
    check("no JavaScript errors", errors, []);
    running();
    const png = fs.readFileSync(path.join(output, "release-matrix.png"));
    const screen = [png.readUInt32BE(16), png.readUInt32BE(20)];
    check("high-resolution report", screen, [2880, 1800]);
    fs.writeFileSync(path.join(output, "matrix-smoke.json"), JSON.stringify({
      browser: "Chromium " + browser.version(), runtime: process.version, viewport_css: [1440, 900],
      screenshot_pixels: screen, checks,
    }, null, 2) + "\n");
    console.log(checks.length + " matrix checks passed");
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
