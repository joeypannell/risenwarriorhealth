"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Panel } from "@/components/shell/panel";
import { SectionTitle } from "@/components/shell/section-title";
import { cn } from "@/lib/utils";
import { Check, Circle, X } from "lucide-react";
import type { InventoryItem } from "@/types";
import { ReorderModal } from "./reorder-modal";

function daysSupply(it: InventoryItem): number {
  const perDay = it.thirtyDayVelocity / 30;
  if (perDay <= 0) return 999;
  return Math.floor(it.onHand / perDay);
}

function statusFor(it: InventoryItem): "STOCKED" | "LOW" | "CRITICAL" | "OVERSTOCK" {
  const d = daysSupply(it);
  if (d < 7) return "CRITICAL";
  if (d < 14) return "LOW";
  if (d > 120) return "OVERSTOCK";
  return "STOCKED";
}

export function InventoryGrid() {
  const inventory = useStore((s) => s.inventory);
  const [target, setTarget] = useState<InventoryItem | null>(null);

  return (
    <section className="mb-3">
      <SectionTitle
        right={
          <>
            <span>
              CRITICAL:{" "}
              <span className="text-data-red">
                {inventory.filter((i) => statusFor(i) === "CRITICAL").length}
              </span>
            </span>
            <span>
              LOW:{" "}
              <span className="text-data-amber">
                {inventory.filter((i) => statusFor(i) === "LOW").length}
              </span>
            </span>
          </>
        }
      >
        // INVENTORY GRID
      </SectionTitle>
      <Panel padding="none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] table-fixed">
            <thead>
              <tr className="border-b border-border bg-surface-2/40">
                <Th className="w-[110px]">SKU</Th>
                <Th className="w-[200px]">PRODUCT</Th>
                <Th className="w-[110px]">LOT</Th>
                <Th className="w-[90px]">COA</Th>
                <Th className="w-[80px] text-right">ON HAND</Th>
                <Th className="w-[110px] text-right">VELOCITY/30D</Th>
                <Th className="w-[100px] text-right">DAYS SUPPLY</Th>
                <Th className="w-[90px] text-right">THRESHOLD</Th>
                <Th className="w-[100px]">STATUS</Th>
                <Th className="w-[90px]">ACTION</Th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((it) => {
                const days = daysSupply(it);
                const status = statusFor(it);
                return (
                  <tr
                    key={it.sku}
                    className="group relative border-b border-border/60 transition-colors hover:bg-surface-2/50"
                  >
                    <td className="relative px-3 py-2 font-mono text-[11px] tabular-nums text-text-primary">
                      <span className="absolute left-0 top-0 hidden h-full w-[2px] bg-data-orange group-hover:block" />
                      {it.sku}
                    </td>
                    <td className="px-3 py-2 font-sans text-[11px] text-text-secondary">
                      {it.productName}
                    </td>
                    <td className="px-3 py-2 font-mono text-[10px] tabular-nums text-text-dim">
                      {it.currentLot}
                    </td>
                    <td className="px-3 py-2">
                      <CoaBadge status={it.coaStatus} />
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[11px] tabular-nums text-data-cyan">
                      {it.onHand}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[11px] tabular-nums text-text-primary">
                      {it.thirtyDayVelocity}
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2 text-right font-mono text-[11px] tabular-nums",
                        days < 7
                          ? "text-data-red"
                          : days < 14
                            ? "text-data-amber"
                            : "text-text-primary"
                      )}
                    >
                      {days}d
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[11px] tabular-nums text-text-dim">
                      {it.reorderThreshold}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={status} />
                    </td>
                    <td className="px-3 py-2">
                      <button
                        onClick={() => setTarget(it)}
                        className="border border-border bg-surface-2/40 px-2 py-1 font-sans text-[9px] font-bold uppercase tracking-caps text-text-secondary hover:border-data-orange hover:text-data-orange"
                      >
                        REORDER
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      <ReorderModal item={target} onClose={() => setTarget(null)} />
    </section>
  );
}

function Th({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={cn(
        "px-3 py-2 text-left font-sans text-[9px] font-bold uppercase tracking-caps text-text-dim",
        className
      )}
    >
      {children}
    </th>
  );
}

function CoaBadge({ status }: { status: InventoryItem["coaStatus"] }) {
  const cfg = {
    verified: { color: "text-data-green border-data-green/40 bg-data-green/10", icon: Check, label: "VERIFIED" },
    pending: { color: "text-data-amber border-data-amber/40 bg-data-amber/10", icon: Circle, label: "PENDING" },
    missing: { color: "text-data-red border-data-red/40 bg-data-red/10", icon: X, label: "MISSING" },
  }[status];
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border px-1.5 py-[1px] font-mono text-[9px] tracking-caps",
        cfg.color
      )}
    >
      <Icon className="h-2.5 w-2.5" strokeWidth={1.5} />
      {cfg.label}
    </span>
  );
}

function StatusBadge({
  status,
}: {
  status: "STOCKED" | "LOW" | "CRITICAL" | "OVERSTOCK";
}) {
  const cls =
    status === "CRITICAL"
      ? "text-data-red border-data-red/40 animate-pulse"
      : status === "LOW"
        ? "text-data-amber border-data-amber/40"
        : status === "OVERSTOCK"
          ? "text-text-dim border-border"
          : "text-data-green border-data-green/40";
  return (
    <span
      className={cn(
        "inline-block border px-2 py-[1px] font-mono text-[9px] tracking-caps",
        cls
      )}
    >
      {status}
    </span>
  );
}
