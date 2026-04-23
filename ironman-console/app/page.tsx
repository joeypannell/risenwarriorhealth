"use client";

import { useEffect, useState } from "react";
import { CommandHeader } from "@/components/shell/command-header";
import { FulfillmentQueue } from "@/components/fulfillment/fulfillment-queue";
import { IntakePanel } from "@/components/intake/intake-panel";
import { InventoryGrid } from "@/components/inventory/inventory-grid";
import { RevenuePulse } from "@/components/revenue/revenue-pulse";
import { XPerformance } from "@/components/social/x-performance";
import { ComplianceWatchtower } from "@/components/compliance/compliance-watchtower";
import { DataIntakeHub } from "@/components/data/data-intake-hub";
import { useStore } from "@/lib/store";

export default function DashboardPage() {
  const hydrated = useStore((s) => s.hydrated);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="font-mono text-[11px] text-text-dim">
          BOOTSTRAPPING CONSOLE…
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <CommandHeader />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-4 py-3">
        <div className="grid grid-cols-12 gap-3">
          <div className="col-span-12 xl:col-span-9">
            <FulfillmentQueue />
            <IntakePanel />
            <InventoryGrid />
            <RevenuePulse />
            <XPerformance />
            <DataIntakeHub />
          </div>
          <div className="col-span-12 xl:col-span-3">
            <div className="xl:sticky xl:top-[72px]">
              <ComplianceWatchtower />
            </div>
          </div>
        </div>
      </main>
      <footer className="border-t border-border bg-surface/60 px-4 py-2">
        <div className="mx-auto flex max-w-[1920px] items-center justify-between font-mono text-[9px] text-text-dim">
          <span>
            IRONMAN PEPTIDES // RUO // CLIENT-SIDE CONSOLE v1.0
          </span>
          <span>
            {hydrated ? "STORE: HYDRATED" : "STORE: INITIALIZING"}
          </span>
        </div>
      </footer>
    </div>
  );
}
