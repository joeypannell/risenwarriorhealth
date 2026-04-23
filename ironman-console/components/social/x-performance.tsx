"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { useStore } from "@/lib/store";
import { Panel } from "@/components/shell/panel";
import { SectionTitle } from "@/components/shell/section-title";
import { AlertOctagon } from "lucide-react";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";

type Mode = "organic" | "paid" | "combined";

export function XPerformance() {
  const rows = useStore((s) => s.xAnalytics);
  const orders = useStore((s) => s.orders);
  const [mode, setMode] = useState<Mode>("combined");

  const { kpis, overlay30, cac, aov } = useMemo(() => {
    const filtered = rows.filter((r) => {
      if (mode === "organic") return r.campaign === "organic" || r.adSpend === 0;
      if (mode === "paid") return r.adSpend > 0;
      return true;
    });
    const last7 = filtered.slice(-7);
    const last30 = filtered.slice(-30);
    const sum7 = last7.reduce(
      (acc, r) => ({
        imp: acc.imp + r.impressions,
        eng: acc.eng + r.engagements,
        clicks: acc.clicks + r.linkClicks,
        ords: acc.ords + r.attributedOrders,
        spend: acc.spend + r.adSpend,
      }),
      { imp: 0, eng: 0, clicks: 0, ords: 0, spend: 0 }
    );
    const spend30 = last30.reduce((s, r) => s + r.adSpend, 0);
    const ord30 = last30.reduce((s, r) => s + r.attributedOrders, 0);
    const cac = ord30 > 0 ? spend30 / ord30 : 0;
    const kpis = {
      impressions: sum7.imp,
      engagementRate: sum7.imp ? (sum7.eng / sum7.imp) * 100 : 0,
      linkClicks: sum7.clicks,
      attributedOrders: sum7.ords,
    };
    const overlay30 = last30.map((r) => ({
      date: r.date.slice(5, 10),
      impressions: r.impressions,
      attributedOrders: r.attributedOrders,
    }));
    // AOV from all orders, last 30d
    const now = Date.now();
    const recent = orders.filter(
      (o) => now - new Date(o.createdAt).getTime() <= 30 * 86_400_000
    );
    const aov = recent.length
      ? recent.reduce((s, o) => s + o.total, 0) / recent.length
      : 0;
    return { kpis, overlay30, cac, aov };
  }, [rows, mode, orders]);

  const cacRatio = aov ? cac / aov : 0;
  const cacState = cacRatio > 0.5 ? "red" : cacRatio > 0.3 ? "amber" : "ok";

  return (
    <section className="mb-3">
      <SectionTitle
        right={
          <div className="flex items-center overflow-hidden border border-border">
            {(["organic", "paid", "combined"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "px-2 py-0.5 font-sans text-[9px] font-bold uppercase tracking-caps transition-colors",
                  mode === m
                    ? "bg-data-orange/20 text-data-orange"
                    : "text-text-dim hover:text-text-secondary"
                )}
              >
                {m}
              </button>
            ))}
          </div>
        }
      >
        // X / SOCIAL PERFORMANCE
      </SectionTitle>
      <Panel padding="none">
        <div className="grid grid-cols-1 gap-[1px] bg-border lg:grid-cols-3">
          {/* KPIs */}
          <div className="bg-surface p-3">
            <div className="grid grid-cols-2 gap-[1px] bg-border">
              <Kpi label="IMPRESSIONS (7D)" value={formatNumber(kpis.impressions)} />
              <Kpi
                label="ENGAGEMENT %"
                value={`${kpis.engagementRate.toFixed(2)}%`}
              />
              <Kpi label="LINK CLICKS" value={formatNumber(kpis.linkClicks)} />
              <Kpi
                label="ATTR. ORDERS"
                value={formatNumber(kpis.attributedOrders)}
              />
            </div>
          </div>

          {/* Sparklines */}
          <div className="relative bg-surface p-3">
            <div className="mb-1 flex items-center justify-between font-mono text-[9px] text-text-dim">
              <span>IMPRESSIONS / ORDERS — 30D</span>
            </div>
            <div className="h-[132px] w-full">
              <ResponsiveContainer>
                <LineChart data={overlay30} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "#5A5A62", fontSize: 9, fontFamily: "var(--font-jetbrains), monospace" }}
                    axisLine={{ stroke: "#1F1F23" }}
                    tickLine={false}
                    minTickGap={40}
                  />
                  <YAxis
                    yAxisId="l"
                    tick={{ fill: "#5A5A62", fontSize: 9 }}
                    axisLine={{ stroke: "#1F1F23" }}
                    tickLine={false}
                    width={30}
                  />
                  <YAxis
                    yAxisId="r"
                    orientation="right"
                    tick={{ fill: "#5A5A62", fontSize: 9 }}
                    axisLine={{ stroke: "#1F1F23" }}
                    tickLine={false}
                    width={28}
                  />
                  <Tooltip cursor={{ stroke: "#FF4500", strokeDasharray: "2 3" }} />
                  <Line
                    yAxisId="l"
                    type="monotone"
                    dataKey="impressions"
                    stroke="#00D9FF"
                    strokeWidth={1.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="r"
                    type="monotone"
                    dataKey="attributedOrders"
                    stroke="#FF4500"
                    strokeWidth={1.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-1 flex gap-3 font-mono text-[9px]">
              <span className="flex items-center gap-1 text-text-dim">
                <span className="inline-block h-[2px] w-3 bg-data-cyan" /> IMPRESSIONS
              </span>
              <span className="flex items-center gap-1 text-text-dim">
                <span className="inline-block h-[2px] w-3 bg-data-orange" /> ATTR. ORDERS
              </span>
            </div>
          </div>

          {/* CAC */}
          <div className="bg-surface p-3">
            <div className="font-sans text-[9px] uppercase tracking-caps text-text-dim">
              CAC — 30D
            </div>
            <div
              className={cn(
                "mt-1 font-mono text-[32px] leading-none tabular-nums",
                cacState === "red" && "text-data-red animate-pulse",
                cacState === "amber" && "text-data-amber",
                cacState === "ok" && "text-data-cyan"
              )}
            >
              {formatCurrency(cac)}
            </div>
            <div className="mt-2 space-y-0.5 font-mono text-[10px] text-text-dim">
              <div className="flex justify-between">
                <span>AOV (30D)</span>
                <span className="tabular-nums text-text-primary">
                  {formatCurrency(aov)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>CAC / AOV</span>
                <span
                  className={cn(
                    "tabular-nums",
                    cacState === "red"
                      ? "text-data-red"
                      : cacState === "amber"
                        ? "text-data-amber"
                        : "text-data-green"
                  )}
                >
                  {(cacRatio * 100).toFixed(1)}%
                </span>
              </div>
            </div>
            {cacState === "red" && (
              <div className="mt-2 flex items-center gap-1 border border-data-red/40 bg-data-red/10 px-2 py-1 font-mono text-[9px] text-data-red">
                <AlertOctagon className="h-3 w-3" strokeWidth={1.5} />
                CAC &gt; 50% OF AOV — REVIEW SPEND
              </div>
            )}
            {cacState === "amber" && (
              <div className="mt-2 border border-data-amber/40 bg-data-amber/10 px-2 py-1 font-mono text-[9px] text-data-amber">
                CAC &gt; 30% OF AOV — WATCH
              </div>
            )}
          </div>
        </div>
      </Panel>
    </section>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface p-2">
      <div className="font-sans text-[9px] uppercase tracking-caps text-text-dim">
        {label}
      </div>
      <div className="mt-1 font-mono text-[16px] tabular-nums text-data-cyan">
        {value}
      </div>
    </div>
  );
}
