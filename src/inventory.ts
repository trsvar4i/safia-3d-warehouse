import {
  createSeed,
  productById,
  warehouses,
  type Lang,
  type Slot,
} from "./data";

export type Reason = "count" | "restock" | "writeoff" | "adjustment";
export interface Log {
  id: string;
  slotId: string;
  warehouseId: string;
  before: number;
  after: number;
  reason: Reason;
  detail?: "defect" | "expiryReason" | "other";
  userName: string;
  timestamp: string;
  undoOf?: string;
}
export interface Audit {
  id: string;
  warehouseId: string;
  slotIds: string[];
  baseline: Record<string, number>;
  results: Record<string, number>;
  cursor: number;
  startedAt: string;
  completedAt?: string;
}
export interface LocalProfile {
  name: string;
  contact: string;
}
export interface State {
  version: 1;
  slots: Slot[];
  logs: Log[];
  audits: Audit[];
  lang: Lang;
  profile: (LocalProfile & { demo: boolean }) | null;
  localProfile: LocalProfile | null;
}
export const STORAGE_KEY = "safia-storage-v1";
export const initialState = (): State => ({
  version: 1,
  slots: createSeed(),
  logs: [],
  audits: [],
  lang: "ru",
  profile: null,
  localProfile: null,
});
function restoreLocalProfile(
  profile: LocalProfile | null | undefined,
): LocalProfile | null {
  if (typeof profile?.name !== "string" || typeof profile.contact !== "string")
    return null;
  const name = profile.name.trim();
  return name ? { name, contact: profile.contact.trim() } : null;
}
export function restoreState(raw: string | null): State {
  if (!raw) return initialState();
  try {
    const value = JSON.parse(raw) as State;
    if (
      value.version !== 1 ||
      !Array.isArray(value.slots) ||
      !Array.isArray(value.logs) ||
      !Array.isArray(value.audits)
    )
      return initialState();
    const seed = createSeed();
    const seedById = new Map(seed.map((slot) => [slot.id, slot]));
    const valid = value.slots.every((slot) => {
      const warehouse = warehouses.find((w) => w.id === slot.warehouseId);
      return (
        slot &&
        typeof slot.id === "string" &&
        productById[slot.productId] &&
        warehouse?.units.some((u) => u.id === slot.unitId) &&
        typeof slot.label === "string" &&
        validQuantity(slot, slot.quantity) &&
        Number.isFinite(slot.minThreshold) &&
        slot.minThreshold >= 0 &&
        Number.isFinite(slot.maxCapacity) &&
        slot.maxCapacity > 0 &&
        (!slot.expiresAt ||
          (/^\d{4}-\d{2}-\d{2}$/.test(slot.expiresAt) &&
            Number.isFinite(Date.parse(slot.expiresAt)))) &&
        (!slot.lastCountedAt || Number.isFinite(Date.parse(slot.lastCountedAt)))
      );
    });
    if (
      !valid ||
      new Set(value.slots.map((s) => s.id)).size !== value.slots.length
    )
      return initialState();
    const slots = value.slots.map((saved) => ({
      ...seedById.get(saved.id),
      ...saved,
    }));
    for (const slot of seed)
      if (!slots.some((saved) => saved.id === slot.id)) slots.push(slot);
    const slotsById = new Map(slots.map((slot) => [slot.id, slot]));
    const audits = value.audits.filter(
      (a) =>
        a &&
        typeof a.id === "string" &&
        warehouses.some((w) => w.id === a.warehouseId) &&
        Array.isArray(a.slotIds) &&
        a.slotIds.length > 0 &&
        a.slotIds.every(
          (id) => slotsById.get(id)?.warehouseId === a.warehouseId,
        ) &&
        new Set(a.slotIds).size === a.slotIds.length &&
        Number.isInteger(a.cursor) &&
        a.cursor >= 0 &&
        a.cursor < a.slotIds.length &&
        a.baseline &&
        a.results &&
        Number.isFinite(Date.parse(a.startedAt)) &&
        (!a.completedAt ||
          (Number.isFinite(Date.parse(a.completedAt)) &&
            a.slotIds.every((id) => id in a.results))) &&
        a.slotIds.every((id) => Number.isFinite(a.baseline[id])) &&
        Object.values(a.results).every((n) => Number.isFinite(n) && n >= 0),
    );
    const storedProfile = restoreLocalProfile(value.profile);
    const demo = value.profile?.demo === true;
    const oldDemo =
      demo && storedProfile && /^(Азиз|Aziz)$/i.test(storedProfile.name);
    const profile =
      storedProfile && !oldDemo ? { ...storedProfile, demo } : null;
    const localProfile =
      restoreLocalProfile(value.localProfile) ??
      (profile && !profile.demo ? storedProfile : null);
    const logs = value.logs.filter(
      (l) =>
        l &&
        slotsById.has(l.slotId) &&
        Number.isFinite(l.before) &&
        Number.isFinite(l.after) &&
        Number.isFinite(Date.parse(l.timestamp)) &&
        typeof l.userName === "string" &&
        ["count", "restock", "writeoff", "adjustment"].includes(l.reason) &&
        (!l.detail || ["defect", "expiryReason", "other"].includes(l.detail)),
    );
    return {
      version: 1,
      slots,
      logs,
      audits,
      lang: value.lang === "uz" ? "uz" : "ru",
      profile,
      localProfile,
    };
  } catch {
    return initialState();
  }
}
export function validQuantity(slot: Slot, value: number): boolean {
  const unit = productById[slot.productId].unit;
  return (
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 999999 &&
    (unit === "kg" || unit === "l" || Number.isInteger(value))
  );
}
export function daysLeft(slot: Slot, now = new Date()): number | null {
  if (!slot.expiresAt) return null;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = slot.expiresAt.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - today) / 86400000);
}
export function status(
  slot: Slot,
): "empty" | "expired" | "expiring" | "low" | "available" {
  if (slot.quantity === 0) return "empty";
  const days = daysLeft(slot);
  if (days !== null && days < 0) return "expired";
  if (days !== null && days <= 2) return "expiring";
  return slot.quantity < slot.minThreshold ? "low" : "available";
}
export function summary(slots: Slot[]) {
  const quantity = slots.reduce((sum, s) => sum + s.quantity, 0);
  const capacity = slots.reduce((sum, s) => sum + s.maxCapacity, 0);
  return {
    filled: capacity ? Math.round((quantity / capacity) * 100) : 0,
    low: slots.filter((s) => s.quantity < s.minThreshold).length,
    expiring: slots.filter(
      (s) => s.quantity > 0 && daysLeft(s) !== null && daysLeft(s)! <= 2,
    ).length,
    attention: slots.filter((s) => status(s) !== "available").length,
  };
}

export function changeQuantity(
  state: State,
  slotId: string,
  value: number,
  reason: Reason,
  detail?: Log["detail"],
  undoOf?: string,
): State {
  const slot = state.slots.find((s) => s.id === slotId);
  if (!slot || !validQuantity(slot, value)) return state;
  const timestamp = new Date().toISOString();
  const quantity = Math.round(value * 100) / 100;
  const log: Log = {
    id: crypto.randomUUID(),
    slotId,
    warehouseId: slot.warehouseId,
    before: slot.quantity,
    after: quantity,
    reason,
    detail,
    timestamp,
    userName: state.profile?.name || "Demo",
    undoOf,
  };
  return {
    ...state,
    slots: state.slots.map((s) =>
      s.id === slotId
        ? {
            ...s,
            quantity,
            lastCountedAt: reason === "count" ? timestamp : s.lastCountedAt,
          }
        : s,
    ),
    logs: [log, ...state.logs],
  };
}
export function startAudit(state: State, warehouseId: string): State {
  if (state.audits.some((a) => a.warehouseId === warehouseId && !a.completedAt))
    return state;
  const slots = state.slots.filter((s) => s.warehouseId === warehouseId);
  const audit: Audit = {
    id: crypto.randomUUID(),
    warehouseId,
    slotIds: slots.map((s) => s.id),
    baseline: Object.fromEntries(slots.map((s) => [s.id, s.quantity])),
    results: {},
    cursor: 0,
    startedAt: new Date().toISOString(),
  };
  return { ...state, audits: [audit, ...state.audits] };
}
export function confirmAudit(
  state: State,
  auditId: string,
  value: number,
): State {
  const audit = state.audits.find((a) => a.id === auditId && !a.completedAt);
  if (!audit) return state;
  const slotId = audit.slotIds[audit.cursor];
  const changed = changeQuantity(state, slotId, value, "count");
  if (changed === state) return state;
  const results = { ...audit.results, [slotId]: Math.round(value * 100) / 100 };
  const complete =
    audit.cursor === audit.slotIds.length - 1 &&
    audit.slotIds.every((id) => id in results);
  return {
    ...changed,
    audits: changed.audits.map((a) =>
      a.id === auditId
        ? {
            ...a,
            results,
            cursor: complete
              ? a.cursor
              : Math.min(a.cursor + 1, a.slotIds.length - 1),
            completedAt: complete ? new Date().toISOString() : undefined,
          }
        : a,
    ),
  };
}

export interface Receipt {
  warehouseId: string;
  unitId: string;
  productId: string;
  quantity: number;
  minThreshold: number;
  maxCapacity: number;
  expiresAt?: string;
}

export function receiveProduct(state: State, receipt: Receipt): State {
  const warehouse = warehouses.find((w) => w.id === receipt.warehouseId);
  const storage = warehouse?.units.find((u) => u.id === receipt.unitId);
  if (
    !warehouse ||
    !storage ||
    !productById[receipt.productId] ||
    receipt.quantity <= 0 ||
    !Number.isFinite(receipt.minThreshold) ||
    receipt.minThreshold < 0 ||
    !Number.isFinite(receipt.maxCapacity) ||
    receipt.maxCapacity <= 0 ||
    (receipt.expiresAt &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(receipt.expiresAt) ||
        !Number.isFinite(Date.parse(receipt.expiresAt))))
  )
    return state;
  const existing = state.slots.find(
    (s) =>
      s.warehouseId === warehouse.id &&
      s.unitId === storage.id &&
      s.productId === receipt.productId &&
      s.expiresAt === receipt.expiresAt,
  );
  const unitIndex = warehouse.units.indexOf(storage);
  const shelfIndex =
    state.slots.filter((s) => s.unitId === storage.id).length + 1;
  const target: [number, number, number] = [
    storage.position[0],
    1,
    storage.position[2],
  ];
  const slot: Slot = existing || {
    id: `stock-${crypto.randomUUID()}`,
    warehouseId: warehouse.id,
    unitId: storage.id,
    productId: receipt.productId,
    label: `${String.fromCharCode(65 + unitIndex)}-${String(shelfIndex).padStart(2, "0")}`,
    quantity: 0,
    minThreshold: receipt.minThreshold,
    maxCapacity: receipt.maxCapacity,
    expiresAt: receipt.expiresAt,
    lastCountedAt: null,
    cameraFocus: { position: [target[0], 2, target[2] + 3], target },
  };
  const nextQuantity =
    Math.round((slot.quantity + receipt.quantity) * 100) / 100;
  if (
    !validQuantity(slot, receipt.quantity) ||
    !validQuantity(slot, nextQuantity)
  )
    return state;
  const next = existing ? state : { ...state, slots: [...state.slots, slot] };
  return changeQuantity(next, slot.id, nextQuantity, "restock");
}
