"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { performance } = require("node:perf_hooks");
const { parseArgs } = require("node:util");
const { chromium, launch } = require("./local-browser.cjs");
const { start } = require("./server.cjs");

const settings = parseArgs({ options: {
  "trace-dir": { type: "string" }, "stop-file": { type: "string" }, output: { type: "string" },
} }).values;
const output = settings.output ?? path.join(__dirname, "evidence");
const profiles = [
  { id: "desktop-light", name: "Desktop · light", width: 1440, height: 900, theme: "light" },
  { id: "desktop-dark", name: "Desktop · dark", width: 1440, height: 900, theme: "dark" },
  { id: "mobile-light", name: "Mobile · light", width: 390, height: 844, theme: "light" },
  { id: "mobile-dark", name: "Mobile · dark", width: 390, height: 844, theme: "dark" },
];
const checks = [
  { id: "keyboard", name: "Keyboard navigation" },
  { id: "focus", name: "First invalid field focus" },
  { id: "guidance", name: "Programmatic error guidance" },
  { id: "quote", name: "Delivery total updates" },
  { id: "layout", name: "Action fits viewport" },
  { id: "contrast", name: "Text contrast samples" },
  { id: "writes", name: "Order and stock effects" },
  { id: "roles", name: "Role and ownership checks" },
];
const DETAILS = { name: "Avery Sample", email: "avery@example.test", depot: "Harbor depot", method: "delivery" };
const ID = "WS-00401";
const placedEvents = [{ type: "placed", id: ID, actor: "harbor" }];

function ensureRunning() {
  if (settings["stop-file"] && fs.existsSync(settings["stop-file"])) throw new Error("Stopped by the host resource guard.");
}

async function derivedContrast(page) {
  return page.evaluate(() => {
    const srgb = (channel) => {
      const x = Number(channel) / 255;
      return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
    };
    const luminance = (rgb) => {
      const [red, green, blue] = rgb.match(/\d+(?:\.\d+)?/g).map(srgb);
      return .2126 * red + .7152 * green + .0722 * blue;
    };
    const ratio = (a, b) => {
      const points = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return Math.round(((points[0] + .05) / (points[1] + .05)) * 100) / 100;
    };
    const label = getComputedStyle(document.querySelector('label[for="email"]')).color;
    const card = getComputedStyle(document.querySelector(".contact")).backgroundColor;
    const button = getComputedStyle(document.querySelector("#place"));
    return {
      theme: document.documentElement.dataset.theme,
      scheme: getComputedStyle(document.documentElement).colorScheme,
      label_on_card: ratio(label, card), action_label: ratio(button.color, button.backgroundColor),
    };
  });
}

async function uiRequest(page, endpoint, method = "GET", requestBody, key) {
  return page.evaluate(async ({ endpoint, method, requestBody, key }) => {
    const response = await fetch(endpoint, {
      method, headers: key ? { "Content-Type": "application/json", "Idempotency-Key": key } : { "Content-Type": "application/json" },
      body: requestBody === undefined ? undefined : JSON.stringify(requestBody),
    });
    return { status: response.status, data: await response.json() };
  }, { endpoint, method, requestBody, key });
}

async function roleFlow(page, site) {
  const placed = site.inspect();
  const stock = placed.inventory;
  const owner = await uiRequest(page, "/api/orders/" + ID);
  const shopperQueue = await uiRequest(page, "/api/dispatch");
  const shopperAction = await uiRequest(page, "/api/dispatch/" + ID + "/ready", "POST", {});
  const beforeSwitch = site.inspect();
  await page.selectOption("#actor", "ridge");
  await page.locator("#receipt").waitFor({ state: "hidden" });
  const crossShopper = await uiRequest(page, "/api/orders/" + ID);
  await page.selectOption("#actor", "dispatch");
  await page.getByRole("heading", { name: "Dispatch queue" }).waitFor();
  const staffOrder = await uiRequest(page, "/api/orders/" + ID);
  const staffPurchase = await uiRequest(page, "/api/orders", "POST", DETAILS, "fixture-staff-denial");
  const beforeAllowed = site.inspect();
  assert.deepEqual(beforeSwitch, placed, "shopper dispatch rejection leaves independent state intact");
  assert.deepEqual(beforeAllowed, placed, "role denials leave stock, orders and event log unchanged");
  await page.getByRole("button", { name: "Mark " + ID + " ready" }).click();
  await page.getByRole("button", { name: "Mark " + ID + " ready" }).waitFor({ state: "hidden" });
  const accepted = site.inspect();
  assert.deepEqual(accepted.inventory, stock);
  assert.deepEqual(accepted.events, [...placedEvents, { type: "ready", id: ID, actor: "dispatch" }]);
  assert.equal(accepted.orders.length, 1);
  assert.equal(accepted.orders[0].state, "ready");
  return {
    owner_read: owner.status, cross_shopper_read: crossShopper.status, shopper_queue: shopperQueue.status,
    shopper_dispatch: shopperAction.status, staff_read: staffOrder.status, staff_checkout: staffPurchase.status,
    denied_writes: 0, permitted_dispatch_events: 1,
  };
}

async function journey(browser, release, profile) {
  ensureRunning();
  const site = await start({ release });
  let context;
  let tracing = false;
  const contextName = release + "-" + profile.id;
  const result = { profile: profile.id, release, checks: {} };
  const note = (id, pass, observed) => { result.checks[id] = { pass: Boolean(pass), observed }; };
  try {
    const mobile = profile.width < 700;
    context = await browser.newContext({
      viewport: { width: profile.width, height: profile.height }, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile,
    });
    const external = [];
    await context.route("**/*", async (route) => {
      if (new URL(route.request().url()).origin !== site.origin) {
        external.push(new URL(route.request().url()).protocol);
        await route.abort();
      } else await route.continue();
    });
    if (settings["trace-dir"]) {
      await context.tracing.start({ screenshots: true, snapshots: true, sources: false });
      tracing = true;
    }
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.setDefaultTimeout(4500);
    await page.goto(site.origin, { waitUntil: "load" });
    await page.getByRole("heading", { name: "Checkout", exact: true }).waitFor();
    await page.selectOption("#theme", profile.theme);

    const geometry = await page.evaluate(() => {
      const box = document.querySelector("#place").getBoundingClientRect();
      return { viewport: innerWidth, scroll_width: document.documentElement.scrollWidth,
        action_left: Math.round(box.left), action_right: Math.round(box.right) };
    });
    note("layout", geometry.scroll_width === profile.width && geometry.action_left >= 0 && geometry.action_right <= profile.width, { configured_viewport: profile.width, ...geometry });
    const contrast = await derivedContrast(page);
    note("contrast", contrast.theme === profile.theme && contrast.scheme === profile.theme &&
      contrast.label_on_card >= 4.5 && contrast.action_label >= 4.5, contrast);

    await page.getByLabel("Recipient", { exact: true }).fill(DETAILS.name);
    await page.selectOption("#depot", DETAILS.depot);
    await page.getByRole("radio", { name: /Local delivery/ }).focus();
    await page.keyboard.press("Space");
    const quote = { shown: await page.locator("#total").textContent(), fee: await page.locator("#fee").textContent(), expected: "$68.50" };
    note("quote", quote.shown === quote.expected && quote.fee === "$7.50", quote);

    const tabs = [];
    await page.locator("#name").focus();
    for (const _ of [0, 1, 2, 3]) {
      await page.keyboard.press("Tab");
      tabs.push(await page.evaluate(() => document.activeElement.id || document.activeElement.value));
    }
    assert.equal(tabs.at(-1), "place", "keyboard reached submit for the validation proof");
    const initial = site.inspect();
    await page.keyboard.press("Enter");
    await page.locator("#email-error").waitFor();
    const focus = await page.evaluate(() => document.activeElement.id);
    note("focus", focus === "email", { focus_after_invalid_submit: focus });
    const errorLink = await page.locator("#email").getAttribute("aria-describedby");
    const invalid = await page.locator("#email").getAttribute("aria-invalid");
    assert.deepEqual(site.inspect(), initial, "invalid UI submit reserved no stock and recorded no order");

    // Baseline needs a manual focus recovery to collect later independent checks.
    if (focus !== "email") await page.locator("#email").focus();
    await page.keyboard.type(DETAILS.email);
    await page.locator("#email-error").waitFor({ state: "hidden" });
    const recovered = (await page.locator("#email").getAttribute("aria-invalid")) === null &&
      (await page.locator("#email").getAttribute("aria-describedby")) === null;
    note("guidance", invalid === "true" && errorLink === "email-error" && recovered,
      { invalid, description_id: errorLink, cleared_after_correction: recovered });

    const recoveryTabs = [];
    for (const _ of [0, 1, 2]) {
      await page.keyboard.press("Tab");
      recoveryTabs.push(await page.evaluate(() => document.activeElement.id || document.activeElement.value));
    }
    note("keyboard", JSON.stringify(tabs) === JSON.stringify(["email", "depot", "delivery", "place"]) &&
      JSON.stringify(recoveryTabs) === JSON.stringify(["depot", "delivery", "place"]),
    { from_recipient: tabs, after_correction: recoveryTabs });
    assert.equal(recoveryTabs.at(-1), "place", "keyboard reached submit again after correcting the email");
    const submission = page.waitForRequest((request) => request.method() === "POST" && request.url().endsWith("/api/orders"));
    await page.keyboard.press("Enter");
    const orderRequest = await submission;
    const response = await orderRequest.response();
    assert.equal(response.status(), 201);
    await page.locator("#receipt").waitFor();
    const ordered = site.inspect();
    assert.equal(await page.locator("#receipt").textContent(), "Sample order WS-00401 · $68.50");
    assert.deepEqual(ordered.inventory, { "00047": 18, "00308": 19 });
    assert.deepEqual(ordered.events, placedEvents);
    const record = ordered.orders[0];
    assert.deepEqual(record.skus, [{ sku: "00047", units: 2 }, { sku: "00308", units: 1 }]);
    assert.deepEqual([record.id, record.actor, record.total_cents, ordered.orders.length], [ID, "harbor", 6850, 1]);
    const replay = await uiRequest(page, "/api/orders", "POST", DETAILS, orderRequest.headers()["idempotency-key"]);
    assert.equal(replay.status, 200);
    assert.equal(replay.data.id, ID);
    assert.deepEqual(site.inspect(), ordered, "duplicate request does not create an order or reserve again");
    note("writes", true, { initial_orders: 0, final_orders: 1, final_total_cents: 6850, units_reserved: 3, replay_status: replay.status });

    const roles = await roleFlow(page, site);
    note("roles", roles.owner_read === 200 && roles.cross_shopper_read === 404 && roles.shopper_queue === 403 &&
      roles.shopper_dispatch === 403 && roles.staff_read === 200 && roles.staff_checkout === 403, roles);

    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    result.external_requests = external.length;
    result.page_errors = errors.length;
    return result;
  } finally {
    try {
      if (tracing) await context.tracing.stop({ path: path.join(settings["trace-dir"], contextName + ".zip") });
    } finally {
      try { if (context) await context.close(); }
      finally { await site.close(); }
    }
  }
}

async function run() {
  ensureRunning();
  if (settings["trace-dir"]) fs.mkdirSync(settings["trace-dir"], { recursive: true });
  const started = performance.now();
  const browser = await launch(chromium);
  const rows = [];
  let version;
  try {
    version = browser.version();
    for (const release of ["before", "fixed"]) {
      for (const profile of profiles) {
        const row = await journey(browser, release, profile);
        const observedFailures = Object.entries(row.checks).filter(([, result]) => !result.pass).map(([id]) => id).sort();
        const expected = release === "before" ? ["focus", "guidance", "quote", ...(profile.width < 700 ? ["layout"] : [])].sort() : [];
        assert.deepEqual(observedFailures, expected, release + " " + profile.id + " failure shape");
        assert.deepEqual(Object.keys(row.checks).sort(), checks.map((check) => check.id).sort());
        rows.push(row);
      }
    }
  } finally {
    await browser.close();
  }
  ensureRunning();
  const counts = Object.fromEntries(["before", "fixed"].map((release) => {
    const outcomes = rows.filter((row) => row.release === release).flatMap((row) => Object.values(row.checks));
    return [release, { passed: outcomes.filter((check) => check.pass).length, failed: outcomes.filter((check) => !check.pass).length }];
  }));
  const report = {
    schema_version: 1, runtime: { browser: "Chromium " + version, node: process.version, gpu_disabled: true },
    profiles, checks, rows, counts, duration_ms: Math.round(performance.now() - started),
  };
  const content = JSON.stringify(report, null, 2);
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, "result.json"), content + "\n");
  fs.writeFileSync(path.join(output, "result.js"), "window.CHECKOUT_QA = " + content + ";\n");
  console.log("Before", counts.before, "fixed", counts.fixed, report.duration_ms + " ms");
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
