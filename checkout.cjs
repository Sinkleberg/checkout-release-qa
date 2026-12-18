"use strict";

const { randomUUID } = require("node:crypto");

const CATALOG = Object.freeze([
  Object.freeze({ sku: "00047", title: "Stacking bins", detail: "Silt · Pack of two", units: 2, unit_cents: 1600 }),
  Object.freeze({ sku: "00308", title: "Modular dividers", detail: "Sage · Six pieces", units: 1, unit_cents: 2900 }),
]);
const ACTORS = Object.freeze({ harbor: "shopper", ridge: "shopper", dispatch: "staff" });
const FEES = Object.freeze({ pickup: 0, delivery: 750 });
const DEPOTS = Object.freeze(["Harbor depot", "Ridge depot"]);
const SURCHARGE_KEYS = Object.freeze(["pickup", "delivery"]);

function owns(record, key) {
  return Object.hasOwn(record, key);
}

function quote(method) {
  const subtotal = CATALOG.reduce((sum, row) => sum + row.unit_cents * row.units, 0);
  if (!owns(FEES, method)) return null;
  return { subtotal_cents: subtotal, fee_cents: FEES[method], total_cents: subtotal + FEES[method] };
}

function reply(status, body) {
  return { status, body };
}

function requiredFields(body) {
  const errors = {};
  if (typeof body.name !== "string" || !body.name.trim() || body.name.length > 100) errors.name = "Enter a sample recipient.";
  if (typeof body.email !== "string" || !/^[a-z0-9._+-]+@example\.test$/i.test(body.email)) {
    errors.email = "Enter an address ending in @example.test.";
  }
  if (!DEPOTS.includes(body.depot)) errors.depot = "Choose a depot.";
  if (!SURCHARGE_KEYS.includes(body.method)) errors.method = "Choose a fulfillment method.";
  return errors;
}

function makeStore() {
  const sessions = new Map();
  const inventory = Object.fromEntries(CATALOG.map((item) => [item.sku, 20]));
  const orders = [];
  const events = [];
  const replayed = new Map();

  function profile(actor) {
    return owns(ACTORS, actor) ? { actor, role: ACTORS[actor] } : null;
  }

  function session(actor) {
    const identity = profile(actor);
    if (!identity) return null;
    const token = randomUUID();
    sessions.set(token, identity);
    return { token, identity };
  }

  function place(identity, body, key) {
    if (identity?.role !== "shopper") return reply(403, { error: "Shopper role required." });
    if (!body || Array.isArray(body) || typeof body !== "object") return reply(400, { error: "Supply an order object." });
    if (!/^[a-z0-9-]{16,80}$/i.test(key || "")) return reply(400, { error: "Missing or invalid request key." });
    const request = [body.name, body.email, body.depot, body.method];
    const fingerprint = JSON.stringify(request);
    const replayKey = identity.actor + "/" + key;
    const prior = replayed.get(replayKey);
    if (prior) {
      if (prior.fingerprint !== fingerprint) return reply(409, { error: "This request key was used for different order details." });
      return reply(200, prior.order);
    }
    const errors = requiredFields(body);
    if (Object.keys(errors).length) return reply(422, { errors });
    if (CATALOG.some((item) => inventory[item.sku] < item.units)) return reply(409, { error: "The fixture cart is out of stock." });

    const id = "WS-" + String(orders.length + 401).padStart(5, "0");
    const order = {
      id, actor: identity.actor, fulfillment: body.method, depot: body.depot,
      ...quote(body.method), skus: CATALOG.map(({ sku, units }) => ({ sku, units })), state: "placed",
    };
    for (const row of CATALOG) inventory[row.sku] -= row.units;
    orders.push(order);
    events.push({ type: "placed", id, actor: identity.actor });
    replayed.set(replayKey, { fingerprint, order: structuredClone(order) });
    return reply(201, order);
  }

  function orderFor(identity, id) {
    const order = orders.find((record) => record.id === id);
    if (!order || (identity?.role !== "staff" && order.actor !== identity?.actor)) return reply(404, { error: "Order not found." });
    return reply(200, order);
  }

  function markReady(identity, id) {
    if (identity?.role !== "staff") return reply(403, { error: "Dispatch role required." });
    const order = orders.find((record) => record.id === id);
    if (!order) return reply(404, { error: "Order not found." });
    if (order.state !== "ready") {
      order.state = "ready";
      events.push({ type: "ready", id, actor: identity.actor });
    }
    return reply(200, order);
  }

  return {
    session,
    identity: (token) => sessions.get(token),
    place, orderFor, markReady,
    queue: (identity) => identity?.role === "staff" ? reply(200, orders) : reply(403, { error: "Dispatch role required." }),
    inspect: () => structuredClone({ inventory, orders, events }),
  };
}

module.exports = { CATALOG, DEPOTS, FEES, makeStore, quote };
