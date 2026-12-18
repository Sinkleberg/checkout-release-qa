"use strict";

const evidence = window.CHECKOUT_QA;
const q = (id) => document.getElementById(id);

function el(tag, content, css) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (css) node.className = css;
  return node;
}

function metric(title, value, note, primary) {
  const box = el("div", undefined, primary ? "metric primary" : "metric");
  box.append(el("div", title, "metric-label"), el("strong", value, "metric-value"), el("p", note));
  return box;
}

function change(title, value, note) {
  const box = el("article", undefined, "change");
  box.append(el("h3", title), el("p", value, "value"), el("p", note));
  return box;
}

function th(label, scope) {
  const cell = el("th", label);
  cell.scope = scope;
  return cell;
}

function renderRun(report) {
  const all = report.counts.fixed.passed + report.counts.fixed.failed;
  const baseline = report.counts.before.failed;
  q("verdict").textContent = report.counts.fixed.failed === 0 ? "Fixed candidate verified" : "Candidate requires review";
  q("metrics").replaceChildren(
    metric("Fixed candidate", report.counts.fixed.passed + " / " + all, "Passing checks across four setups", true),
    metric("Baseline failures", String(baseline), "Seeded defects reproduced in Chromium"),
    metric("Unexpected fixed failures", String(report.counts.fixed.failed), "Order, stock and dispatch effects checked"),
  );

  const groups = new Map(report.rows.map((row) => [row.release + "/" + row.profile, row.checks]));
  const titles = el("tr");
  titles.append(th("Check", "col"));
  for (const profile of report.profiles) {
    const [viewport, theme] = profile.name.split(" · ");
    const title = th(viewport, "col");
    title.append(el("small", theme + " · " + profile.width + "×" + profile.height));
    titles.append(title);
  }
  q("matrix-header").replaceChildren(titles);
  for (const check of report.checks) {
    const row = el("tr");
    row.append(th(check.name, "row"));
    for (const profile of report.profiles) {
      const before = groups.get("before/" + profile.id)[check.id].pass;
      const after = groups.get("fixed/" + profile.id)[check.id].pass;
      const cell = el("td");
      cell.setAttribute("aria-label", "Baseline " + (before ? "pass" : "fail") + ", fixed " + (after ? "pass" : "fail"));
      const parts = el("span", undefined, "queue");
      const arrow = el("span", "→", "arrow");
      arrow.setAttribute("aria-hidden", "true");
      parts.append(el("span", before ? "Pass" : "Fail", before ? "tag stable" : "tag fail"), arrow,
        el("span", after ? "Pass" : "Fail", after ? "tag pass" : "tag fail"));
      cell.append(parts);
      row.append(cell);
    }
    q("matrix-rows").append(row);
  }

  const before = groups.get("before/mobile-light");
  const after = groups.get("fixed/mobile-light");
  q("changes").replaceChildren(
    change("Delivery quote", before.quote.observed.shown + " → " + after.quote.observed.shown, "Changing fulfillment now updates the total shown before submission."),
    change("Keyboard recovery", "Submit button → Sample email", "An invalid submit puts focus on the first invalid field and connects its error text."),
    change("Mobile layout", before.layout.observed.scroll_width + " → " + after.layout.observed.scroll_width + " px",
      "The action fits the configured " + after.layout.observed.configured_viewport + " px viewport."),
    change("Independent side effects", after.writes.observed.final_orders + " order · " + after.writes.observed.units_reserved + " units reserved",
      after.roles.observed.denied_writes + " writes from role denials. Only dispatch could mark the order ready."),
  );
  q("runtime").textContent = report.runtime.browser + " · Loopback fixture · " +
    (report.duration_ms / 1000).toFixed(2) + " s across both versions";
}

if (evidence?.schema_version === 1) renderRun(evidence);
else {
  q("error").hidden = false;
  q("error").textContent = "Saved matrix evidence is unavailable.";
  q("verdict").textContent = "Evidence unavailable";
}
