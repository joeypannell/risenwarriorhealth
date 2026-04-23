"use client";

import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { STAGES } from "@/lib/constants";
import type { OrderStage } from "@/types";
import { StageColumn } from "./stage-column";
import { OrderCard } from "./order-card";
import { Panel } from "@/components/shell/panel";
import { SectionTitle } from "@/components/shell/section-title";
import { FileDown, Printer, FastForward, type LucideIcon } from "lucide-react";

export function FulfillmentQueue() {
  const orders = useStore((s) => s.orders);
  const advanceOrderStage = useStore((s) => s.advanceOrderStage);
  const bulkAdvance = useStore((s) => s.bulkAdvance);
  const exportTracking = useStore((s) => s.exportTracking);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  const byStage = useMemo(() => {
    const map: Record<OrderStage, typeof orders> = {
      new: [],
      payment_confirmed: [],
      picking: [],
      packed: [],
      shipped: [],
      delivered: [],
    };
    for (const o of orders) map[o.stage].push(o);
    return map;
  }, [orders]);

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === activeId) ?? null,
    [activeId, orders]
  );

  const handleDragStart = (e: DragStartEvent) => {
    setActiveId(e.active.id.toString());
  };

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;
    const overData = over.data.current as { stage?: OrderStage } | undefined;
    const overId = over.id.toString();
    // over could be a column id (stage) or another order id
    let targetStage: OrderStage | null = null;
    if (overData?.stage) targetStage = overData.stage;
    else if (STAGES.includes(overId as OrderStage))
      targetStage = overId as OrderStage;
    else {
      const o = orders.find((x) => x.id === overId);
      targetStage = o ? o.stage : null;
    }
    const sourceId = active.id.toString();
    const source = orders.find((o) => o.id === sourceId);
    if (!source || !targetStage || source.stage === targetStage) return;
    advanceOrderStage(sourceId, targetStage);
  };

  const handleExport = () => {
    const csv = exportTracking();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tracking-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="fulfillment-queue" className="mb-3">
      <SectionTitle
        right={
          <span>
            {orders.filter((o) => o.stage !== "delivered").length} ACTIVE
          </span>
        }
      >
        // FULFILLMENT QUEUE
      </SectionTitle>

      {/* Bulk actions toolbar */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <BulkButton onClick={handleExport} icon={FileDown}>
          EXPORT TRACKING CSV
        </BulkButton>
        <BulkButton onClick={() => window.print()} icon={Printer}>
          PRINT PACKING SLIPS
        </BulkButton>
        <BulkButton
          onClick={() => bulkAdvance("picking", "packed")}
          icon={FastForward}
        >
          MARK ALL PICKING → PACKED
        </BulkButton>
      </div>

      <Panel padding="none" brackets active className="relative">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-6 gap-[1px] bg-border p-[1px]">
            {STAGES.map((s) => (
              <StageColumn key={s} stage={s} orders={byStage[s]} />
            ))}
          </div>
          <DragOverlay dropAnimation={null}>
            {activeOrder ? <OrderCard order={activeOrder} /> : null}
          </DragOverlay>
        </DndContext>
      </Panel>
    </section>
  );
}

function BulkButton({
  onClick,
  children,
  icon: Icon,
}: {
  onClick: () => void;
  children: React.ReactNode;
  icon: LucideIcon;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex items-center gap-2 border border-border bg-surface/60 px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-caps text-text-secondary transition-colors hover:border-data-orange hover:text-data-orange"
    >
      <Icon
        className="h-3 w-3 text-text-dim group-hover:text-data-orange"
        strokeWidth={1.5}
      />
      {children}
    </button>
  );
}
