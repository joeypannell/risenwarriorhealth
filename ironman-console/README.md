# IRONMAN // COMMAND

Single-operator tactical ops console for Ironman Peptides (RUO).

Client-side only. No backend, no database. All data flows in via manual CSV / XLSX uploads and lives in browser `localStorage`.

## Run

```bash
npm install
npm run dev       # → http://localhost:3000
npm run build     # production build
npm start
```

Set a password to gate access:

```bash
CONSOLE_PASSWORD=your-passphrase npm run dev
```

If `CONSOLE_PASSWORD` is unset, the middleware runs in open-access (dev) mode and emits an `x-ic-auth: no-password-set` response header.

## Panels

1. **Command header** — live CST clock, TODAY / MTD / YTD revenue, payment mix gauge, active-order ticker, system status.
2. **Fulfillment queue** — six-stage kanban with drag-to-advance, SLA-aware time-in-stage chips, bulk actions (export tracking, print, bulk advance).
3. **Today's intake** — 24h orders, revenue donut, US heat map.
4. **Inventory grid** — dense table with CoA badges, days-supply math, reorder modal (HM Peptide / Lyla template with clipboard copy).
5. **Revenue pulse** — 90d revenue line, BTC vs card split, top SKUs, AOV with MTD reference line.
6. **X / social performance** — KPIs, impressions + attributed orders overlay, CAC vs AOV ratio with red/amber gates.
7. **Watchtower** — RUO disclaimer status, active compliance flags, brand firewall breach warning, entity firewall reminders.
8. **Data intake** — drag-drop CSV / XLSX for orders, inventory, X analytics, payments with Zod-validated diff preview.

## Data intake schemas

All CSV / XLSX uploads are validated against Zod schemas in `lib/schemas.ts`. Headers must match.

### `orders.csv`
`id, createdAt, customerHandle, shippingState, shippingCountry, items, subtotal, shipping, total, paymentMethod, paymentConfirmedAt, stage, stageEnteredAt, trackingNumber, notes`

- `items` is pipe/semicolon encoded: `SKU|qty|unitPrice;SKU|qty|unitPrice` (or a JSON array).
- `paymentMethod` ∈ `btc | card | other`
- `stage` ∈ `new | payment_confirmed | picking | packed | shipped | delivered`

### `inventory.csv`
`sku, productName, currentLot, coaStatus, coaSource, onHand, reorderThreshold, thirtyDayVelocity, supplier, supplierContact, lastRestockDate, costPerUnit`

- `coaStatus` ∈ `verified | pending | missing`
- `supplier` ∈ `HM Peptide | other`

### `x_analytics.csv`
`date, impressions, engagements, linkClicks, attributedOrders, adSpend, campaign`

### `payments.csv`
`orderId, method, amount, confirmedAt`

## Reset

Footer button **RESET TO SEED** wipes local state and re-seeds with 30 orders, 8 inventory items, 30 days of X analytics, and several compliance flags for development.

## Stack

Next.js 14 (App Router) · TypeScript · Tailwind · Zustand (persist) · Zod · Recharts · Framer Motion · dnd-kit · react-dropzone · Papa Parse · SheetJS · Lucide · Inter + JetBrains Mono.
