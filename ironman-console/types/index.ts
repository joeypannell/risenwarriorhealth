export type OrderStage =
  | "new"
  | "payment_confirmed"
  | "picking"
  | "packed"
  | "shipped"
  | "delivered";

export type PaymentMethod = "btc" | "card" | "other";

export type OrderItem = {
  sku: string;
  qty: number;
  unitPrice: number;
};

export type Order = {
  id: string;
  createdAt: string;
  customerHandle: string;
  shippingState: string;
  shippingCountry: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentConfirmedAt: string | null;
  stage: OrderStage;
  stageEnteredAt: string;
  trackingNumber: string | null;
  notes: string;
};

export type CoaStatus = "verified" | "pending" | "missing";

export type InventoryItem = {
  sku: string;
  productName: string;
  currentLot: string;
  coaStatus: CoaStatus;
  coaSource: string;
  onHand: number;
  reorderThreshold: number;
  thirtyDayVelocity: number;
  supplier: "HM Peptide" | "other";
  supplierContact: string;
  lastRestockDate: string;
  costPerUnit: number;
};

export type XAnalyticsRow = {
  date: string;
  impressions: number;
  engagements: number;
  linkClicks: number;
  attributedOrders: number;
  adSpend: number;
  campaign: string;
};

export type ComplianceFlagType =
  | "international_order"
  | "bulk_order"
  | "repeat_high_volume"
  | "firewall_breach"
  | "ruo_disclaimer"
  | "other";

export type ComplianceFlagSeverity = "info" | "watch" | "critical";

export type ComplianceFlag = {
  id: string;
  type: ComplianceFlagType;
  severity: ComplianceFlagSeverity;
  message: string;
  relatedOrderId: string | null;
  createdAt: string;
  acknowledged: boolean;
};

export type IngestionLogEntry = {
  id: string;
  timestamp: string;
  type: "orders" | "inventory" | "x_analytics" | "payments";
  fileName: string;
  added: number;
  rejected: number;
};

export type DisclaimerStatus = {
  ruo: boolean;
  notForHuman: boolean;
  ageGate: boolean;
  tos: boolean;
};
