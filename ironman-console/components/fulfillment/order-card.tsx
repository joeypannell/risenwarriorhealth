"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Bitcoin, CreditCard, CircleDollarSign, Flag } from "lucide-react";
import type { Order } from "@/types";
import { SLA_HOURS } from "@/lib/constants";
import { cn, formatCurrency, formatDuration, hoursSince } from "@/lib/utils";

export function OrderCard({ order }: { order: Order }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: order.id,
      data: { stage: order.stage, orderId: order.id },
    });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const hrs = hoursSince(order.stageEnteredAt);
  const sla = SLA_HOURS[order.stage];
  const slaState =
    sla === Infinity
      ? "ok"
      : hrs >= sla
        ? "over"
        : hrs >= sla * 0.5
          ? "warn"
          : "ok";

  const skuSummary =
    order.items.length <= 2
      ? order.items.map((it) => `${it.qty}× ${it.sku}`).join(" · ")
      : `${order.items.reduce((s, it) => s + it.qty, 0)}× ${order.items.length} SKUs`;

  const isIntl = order.shippingCountry !== "US";

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "group relative cursor-grab select-none border border-border bg-surface-2/90 p-2 text-[11px] transition-colors hover:border-text-dim active:cursor-grabbing",
        isDragging && "opacity-40"
      )}
    >
      {/* Row 1: ID + payment icon */}
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] tabular-nums text-text-primary">
          {order.id}
        </span>
        <PayIcon method={order.paymentMethod} />
      </div>

      {/* Row 2: handle + state */}
      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-text-secondary">
        <span className="truncate pr-2">{order.customerHandle}</span>
        <span
          className={cn(
            "flex items-center gap-1",
            isIntl ? "text-data-red" : "text-text-dim"
          )}
        >
          {isIntl && <Flag className="h-2.5 w-2.5" strokeWidth={1.5} />}
          {isIntl ? order.shippingCountry : order.shippingState}
        </span>
      </div>

      {/* Row 3: SKUs */}
      <div className="mt-1 truncate font-mono text-[10px] text-text-dim">
        {skuSummary}
      </div>

      {/* Row 4: total */}
      <div className="mt-1 text-right font-mono text-[12px] tabular-nums text-data-cyan">
        {formatCurrency(order.total)}
      </div>

      {/* Bottom strip: time-in-stage */}
      <div
        className={cn(
          "mt-2 flex items-center justify-between border-t pt-1 font-mono text-[9px] tabular-nums uppercase tracking-caps",
          slaState === "ok" && "border-data-green/30 text-data-green",
          slaState === "warn" && "border-data-amber/30 text-data-amber",
          slaState === "over" && "border-data-red/40 text-data-red animate-pulse"
        )}
      >
        <span>IN-STAGE</span>
        <span>
          {formatDuration(hrs)}
          {sla !== Infinity && (
            <span className="ml-1 text-text-dim">/ {sla}h</span>
          )}
        </span>
      </div>
    </div>
  );
}

function PayIcon({ method }: { method: Order["paymentMethod"] }) {
  if (method === "btc")
    return <Bitcoin className="h-3 w-3 text-data-orange" strokeWidth={1.5} />;
  if (method === "card")
    return <CreditCard className="h-3 w-3 text-data-cyan" strokeWidth={1.5} />;
  return (
    <CircleDollarSign className="h-3 w-3 text-text-dim" strokeWidth={1.5} />
  );
}
