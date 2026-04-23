"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { cn, formatCurrency, pad2 } from "@/lib/utils";
import { Bitcoin, CreditCard } from "lucide-react";

function useNowCst() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function cstParts(d: Date | null) {
  if (!d) return { time: "--:--:--", date: "----" };
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const time = fmt.format(d).replace(/^24/, "00");
  const dateFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [m, day, y] = dateFmt.format(d).split("/");
  return { time, date: `${y}-${m}-${day}` };
}

export function CommandHeader() {
  const now = useNowCst();
  const { time, date } = cstParts(now);
  const orders = useStore((s) => s.orders);
  const ingestionLog = useStore((s) => s.ingestionLog);

  const metrics = useMemo(() => {
    const nowMs = Date.now();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const startOfYear = new Date();
    startOfYear.setMonth(0, 1);
    startOfYear.setHours(0, 0, 0, 0);

    let today = 0,
      mtd = 0,
      ytd = 0,
      btcMtd = 0,
      cardMtd = 0,
      active = 0;
    for (const o of orders) {
      const t = new Date(o.createdAt).getTime();
      if (t >= startOfDay.getTime()) today += o.total;
      if (t >= startOfMonth.getTime()) {
        mtd += o.total;
        if (o.paymentMethod === "btc") btcMtd += o.total;
        else if (o.paymentMethod === "card") cardMtd += o.total;
      }
      if (t >= startOfYear.getTime()) ytd += o.total;
      if (o.stage !== "delivered") active += 1;
    }
    const mixTotal = btcMtd + cardMtd || 1;
    return {
      today,
      mtd,
      ytd,
      btcPct: (btcMtd / mixTotal) * 100,
      cardPct: (cardMtd / mixTotal) * 100,
      active,
    };
  }, [orders]);

  // System status — degraded if the last ingestion was >72h ago AND there has been at least one
  const stale = useMemo(() => {
    if (!ingestionLog.length) return false;
    const last = new Date(ingestionLog[0].timestamp).getTime();
    return Date.now() - last > 72 * 36e5;
  }, [ingestionLog]);

  const activeOrdersScroll = () => {
    const el = document.getElementById("fulfillment-queue");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header className="scanline sticky top-0 z-40 flex h-14 items-center border-b border-border bg-bg/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1920px] items-center gap-6 px-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-6 w-6 items-center justify-center border border-border-accent">
            <span className="font-mono text-[10px] font-bold text-data-orange">
              IP
            </span>
          </div>
          <span className="font-sans text-[12px] font-bold uppercase tracking-caps text-text-secondary">
            IRONMAN <span className="text-data-orange">//</span> COMMAND
          </span>
        </div>

        {/* Clock */}
        <div className="flex flex-col leading-none">
          <span className="font-sans text-[9px] uppercase tracking-caps text-text-dim">
            CULLMAN AL — CST
          </span>
          <span className="font-mono text-[14px] tabular-nums text-text-primary">
            {time}
          </span>
          <span className="font-mono text-[9px] tabular-nums text-text-dim">
            {date}
          </span>
        </div>

        {/* Revenue tickers */}
        <div className="ml-4 flex items-center gap-0 border border-border">
          <TickerCell label="TODAY" value={formatCurrency(metrics.today, 0)} />
          <TickerCell
            label="MTD"
            value={formatCurrency(metrics.mtd, 0)}
            bordered
          />
          <TickerCell
            label="YTD"
            value={formatCurrency(metrics.ytd, 0)}
            bordered
          />
        </div>

        {/* Payment mix */}
        <div className="flex flex-col gap-1">
          <span className="font-sans text-[9px] uppercase tracking-caps text-text-dim">
            PAYMENT MIX — MTD
          </span>
          <div className="flex h-4 w-[140px] overflow-hidden border border-border">
            <div
              className="flex items-center justify-start bg-data-orange/70 pl-1"
              style={{ width: `${metrics.btcPct}%` }}
              title={`BTC ${metrics.btcPct.toFixed(1)}%`}
            >
              <Bitcoin className="h-2.5 w-2.5 text-bg" strokeWidth={1.5} />
            </div>
            <div
              className="flex items-center justify-end bg-data-cyan/60 pr-1"
              style={{ width: `${metrics.cardPct}%` }}
              title={`CARD ${metrics.cardPct.toFixed(1)}%`}
            >
              <CreditCard className="h-2.5 w-2.5 text-bg" strokeWidth={1.5} />
            </div>
          </div>
          <div className="flex justify-between font-mono text-[9px] tabular-nums text-text-dim">
            <span>BTC {metrics.btcPct.toFixed(0)}%</span>
            <span>CARD {metrics.cardPct.toFixed(0)}%</span>
          </div>
        </div>

        <div className="flex-1" />

        {/* Active orders */}
        <button
          onClick={activeOrdersScroll}
          className="flex items-center gap-2 border border-border px-3 py-1.5 hover:border-data-orange transition-colors"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-dot-pulse rounded-full bg-data-cyan" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-data-cyan" />
          </span>
          <span className="font-sans text-[10px] uppercase tracking-caps text-text-secondary">
            ACTIVE
          </span>
          <span className="font-mono text-[13px] tabular-nums text-data-cyan">
            {metrics.active.toString().padStart(3, "0")}
          </span>
        </button>

        {/* System status */}
        <div className="flex items-center gap-2 border border-border px-3 py-1.5">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              stale ? "bg-data-red animate-pulse" : "bg-data-green"
            )}
          />
          <span className="font-sans text-[10px] uppercase tracking-caps text-text-secondary">
            {stale ? "DEGRADED" : "OPERATIONAL"}
          </span>
        </div>
      </div>
    </header>
  );
}

function TickerCell({
  label,
  value,
  bordered,
}: {
  label: string;
  value: string;
  bordered?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col px-3 py-1 leading-none",
        bordered && "border-l border-border"
      )}
    >
      <span className="font-sans text-[9px] uppercase tracking-caps text-text-dim">
        {label}
      </span>
      <span className="font-mono text-[14px] tabular-nums text-data-cyan">
        {value}
      </span>
    </div>
  );
}
