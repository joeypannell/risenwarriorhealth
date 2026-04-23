import type { OrderStage } from "@/types";

export const STAGES: OrderStage[] = [
  "new",
  "payment_confirmed",
  "picking",
  "packed",
  "shipped",
  "delivered",
];

export const STAGE_LABELS: Record<OrderStage, string> = {
  new: "NEW",
  payment_confirmed: "PAYMENT CONFIRMED",
  picking: "PICKING",
  packed: "PACKED",
  shipped: "SHIPPED",
  delivered: "DELIVERED",
};

// SLA thresholds in hours for time-in-stage
export const SLA_HOURS: Record<OrderStage, number> = {
  new: 4,
  payment_confirmed: 12,
  picking: 24,
  packed: 24,
  shipped: 168,
  delivered: Infinity,
};

export const SKUS = [
  { sku: "BPC-157-5", productName: "BPC-157 5mg" },
  { sku: "TB-500-5", productName: "TB-500 5mg" },
  { sku: "RETA-10", productName: "Retatrutide 10mg" },
  { sku: "TIRZ-10", productName: "Tirzepatide 10mg" },
  { sku: "SEMA-10", productName: "Semaglutide 10mg" },
  { sku: "CJC-1295-5", productName: "CJC-1295 5mg" },
  { sku: "IPAMO-5", productName: "Ipamorelin 5mg" },
  { sku: "GHKCU-200", productName: "GHK-Cu 200mg" },
];

export const BULK_ORDER_TOTAL_THRESHOLD = 2000;
export const BULK_ORDER_QTY_THRESHOLD = 50;
export const REPEAT_BUYER_ORDERS_THRESHOLD = 3;
export const REPEAT_BUYER_WINDOW_DAYS = 14;
