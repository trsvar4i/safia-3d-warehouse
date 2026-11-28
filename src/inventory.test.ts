import { test } from "node:test";
import assert from "node:assert/strict";
import {
  changeQuantity,
  confirmAudit,
  initialState,
  restoreState,
  startAudit,
  validQuantity,
  daysLeft,
  receiveProduct,
} from "./inventory";
import { products } from "./data";
import snapshot from "./safia-catalog.json";

test("quantity changes validate input and preserve a reversible ledger", () => {
  const state = initialState();
  const slot = state.slots[0];
  for (const invalid of [-1, NaN, Infinity, 1.5])
    assert.equal(changeQuantity(state, slot.id, invalid, "count"), state);
  const next = changeQuantity(state, slot.id, 9, "restock");
  assert.equal(next.slots[0].quantity, 9);
  assert.equal(next.logs[0].before, slot.quantity);
  assert.equal(next.logs[0].after, 9);
  assert.equal(state.slots[0].quantity, slot.quantity);
  const weight = state.slots.find((s) => s.productId === "coffee")!;
  assert.ok(validQuantity(weight, 1.5));
});

test("an audit survives reload and records discrepancies against its original baseline", () => {
  let state = startAudit(initialState(), "small");
  const id = state.audits[0].id;
  const firstSlot = state.audits[0].slotIds[0];
  const original = state.audits[0].baseline[firstSlot];
  state = confirmAudit(state, id, original + 2);
  state = restoreState(JSON.stringify(state));
  assert.equal(state.audits[0].cursor, 1);
  assert.equal(state.audits[0].results[firstSlot], original + 2);
  while (!state.audits[0].completedAt) {
    const audit = state.audits[0];
    const slot = state.slots.find((s) => s.id === audit.slotIds[audit.cursor])!;
    state = confirmAudit(state, id, slot.quantity);
  }
  assert.equal(Object.keys(state.audits[0].results).length, 12);
  assert.equal(state.audits[0].baseline[firstSlot], original);
  assert.equal(state.logs.filter((l) => l.reason === "count").length, 12);
});

test("corrupted saves recover and expiration is based on calendar dates", () => {
  assert.equal(restoreState("{").slots.length, 76);
  const state = initialState();
  state.slots[0].quantity = -3;
  assert.ok(restoreState(JSON.stringify(state)).slots[0].quantity >= 0);
  const slot = { ...initialState().slots[0], expiresAt: "2026-11-28" };
  assert.equal(daysLeft(slot, new Date(2026, 10, 27, 23, 59)), 1);
});

test("local registration survives logout and replaces the legacy demo identity", () => {
  const { localProfile: _localProfile, ...legacy } = initialState();
  const account = { name: "Азиз", contact: "aziz@example.test" };
  const registered = restoreState(JSON.stringify({
    ...legacy,
    profile: { ...account, demo: false },
  }));
  assert.deepEqual(registered.localProfile, account);

  const loggedOut = restoreState(JSON.stringify({ ...registered, profile: null }));
  assert.equal(loggedOut.profile, null);
  assert.deepEqual(loggedOut.localProfile, account);

  const demoState = changeQuantity(initialState(), legacy.slots[0].id, 9, "count");
  const migratedDemo = restoreState(JSON.stringify({
    ...demoState,
    profile: { name: "Азиз", contact: "", demo: true },
  }));
  assert.equal(migratedDemo.profile, null);
  assert.equal(migratedDemo.localProfile, null);
  assert.equal(migratedDemo.slots[0].quantity, 9);
});

test("all public non-beverage records appear once in the unified catalog", () => {
  const drinkIds = new Set(
    snapshot.categories
      .filter((c) => /кофе|напитки|кофе доставка/i.test(c.name.ru))
      .map((c) => c.id),
  );
  const expected = snapshot.products.filter(
    (p) => !p.categoryIds.some((id) => drinkIds.has(id)),
  );
  const imported = products.filter((p) => p.source === "official");
  assert.equal(imported.length, expected.length);
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
  for (const product of expected)
    assert.ok(
      imported.some(
        (p) =>
          p.sourceId === product.id && p.name.ru === product.name.ru.trim(),
      ),
    );
  assert.ok(products.filter((p) => p.beverageSupply).length >= 40);
  assert.ok(!imported.some((p) => p.name.ru.includes("Латте Маккиято")));
});

test("catalog receipts persist, merge matching stock and remain available to audits", () => {
  const product = products.find((p) => p.id.startsWith("web-"))!;
  const receipt = {
    productId: product.id,
    warehouseId: "small",
    unitId: "s-fridge",
    quantity: 3,
    minThreshold: 2,
    maxCapacity: 10,
    expiresAt: "2026-12-02",
  };
  let state = receiveProduct(initialState(), receipt);
  state = restoreState(JSON.stringify(state));
  const slot = state.slots.find((s) => s.productId === product.id)!;
  assert.equal(slot.quantity, 3);
  assert.equal(state.slots.length, 77);
  state = receiveProduct(state, receipt);
  assert.equal(state.slots.find((s) => s.id === slot.id)!.quantity, 6);
  assert.equal(state.slots.length, 77);
  state = startAudit(state, "small");
  assert.ok(state.audits[0].slotIds.includes(slot.id));
  assert.equal(receiveProduct(state, { ...receipt, quantity: -1 }), state);
  assert.equal(receiveProduct(state, { ...receipt, quantity: 1.5 }), state);
  assert.equal(
    receiveProduct(state, { ...receipt, unitId: "m-fridge1" }),
    state,
  );
  state = receiveProduct(state, { ...receipt, expiresAt: "2026-12-03" });
  assert.equal(state.slots.length, 78);
  assert.equal(restoreState(JSON.stringify(state)).slots.length, 78);
});

test("catalog grouping preserves every record and distinct quantities in names", async () => {
  const { groupCatalog } = await import("./catalog-groups");
  const grouped = groupCatalog(products);
  const ids = grouped.flatMap((family) =>
    family.records.map((product) => product.id),
  );
  assert.equal(ids.length, products.length);
  assert.equal(new Set(ids).size, products.length);
  assert.ok(grouped.length < products.length);
  const base = products[0];
  const families = groupCatalog([
    { ...base, id: "first", name: { ru: "Макаронс 10 шт", uz: "" } },
    { ...base, id: "second", name: { ru: "Макаронс 10 шт.", uz: "" } },
    { ...base, id: "third", name: { ru: "Макаронс 5 шт", uz: "" } },
  ]);
  assert.equal(families.length, 2);
  assert.deepEqual(
    families[0].records.map((product) => product.id),
    ["first", "second"],
  );
});

test("all official product photos resolve to packaged local thumbnails", async () => {
  const { existsSync, readFileSync, statSync } = await import("node:fs");
  for (const product of products.filter(
    (product) => product.source === "official",
  )) {
    assert.ok(product.image?.startsWith("/product-images/"), product.name.ru);
    const path = new URL(`../public${product.image}`, import.meta.url);
    assert.ok(existsSync(path), product.image);
    assert.ok(statSync(path).size < 80000, product.image);
    assert.equal(readFileSync(path).readUInt16BE(0), 0xffd8);
  }
});
