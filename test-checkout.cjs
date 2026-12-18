"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { makeStore, quote } = require("./checkout.cjs");

const details = { name: "Sample Person", email: "sample@example.test", depot: "Harbor depot", method: "delivery" };
const key = "example-request-001";

function setup() {
  const store = makeStore();
  const { identity: harbor } = store.session("harbor");
  const { identity: ridge } = store.session("ridge");
  const { identity: staff } = store.session("dispatch");
  return { store, harbor, ridge, staff };
}

test("pickup and delivery independently reconcile to exact cents", () => {
  assert.deepEqual(quote("pickup"), { subtotal_cents: 6100, fee_cents: 0, total_cents: 6100 });
  assert.deepEqual(quote("delivery"), { subtotal_cents: 6100, fee_cents: 750, total_cents: 6850 });
  assert.equal(quote("invalid"), null);
});

test("invalid contact and missing or conflicting request key cannot reserve stock", () => {
  const { store, harbor } = setup();
  const seed = store.inspect();
  assert.equal(store.place(harbor, { ...details, email: "wrong" }, key).status, 422);
  assert.equal(store.place(harbor, details, "").status, 400);
  assert.deepEqual(store.inspect(), seed);
  assert.equal(store.place(harbor, details, key).status, 201);
  const after = store.inspect();
  assert.equal(store.place(harbor, { ...details, method: "pickup" }, key).status, 409);
  assert.deepEqual(store.inspect(), after);
});

test("one order and reservation per shopper request key", () => {
  const { store, harbor } = setup();
  const accepted = store.place(harbor, details, key);
  const duplicate = store.place(harbor, details, key);
  assert.equal(accepted.status, 201);
  assert.equal(duplicate.status, 200);
  assert.deepEqual(duplicate.body, accepted.body);
  const state = store.inspect();
  assert.deepEqual(state.inventory, { "00047": 18, "00308": 19 });
  assert.deepEqual(state.events, [{ type: "placed", id: "WS-00401", actor: "harbor" }]);
  assert.equal(state.orders.length, 1);
});

test("shopper ownership and dispatch permission are independent of visual navigation", () => {
  const { store, harbor, ridge, staff } = setup();
  const id = store.place(harbor, details, key).body.id;
  const placed = store.inspect();
  assert.equal(store.orderFor(harbor, id).status, 200);
  assert.equal(store.orderFor(ridge, id).status, 404);
  assert.equal(store.queue(harbor).status, 403);
  assert.equal(store.markReady(harbor, id).status, 403);
  assert.equal(store.place(staff, details, key).status, 403);
  assert.deepEqual(store.inspect(), placed);
  assert.equal(store.queue(staff).body.length, 1);
  assert.equal(store.markReady(staff, id).body.state, "ready");
  assert.equal(store.markReady(staff, id).status, 200);
  assert.deepEqual(store.inspect().events, [
    { type: "placed", id: "WS-00401", actor: "harbor" },
    { type: "ready", id: "WS-00401", actor: "dispatch" },
  ]);
  assert.deepEqual(store.inspect().inventory, placed.inventory);
});
