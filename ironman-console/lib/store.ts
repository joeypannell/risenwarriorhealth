"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Order,
  OrderStage,
  InventoryItem,
  XAnalyticsRow,
  ComplianceFlag,
  IngestionLogEntry,
  DisclaimerStatus,
} from "@/types";
import {
  seedOrders,
  seedInventory,
  seedXAnalytics,
  seedComplianceFlags,
} from "./seed";
import {
  BULK_ORDER_TOTAL_THRESHOLD,
  BULK_ORDER_QTY_THRESHOLD,
  REPEAT_BUYER_ORDERS_THRESHOLD,
  REPEAT_BUYER_WINDOW_DAYS,
} from "./constants";
import { toCsv } from "./csv-parser";

type State = {
  orders: Order[];
  inventory: InventoryItem[];
  xAnalytics: XAnalyticsRow[];
  complianceFlags: ComplianceFlag[];
  ingestionLog: IngestionLogEntry[];
  rwhFirewallAcknowledged: boolean;
  disclaimerStatus: DisclaimerStatus;
  hydrated: boolean;
};

type Actions = {
  ingestOrders: (rows: Order[], fileName: string) => number;
  ingestInventory: (rows: InventoryItem[], fileName: string) => number;
  ingestXAnalytics: (rows: XAnalyticsRow[], fileName: string) => number;
  advanceOrderStage: (orderId: string, toStage: OrderStage) => void;
  bulkAdvance: (fromStage: OrderStage, toStage: OrderStage) => void;
  ackFlag: (flagId: string) => void;
  setDisclaimer: (key: keyof DisclaimerStatus, value: boolean) => void;
  acknowledgeRwhFirewall: (v: boolean) => void;
  exportTracking: () => string;
  resetToSeed: () => void;
  setHydrated: () => void;
};

function scanForFlags(orders: Order[]): ComplianceFlag[] {
  const flags: ComplianceFlag[] = [];
  const now = new Date();
  // international
  for (const o of orders) {
    if (o.shippingCountry !== "US") {
      flags.push({
        id: `AUTO-INT-${o.id}`,
        type: "international_order",
        severity: "watch",
        message: `International order ${o.id} — destination ${o.shippingCountry}.`,
        relatedOrderId: o.id,
        createdAt: o.createdAt,
        acknowledged: false,
      });
    }
    // bulk
    const totalQty = o.items.reduce((s, it) => s + it.qty, 0);
    const maxQty = Math.max(0, ...o.items.map((it) => it.qty));
    if (o.total >= BULK_ORDER_TOTAL_THRESHOLD || maxQty >= BULK_ORDER_QTY_THRESHOLD) {
      flags.push({
        id: `AUTO-BULK-${o.id}`,
        type: "bulk_order",
        severity: "watch",
        message: `Bulk order ${o.id} — $${o.total.toFixed(0)} / ${totalQty} units.`,
        relatedOrderId: o.id,
        createdAt: o.createdAt,
        acknowledged: false,
      });
    }
  }
  // repeat high volume buyers
  const byHandle = new Map<string, Order[]>();
  for (const o of orders) {
    const arr = byHandle.get(o.customerHandle) ?? [];
    arr.push(o);
    byHandle.set(o.customerHandle, arr);
  }
  for (const [handle, oList] of byHandle) {
    const windowStart = new Date(
      now.getTime() - REPEAT_BUYER_WINDOW_DAYS * 86_400_000
    );
    const recent = oList.filter((o) => new Date(o.createdAt) >= windowStart);
    if (recent.length >= REPEAT_BUYER_ORDERS_THRESHOLD) {
      flags.push({
        id: `AUTO-REP-${handle}`,
        type: "repeat_high_volume",
        severity: "info",
        message: `Repeat buyer ${handle}: ${recent.length} orders in ${REPEAT_BUYER_WINDOW_DAYS}d.`,
        relatedOrderId: null,
        createdAt: recent[recent.length - 1].createdAt,
        acknowledged: false,
      });
    }
  }
  return flags;
}

function mergeFlags(
  existing: ComplianceFlag[],
  incoming: ComplianceFlag[]
): ComplianceFlag[] {
  const map = new Map<string, ComplianceFlag>();
  for (const f of existing) map.set(f.id, f);
  for (const f of incoming) {
    if (!map.has(f.id)) map.set(f.id, f);
  }
  return Array.from(map.values()).sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1
  );
}

function nowIso() {
  return new Date().toISOString();
}

function logEntry(
  type: IngestionLogEntry["type"],
  fileName: string,
  added: number,
  rejected: number
): IngestionLogEntry {
  return {
    id: `ING-${Date.now()}`,
    timestamp: nowIso(),
    type,
    fileName,
    added,
    rejected,
  };
}

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      orders: [],
      inventory: [],
      xAnalytics: [],
      complianceFlags: [],
      ingestionLog: [],
      rwhFirewallAcknowledged: false,
      disclaimerStatus: {
        ruo: true,
        notForHuman: true,
        ageGate: true,
        tos: false,
      },
      hydrated: false,

      setHydrated: () => set({ hydrated: true }),

      ingestOrders: (rows, fileName) => {
        const existing = get().orders;
        const map = new Map(existing.map((o) => [o.id, o]));
        for (const r of rows) map.set(r.id, r);
        const merged = Array.from(map.values());
        const autoFlags = scanForFlags(merged);
        set({
          orders: merged.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
          complianceFlags: mergeFlags(get().complianceFlags, autoFlags),
          ingestionLog: [
            logEntry("orders", fileName, rows.length, 0),
            ...get().ingestionLog,
          ].slice(0, 50),
        });
        return rows.length;
      },

      ingestInventory: (rows, fileName) => {
        const existing = get().inventory;
        const map = new Map(existing.map((it) => [it.sku, it]));
        for (const r of rows) map.set(r.sku, r);
        set({
          inventory: Array.from(map.values()),
          ingestionLog: [
            logEntry("inventory", fileName, rows.length, 0),
            ...get().ingestionLog,
          ].slice(0, 50),
        });
        return rows.length;
      },

      ingestXAnalytics: (rows, fileName) => {
        const existing = get().xAnalytics;
        const map = new Map(existing.map((r) => [r.date, r]));
        for (const r of rows) map.set(r.date, r);
        set({
          xAnalytics: Array.from(map.values()).sort((a, b) =>
            a.date < b.date ? -1 : 1
          ),
          ingestionLog: [
            logEntry("x_analytics", fileName, rows.length, 0),
            ...get().ingestionLog,
          ].slice(0, 50),
        });
        return rows.length;
      },

      advanceOrderStage: (orderId, toStage) => {
        set({
          orders: get().orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  stage: toStage,
                  stageEnteredAt: nowIso(),
                  paymentConfirmedAt:
                    toStage !== "new" && !o.paymentConfirmedAt
                      ? nowIso()
                      : o.paymentConfirmedAt,
                }
              : o
          ),
        });
      },

      bulkAdvance: (fromStage, toStage) => {
        set({
          orders: get().orders.map((o) =>
            o.stage === fromStage
              ? { ...o, stage: toStage, stageEnteredAt: nowIso() }
              : o
          ),
        });
      },

      ackFlag: (flagId) => {
        set({
          complianceFlags: get().complianceFlags.map((f) =>
            f.id === flagId ? { ...f, acknowledged: true } : f
          ),
        });
      },

      setDisclaimer: (key, value) => {
        set({
          disclaimerStatus: { ...get().disclaimerStatus, [key]: value },
        });
      },

      acknowledgeRwhFirewall: (v) => set({ rwhFirewallAcknowledged: v }),

      exportTracking: () => {
        const shipped = get().orders.filter(
          (o) => o.stage === "shipped" || o.stage === "delivered"
        );
        return toCsv(
          shipped.map((o) => ({
            order_id: o.id,
            customer: o.customerHandle,
            state: o.shippingState,
            country: o.shippingCountry,
            tracking: o.trackingNumber ?? "",
            shipped_at: o.stageEnteredAt,
            total: o.total.toFixed(2),
          }))
        );
      },

      resetToSeed: () => {
        const orders = seedOrders();
        const autoFlags = scanForFlags(orders);
        set({
          orders,
          inventory: seedInventory(),
          xAnalytics: seedXAnalytics(),
          complianceFlags: mergeFlags(seedComplianceFlags(), autoFlags),
          ingestionLog: [],
          rwhFirewallAcknowledged: false,
          disclaimerStatus: {
            ruo: true,
            notForHuman: true,
            ageGate: true,
            tos: false,
          },
        });
      },
    }),
    {
      name: "ironman-console-v1",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state) state.setHydrated();
      },
    }
  )
);

// Bootstrap on first client load — if storage is empty, seed it.
if (typeof window !== "undefined") {
  const initial = useStore.getState();
  if (initial.orders.length === 0 && initial.inventory.length === 0) {
    initial.resetToSeed();
  }
}
