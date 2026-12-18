"use strict";

const q = (id) => document.getElementById(id);
const fields = ["name", "email", "depot"];
const email = /^[a-z0-9._+-]+@example\.test$/i;
const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dollars = (cents) => price.format(cents / 100);
let context;
let inProgress = false;

async function api(url, method = "GET", value, headers) {
  const response = await fetch(url, {
    method, headers: { "Content-Type": "application/json", ...headers },
    body: value === undefined ? undefined : JSON.stringify(value),
  });
  return { status: response.status, body: await response.json() };
}

function showError(message) {
  q("site-error").hidden = !message;
  q("site-error").textContent = message;
}

function fieldErrors(errors, focus) {
  const invalidFields = fields.filter((field) => errors[field]);
  q("form-message").textContent = invalidFields.length ? "Check the highlighted recipient details." : "";
  q("form-message").hidden = !invalidFields.length;
  for (const field of fields) {
    q(field + "-error").textContent = errors[field] || "";
    q(field + "-error").hidden = !errors[field];
    if (context.release !== "before" && errors[field]) {
      q(field).setAttribute("aria-invalid", "true");
      q(field).setAttribute("aria-describedby", field + "-error");
    } else {
      q(field).removeAttribute("aria-invalid");
      q(field).removeAttribute("aria-describedby");
    }
  }
  if (focus && invalidFields.length && context.release !== "before") q(invalidFields[0]).focus();
}

function localErrors(order) {
  const invalid = {};
  if (!order.name.trim()) invalid.name = "Enter a sample recipient.";
  if (!email.test(order.email)) invalid.email = "Enter an address ending in @example.test.";
  if (!context.depots.includes(order.depot)) invalid.depot = "Choose a depot.";
  return invalid;
}

function fulfillment() {
  return q("checkout").elements.method.value;
}

function orderDetails() {
  return { name: q("name").value, email: q("email").value, depot: q("depot").value, method: fulfillment() };
}

function updateQuote(initialMount = false) {
  const subtotal = context.quote.subtotal_cents;
  const fee = context.fees[fulfillment()];
  q("subtotal").textContent = dollars(subtotal);
  q("fee").textContent = dollars(fee);
  if (initialMount || context.release !== "before") q("total").textContent = dollars(subtotal + fee);
}

async function submitOrder(event) {
  event.preventDefault();
  if (inProgress || q("place").disabled) return;
  const order = orderDetails();
  const errors = localErrors(order);
  fieldErrors(errors, true);
  if (Object.keys(errors).length) return;

  inProgress = true;
  q("place").disabled = true;
  showError("");
  try {
    const result = await api("/api/orders", "POST", order, { "Idempotency-Key": crypto.randomUUID() });
    if (result.status === 201) {
      q("receipt").hidden = false;
      q("receipt").textContent = "Sample order " + result.body.id + " · " + dollars(result.body.total_cents);
    } else {
      q("place").disabled = false;
      if (result.status === 422) fieldErrors(result.body.errors, true);
      else showError(result.body.error);
    }
  } catch {
    q("place").disabled = false;
    showError("Sample checkout is unavailable.");
  } finally {
    inProgress = false;
  }
}

function make(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function buildCart() {
  q("cart").replaceChildren(...context.catalog.map((item) => {
    const row = make("li");
    const mark = make("span", undefined, "item-mark");
    mark.setAttribute("aria-hidden", "true");
    const itemText = make("span");
    itemText.append(make("strong", item.title), make("small", item.detail + " · " + item.units + " × " + dollars(item.unit_cents)));
    row.append(mark, itemText, make("span", dollars(item.unit_cents * item.units)));
    return row;
  }));
  for (const depot of context.depots) q("depot").append(make("option", depot));
}

async function dispatchQueue() {
  const result = await api("/api/dispatch");
  if (result.status !== 200) {
    showError(result.body.error);
    return;
  }
  if (result.body.length === 0) {
    q("queue").replaceChildren(make("p", "No orders are waiting."));
    return;
  }
  const list = make("ol");
  for (const order of result.body) {
    const row = make("li");
    const description = make("div");
    description.append(make("strong", order.id), make("p", order.depot + " · " + order.fulfillment + " · " + order.state));
    row.append(description);
    if (order.state === "placed") {
      const ready = make("button", "Mark " + order.id + " ready");
      ready.type = "button";
      ready.addEventListener("click", async () => {
        ready.disabled = true;
        const updated = await api("/api/dispatch/" + order.id + "/ready", "POST", {});
        if (updated.status === 200) {
          q("dispatch-status").textContent = order.id + " is ready.";
          await dispatchQueue();
        } else showError(updated.body.error);
      });
      row.append(ready);
    }
    list.append(row);
  }
  q("queue").replaceChildren(list);
}

async function selectRole(actor) {
  if (inProgress) return;
  const result = await api("/api/session", "POST", { actor });
  if (result.status !== 200) {
    showError(result.body.error);
    return;
  }
  const staff = result.body.role === "staff";
  q("shopper").hidden = staff;
  q("dispatch").hidden = !staff;
  q("dispatch-status").textContent = "";
  q("checkout").reset();
  q("place").disabled = false;
  q("receipt").hidden = true;
  fieldErrors({}, false);
  showError("");
  updateQuote(true);
  if (staff) await dispatchQueue();
}

async function start() {
  context = (await api("/api/context")).body;
  document.documentElement.dataset.release = context.release;
  buildCart();
  await selectRole(q("actor").value);
  q("actor").addEventListener("change", () => selectRole(q("actor").value).catch(() => showError("Role preview unavailable.")));
  q("theme").addEventListener("change", () => { document.documentElement.dataset.theme = q("theme").value; });
  q("checkout").addEventListener("submit", submitOrder);
  for (const control of q("checkout").elements.method) control.addEventListener("change", () => updateQuote());
  for (const field of fields) q(field).addEventListener("input", () => {
    if (!q("form-message").hidden) fieldErrors(localErrors(orderDetails()), false);
  });
}

start().catch(() => showError("Start the local checkout server to use the fictional fixture."));
