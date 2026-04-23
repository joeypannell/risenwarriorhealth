import type {
  Order,
  InventoryItem,
  XAnalyticsRow,
  ComplianceFlag,
  OrderStage,
} from "@/types";
import { SKUS } from "./constants";

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function hoursAgoIso(h: number): string {
  return new Date(Date.now() - h * 36e5).toISOString();
}

function daysAgoIso(d: number): string {
  return hoursAgoIso(d * 24);
}

const HANDLES = [
  "Marcus R.",
  "Alex K.",
  "@gainsbyiron",
  "Tyler W.",
  "Kenji O.",
  "Derek L.",
  "@peptidepilled",
  "Jordan B.",
  "Chris M.",
  "@ironhorizon",
  "Sam H.",
  "Nate P.",
  "@stacked_dev",
  "Luis G.",
  "Ethan S.",
  "@recondaily",
  "Noah T.",
  "Adrian C.",
  "Reed F.",
  "@longitude3",
];
const STATES = ["TX", "CA", "FL", "NY", "OH", "GA", "AL", "WA", "AZ", "CO", "TN"];
const INTL = [
  { country: "GB", state: "XX" },
  { country: "CA", state: "ON" },
];
const STAGES_DIST: Array<[OrderStage, number]> = [
  ["new", 4],
  ["payment_confirmed", 6],
  ["picking", 5],
  ["packed", 5],
  ["shipped", 6],
  ["delivered", 4],
];

export function seedOrders(): Order[] {
  const orders: Order[] = [];
  let counter = 47812;
  for (const [stage, count] of STAGES_DIST) {
    for (let i = 0; i < count; i++) {
      const intl = Math.random() < 0.04;
      const geo = intl ? randomFrom(INTL) : { country: "US", state: randomFrom(STATES) };
      const itemCount = 1 + Math.floor(Math.random() * 3);
      const items = Array.from({ length: itemCount }, () => {
        const product = randomFrom(SKUS);
        return {
          sku: product.sku,
          qty: 1 + Math.floor(Math.random() * 3),
          unitPrice: 45 + Math.floor(Math.random() * 160),
        };
      });
      const subtotal = items.reduce((s, it) => s + it.qty * it.unitPrice, 0);
      const shipping = subtotal > 250 ? 0 : 12;
      const total = subtotal + shipping;
      const createdHours =
        Math.random() * 168 +
        (stage === "new" ? 0 : stage === "delivered" ? 72 : 4);
      const stageHours = Math.random() * 48;
      const paymentMethod: Order["paymentMethod"] =
        Math.random() < 0.62 ? "btc" : Math.random() < 0.95 ? "card" : "other";
      orders.push({
        id: `ORD-${counter++}`,
        createdAt: hoursAgoIso(createdHours),
        customerHandle: randomFrom(HANDLES),
        shippingState: geo.state,
        shippingCountry: geo.country,
        items,
        subtotal,
        shipping,
        total,
        paymentMethod,
        paymentConfirmedAt:
          stage === "new" ? null : hoursAgoIso(createdHours - 0.5),
        stage,
        stageEnteredAt: hoursAgoIso(stageHours),
        trackingNumber:
          stage === "shipped" || stage === "delivered"
            ? `1Z${Math.floor(Math.random() * 1e10)
                .toString()
                .padStart(10, "0")}`
            : null,
        notes: "",
      });
    }
  }
  return orders.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function seedInventory(): InventoryItem[] {
  return SKUS.map((p, i) => {
    const velocity = 40 + Math.floor(Math.random() * 180);
    const onHand = Math.floor(velocity * (0.25 + Math.random() * 2.2));
    return {
      sku: p.sku,
      productName: p.productName,
      currentLot: `LOT-${2026}${String(i + 3).padStart(2, "0")}`,
      coaStatus:
        Math.random() < 0.7 ? "verified" : Math.random() < 0.85 ? "pending" : "missing",
      coaSource: `Janoshik 2026-0${1 + (i % 4)}-${10 + i}`,
      onHand,
      reorderThreshold: Math.floor(velocity * 0.5),
      thirtyDayVelocity: velocity,
      supplier: "HM Peptide",
      supplierContact: "Lyla",
      lastRestockDate: daysAgoIso(5 + Math.floor(Math.random() * 30)),
      costPerUnit: 8 + Math.floor(Math.random() * 24),
    };
  });
}

export function seedXAnalytics(): XAnalyticsRow[] {
  const rows: XAnalyticsRow[] = [];
  for (let d = 29; d >= 0; d--) {
    const impressions = 3200 + Math.floor(Math.random() * 9800);
    const engagements = Math.floor(impressions * (0.015 + Math.random() * 0.04));
    const linkClicks = Math.floor(engagements * (0.1 + Math.random() * 0.25));
    const attributedOrders = Math.floor(linkClicks * (0.02 + Math.random() * 0.06));
    rows.push({
      date: daysAgoIso(d),
      impressions,
      engagements,
      linkClicks,
      attributedOrders,
      adSpend: d < 14 ? Math.floor(20 + Math.random() * 80) : 0,
      campaign: d < 14 ? "promo-spring" : "organic",
    });
  }
  return rows;
}

export function seedComplianceFlags(): ComplianceFlag[] {
  return [
    {
      id: "FLG-001",
      type: "firewall_breach",
      severity: "critical",
      message:
        "Warrior Recon calculator is live on recon.risenwarriorhealth.com — migrate to ironmanpeptides.com subdomain.",
      relatedOrderId: null,
      createdAt: daysAgoIso(2),
      acknowledged: false,
    },
    {
      id: "FLG-002",
      type: "international_order",
      severity: "watch",
      message: "International order detected: destination GB.",
      relatedOrderId: null,
      createdAt: hoursAgoIso(6),
      acknowledged: false,
    },
    {
      id: "FLG-003",
      type: "ruo_disclaimer",
      severity: "info",
      message: "Quarterly RUO disclaimer audit due next week.",
      relatedOrderId: null,
      createdAt: daysAgoIso(1),
      acknowledged: false,
    },
  ];
}
