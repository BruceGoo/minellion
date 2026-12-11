// Real-use test for Minellion Answer Today on the deployed site.
// SHIPSITE_URL and SHIPSITE_BROWSER ("chromium" | "webkit") are set by verify_live.
import { chromium, webkit } from "playwright";

const url = (process.env.SHIPSITE_URL ?? "").replace(/\/$/, "");
const browserName = process.env.SHIPSITE_BROWSER ?? "chromium";
const base = url || "http://127.0.0.1:4173";
if (!url) console.log("no SHIPSITE_URL: checking " + base);

const controls = [];
const failedRequests = [];
const consoleErrors = [];
const overflow = [];
let allOk = true;
const record = (name, ok, detail) => {
  controls.push({ name, ok, detail });
  if (!ok) allOk = false;
};

async function watch(page) {
  page.on("console", (m) => {
    const text = m.text();
    if (m.type() !== "error") return;
    if (text.includes("[Report Only]") || text.includes("report-only mode")) return;
    consoleErrors.push(text.slice(0, 200));
  });
  page.on("requestfailed", (r) => { if (r.failure()?.errorText !== "net::ERR_ABORTED") failedRequests.push(r.failure()?.errorText + " " + r.url().slice(0, 120)); });
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(base)) failedRequests.push(r.status() + " " + r.url().slice(0, 120));
  });
}

const width = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function contactFlow(context, label) {
  const page = await context.newPage();
  await watch(page);
  await page.goto(base + "/contact/", { waitUntil: "networkidle" });
  const form = page.locator('form[data-shipsite-contact]');
  const ok = await form.isVisible();
  record("contact form visible " + label, ok, ok ? "form on /contact/" : "no form");
  if (!ok) { await page.close(); return; }
  await form.locator('[name="message"]').fill("A row for today shows the wrong answer for prompt 3.");
  await form.locator('[name="email"]').fill("qa@example.com");
  await form.locator('button[type="submit"], button:not([type])').first().click();
  const status = page.locator('[data-shipsite-status]');
  await status.filter({ hasText: /\S/ }).waitFor({ timeout: 15000 }).catch(() => null);
  const text = (await status.innerText()).trim();
  record("contact submit " + label, text.length > 0, text.slice(0, 100));
  overflow.push({ page: "contact " + label, extra: await width(page) });
  await page.close();
}

async function digFlow(context, label, runReveal = true) {
  const page = await context.newPage();
  await watch(page);
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const tool = page.locator('[data-tool="todays-dig"]');
  await tool.waitFor({ timeout: 20000 });
  // The tool must show a state, never stay empty.
  await page.waitForFunction(
    () => {
      const el = document.querySelector('[data-tool="todays-dig"]');
      return el && el.getAttribute("data-state") && el.getAttribute("data-state") !== "loading";
    },
    null,
    { timeout: 20000 },
  );
  const state = await tool.getAttribute("data-state");
  record("tool loads " + label, !!state, "data-state=" + state);

  const rows = tool.locator("[data-prompt]");
  const count = await rows.count();
  record("seven prompt rows " + label, count === 7, count + " rows");

  if (count > 0 && runReveal) {
    const first = rows.first();
    // Pressed state toggles: closed -> open -> closed.
    const before = await first.getAttribute("aria-expanded");
    await first.click();
    await page.waitForTimeout(200);
    const afterOpen = await first.getAttribute("aria-expanded");
    record("reveal toggles open " + label, before === "false" && afterOpen === "true", before + " -> " + afterOpen);
    const panel = page.locator("[data-prompt-panel]").first();
    const panelText = (await panel.innerText()).trim();
    record("revealed panel has content " + label, panelText.length > 0, panelText.slice(0, 80).replace(/\n/g, " "));
    await first.click();
    await page.waitForTimeout(200);
    const afterClose = await first.getAttribute("aria-expanded");
    record("reveal toggles closed " + label, afterClose === "false", "aria-expanded=" + afterClose);

    // Only one open at a time.
    await rows.nth(0).click();
    await rows.nth(1).click();
    await page.waitForTimeout(200);
    const open0 = await rows.nth(0).getAttribute("aria-expanded");
    const open1 = await rows.nth(1).getAttribute("aria-expanded");
    record("one open at a time " + label, open0 === "false" && open1 === "true", "row0=" + open0 + " row1=" + open1);
    // Keyboard: Enter on a focused row opens it.
    await rows.nth(2).focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(200);
    record("keyboard reveal " + label, (await rows.nth(2).getAttribute("aria-expanded")) === "true", "Enter on row 3");
  }

  // Archive day buttons, if the record lists earlier days.
  const days = tool.locator("[data-archive-day]");
  const dayCount = await days.count();
  if (dayCount > 0) {
    const last = days.nth(dayCount - 1);
    const picked = await last.getAttribute("data-archive-day");
    await last.click();
    await page.waitForTimeout(400);
    const pressed = await last.getAttribute("aria-pressed");
    record("archive day " + label, pressed === "true", picked + " aria-pressed=" + pressed);
  }

  // Countdown present, and it ticks.
  const countEl = tool.locator(".dig-count");
  const hasCount = await countEl.count();
  if (hasCount) {
    const a = await countEl.innerText();
    await page.waitForTimeout(2200);
    const b = await countEl.innerText();
    record("countdown ticks " + label, a !== b, a.replace(/\s+/g, " ") + " -> " + b.replace(/\s+/g, " "));
  } else record("countdown " + label, true, "no countdown shown (day already shown)");

  // Report link goes to the contact page.
  const report = tool.locator("a.dig-report");
  if (await report.count()) {
    const href = await report.first().getAttribute("href");
    record("report link " + label, (href ?? "").includes("/contact"), href ?? "");
  }

  // Everything of the loop inside the first screen at 1440x900.
  if (label === "desktop") {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(300);
    const box = await tool.boundingBox();
    record("tool inside first screen " + label, !!box && box.y + box.height <= 900, box ? `bottom ${Math.round(box.y + box.height)}px` : "no box");
  }

  overflow.push({ page: "home " + label, extra: await width(page) });
  await page.close();
}

async function visit(context, path, label) {
  const page = await context.newPage();
  await watch(page);
  const res = await page.goto(base + path, { waitUntil: "networkidle" });
  const ok = !!res && res.status() === 200 && (await page.locator("h1").count()) > 0;
  record("page " + path + " " + label, ok, "status " + (res ? res.status() : "none"));
  if (!ok) consoleErrors.push("page " + path + " failed");
  overflow.push({ page: path + " " + label, extra: await width(page) });
  await page.close();
}

const engine = browserName === "webkit" ? webkit : chromium;
const browser = await engine.launch();
try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await digFlow(desktop, "desktop");
  await contactFlow(desktop, "desktop");
  for (const p of ["/contact/", "/pricing/", "/privacy/", "/terms/", "/cookies/", "/refund/"]) await visit(desktop, p, "desktop");
  await desktop.close();

  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    ...(browserName === "chromium" ? {} : {}),
  });
  await phone.addInitScript(() => { delete Navigator.prototype.gpu; });
  await digFlow(phone, "phone", browserName === "chromium");
  await contactFlow(phone, "phone");
  await phone.close();

  // Phone menu: opens and closes, and its links navigate.
  const menuCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mp = await menuCtx.newPage();
  await watch(mp);
  await mp.goto(base + "/", { waitUntil: "networkidle" });
  const toggle = mp.locator('button[aria-controls][aria-expanded]');
  const menuBtn = (await toggle.count()) ? toggle.first() : mp.locator("header button").first();
  if (await menuBtn.count()) {
    await menuBtn.click();
    await page_wait(300);
    const expanded = await menuBtn.getAttribute("aria-expanded");
    record("phone menu opens", expanded === "true", "aria-expanded=" + expanded);
    await menuBtn.click();
    await page_wait(300);
    record("phone menu closes", (await menuBtn.getAttribute("aria-expanded")) === "false", "aria-expanded=" + (await menuBtn.getAttribute("aria-expanded")));
  }
  await menuCtx.close();
} finally {
  await browser.close();
}

function page_wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

for (const o of overflow) if (o.extra > 0) { overflow.find((x) => x === o).ok = false; allOk = false; }
const cleanOverflow = overflow.filter((o) => o.extra > 0).map((o) => o.page + " +" + o.extra + "px");
if (failedRequests.length) allOk = false;
if (consoleErrors.length) allOk = false;
const report = { controls, overflow: cleanOverflow, consoleErrors, failedRequests };
console.log("VERIFY_LIVE " + JSON.stringify(report));
process.exit(allOk ? 0 : 1);
