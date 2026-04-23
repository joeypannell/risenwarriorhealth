"use client";

import { useEffect, useState } from "react";
import type { InventoryItem } from "@/types";
import { X, Copy, Check } from "lucide-react";

type Props = {
  item: InventoryItem | null;
  onClose: () => void;
};

export function ReorderModal({ item, onClose }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (item) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  const suggestedQty = Math.max(
    item.reorderThreshold,
    Math.ceil(item.thirtyDayVelocity * 3)
  );
  const estCost = (suggestedQty * item.costPerUnit).toFixed(2);

  const template = `Lyla —

Ready to submit a reorder for the following:

SKU:         ${item.sku}
Product:     ${item.productName}
Quantity:    ${suggestedQty} units  (~90-day supply at current velocity)
Last Lot:    ${item.currentLot}
Est. Cost:   $${estCost} @ $${item.costPerUnit.toFixed(2)}/unit

Please confirm availability, lead time, and current lot # + CoA source. Wire funds on confirmation.

— Ironman Peptides`;

  const copy = async () => {
    await navigator.clipboard.writeText(template);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-[560px] border border-border-accent bg-surface corner-brackets"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="corner-tr" aria-hidden />
        <span className="corner-bl" aria-hidden />
        <div className="flex items-center justify-between border-b border-border px-4 py-2">
          <span className="font-sans text-[11px] font-bold uppercase tracking-caps text-text-secondary">
            // REORDER DRAFT — HM PEPTIDE
          </span>
          <button
            onClick={onClose}
            className="text-text-dim hover:text-data-orange"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
        <div className="grid grid-cols-4 gap-0 border-b border-border font-mono text-[10px]">
          <Detail label="SKU" value={item.sku} />
          <Detail
            label="ON HAND"
            value={item.onHand.toString()}
            cyan
          />
          <Detail
            label="VELOCITY/30D"
            value={item.thirtyDayVelocity.toString()}
          />
          <Detail label="SUGGESTED" value={suggestedQty.toString()} cyan />
        </div>
        <pre className="max-h-[320px] overflow-auto whitespace-pre-wrap bg-bg/40 p-4 font-mono text-[11px] leading-relaxed text-text-primary">
          {template}
        </pre>
        <div className="flex items-center justify-between border-t border-border px-4 py-2">
          <span className="font-mono text-[9px] text-text-dim">
            THIS IS A DRAFT. NOT TRANSMITTED. LOG MANUALLY AFTER SEND.
          </span>
          <button
            onClick={copy}
            className="flex items-center gap-2 border border-border bg-surface-2 px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-caps text-text-secondary hover:border-data-orange hover:text-data-orange"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-data-green" strokeWidth={1.5} />
                <span className="text-data-green">COPIED</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" strokeWidth={1.5} />
                COPY TO CLIPBOARD
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
  cyan,
}: {
  label: string;
  value: string;
  cyan?: boolean;
}) {
  return (
    <div className="border-r border-border px-3 py-2 last:border-r-0">
      <div className="font-sans text-[9px] uppercase tracking-caps text-text-dim">
        {label}
      </div>
      <div
        className={`mt-1 font-mono tabular-nums ${cyan ? "text-data-cyan" : "text-text-primary"}`}
      >
        {value}
      </div>
    </div>
  );
}
