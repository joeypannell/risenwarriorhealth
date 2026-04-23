"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Order, OrderStage } from "@/types";
import { STAGE_LABELS } from "@/lib/constants";
import { cn, formatDuration, hoursSince } from "@/lib/utils";
import { OrderCard } from "./order-card";

type Props = {
  stage: OrderStage;
  orders: Order[];
};

export function StageColumn({ stage, orders }: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: stage,
    data: { stage },
  });

  const avgToday = (() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const today = orders.filter(
      (o) => new Date(o.stageEnteredAt) >= startOfDay
    );
    if (!today.length) return null;
    const total = today.reduce((s, o) => s + hoursSince(o.stageEnteredAt), 0);
    return total / today.length;
  })();

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-w-0 flex-col border bg-surface/60 transition-colors",
        isOver ? "border-data-orange" : "border-border"
      )}
    >
      <div className="flex items-center justify-between border-b border-border px-2 py-2">
        <div className="flex items-center gap-2">
          <span className="font-sans text-[10px] font-bold uppercase tracking-caps text-text-secondary">
            {STAGE_LABELS[stage]}
          </span>
          <span className="font-mono text-[10px] tabular-nums text-data-cyan">
            {orders.length.toString().padStart(2, "0")}
          </span>
        </div>
        <span className="font-mono text-[9px] tabular-nums text-text-dim">
          {avgToday !== null ? `Ø ${formatDuration(avgToday)}` : "—"}
        </span>
      </div>
      <SortableContext
        items={orders.map((o) => o.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex min-h-[120px] flex-col gap-2 overflow-y-auto p-2">
          {orders.length === 0 ? (
            <div className="py-8 text-center font-mono text-[10px] text-text-dim">
              ── EMPTY ──
            </div>
          ) : (
            orders.map((o) => <OrderCard key={o.id} order={o} />)
          )}
        </div>
      </SortableContext>
    </div>
  );
}
