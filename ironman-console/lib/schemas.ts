import { z } from "zod";

const isoDate = z.string().refine((s) => !Number.isNaN(Date.parse(s)), {
  message: "invalid ISO date",
});

export const orderItemSchema = z.object({
  sku: z.string().min(1),
  qty: z.coerce.number().int().positive(),
  unitPrice: z.coerce.number().nonnegative(),
});

export const orderStageSchema = z.enum([
  "new",
  "payment_confirmed",
  "picking",
  "packed",
  "shipped",
  "delivered",
]);

export const paymentMethodSchema = z.enum(["btc", "card", "other"]);

export const orderSchema = z.object({
  id: z.string().min(1),
  createdAt: isoDate,
  customerHandle: z.string().min(1),
  shippingState: z.string().length(2),
  shippingCountry: z.string().min(2),
  items: z.array(orderItemSchema).min(1),
  subtotal: z.coerce.number().nonnegative(),
  shipping: z.coerce.number().nonnegative(),
  total: z.coerce.number().nonnegative(),
  paymentMethod: paymentMethodSchema,
  paymentConfirmedAt: isoDate.nullable(),
  stage: orderStageSchema,
  stageEnteredAt: isoDate,
  trackingNumber: z.string().nullable(),
  notes: z.string().default(""),
});

// CSV row schema for orders — flattened; items is JSON or pipe-separated
export const orderCsvRowSchema = z.object({
  id: z.string().min(1),
  createdAt: isoDate,
  customerHandle: z.string().min(1),
  shippingState: z.string().length(2),
  shippingCountry: z.string().min(2),
  items: z.string().min(1),
  subtotal: z.coerce.number().nonnegative(),
  shipping: z.coerce.number().nonnegative(),
  total: z.coerce.number().nonnegative(),
  paymentMethod: paymentMethodSchema,
  paymentConfirmedAt: z.string().optional().default(""),
  stage: orderStageSchema,
  stageEnteredAt: isoDate,
  trackingNumber: z.string().optional().default(""),
  notes: z.string().optional().default(""),
});

export const coaStatusSchema = z.enum(["verified", "pending", "missing"]);

export const inventoryItemSchema = z.object({
  sku: z.string().min(1),
  productName: z.string().min(1),
  currentLot: z.string().min(1),
  coaStatus: coaStatusSchema,
  coaSource: z.string().default(""),
  onHand: z.coerce.number().int().nonnegative(),
  reorderThreshold: z.coerce.number().int().nonnegative(),
  thirtyDayVelocity: z.coerce.number().nonnegative(),
  supplier: z.enum(["HM Peptide", "other"]),
  supplierContact: z.string().default(""),
  lastRestockDate: isoDate,
  costPerUnit: z.coerce.number().nonnegative(),
});

export const xAnalyticsRowSchema = z.object({
  date: isoDate,
  impressions: z.coerce.number().int().nonnegative(),
  engagements: z.coerce.number().int().nonnegative(),
  linkClicks: z.coerce.number().int().nonnegative(),
  attributedOrders: z.coerce.number().int().nonnegative(),
  adSpend: z.coerce.number().nonnegative(),
  campaign: z.string().default("organic"),
});

export const paymentLogRowSchema = z.object({
  orderId: z.string().min(1),
  method: paymentMethodSchema,
  amount: z.coerce.number().nonnegative(),
  confirmedAt: isoDate,
});

export const complianceFlagSchema = z.object({
  id: z.string(),
  type: z.enum([
    "international_order",
    "bulk_order",
    "repeat_high_volume",
    "firewall_breach",
    "ruo_disclaimer",
    "other",
  ]),
  severity: z.enum(["info", "watch", "critical"]),
  message: z.string(),
  relatedOrderId: z.string().nullable(),
  createdAt: isoDate,
  acknowledged: z.boolean(),
});
