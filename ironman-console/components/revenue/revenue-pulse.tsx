"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { useStore } from "@/lib/store";
import { Panel } from "@/components/shell/panel";
import { SectionTitle } from "@/components/shell/section-title";
import { formatCurrency, formatCompactCurrency } from "@/lib/utils";

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function RevenuePulse() {
  const orders = useStore((s) => s.orders);

  const { rev90, split90, topSkus, aov30, mtdAov } = useMemo(() => {
    const rev90: Array<{ date: string; revenue: number }> = [];
    const split90: Array<{ date: string; btc: number; card: number }> = [];
    const aov30: Array<{ date: string; aov: number }> = [];
    const now = startOfDay(new Date());
    const dayMap = new Map<
      string,
      { rev: number; btc: number; card: number; count: number }
    >();
    for (const o of orders) {
      const d = startOfDay(new Date(o.createdAt));
      const key = d.toISOString().slice(0, 10);
      const entry = dayMap.get(key) ?? {
        rev: 0,
        btc: 0,
        card: 0,
        count: 0,
      };
      entry.rev += o.total;
      if (o.paymentMethod === "btc") entry.btc += o.total;
      else if (o.paymentMethod === "card") entry.card += o.total;
      entry.count += 1;
      dayMap.set(key, entry);
    }
    for (let i = 89; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const e = dayMap.get(key) ?? { rev: 0, btc: 0, card: 0, count: 0 };
      const label = key.slice(5);
      rev90.push({ date: label, revenue: e.rev });
      split90.push({ date: label, btc: e.btc, card: e.card });
      if (i < 30) {
        aov30.push({ date: label, aov: e.count ? e.rev / e.count : 0 });
      }
    }
    // top SKUs — revenue over last 90d
    const skuRev: Record<string, number> = {};
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - 90);
    for (const o of orders) {
      if (new Date(o.createdAt) < cutoff) continue;
      for (const it of o.items) {
        skuRev[it.sku] = (skuRev[it.sku] ?? 0) + it.qty * it.unitPrice;
      }
    }
    const topSkus = Object.entries(skuRev)
      .map(([sku, revenue]) => ({ sku, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .reverse();
    // MTD aov
    const mStart = new Date();
    mStart.setDate(1);
    mStart.setHours(0, 0, 0, 0);
    const mOrders = orders.filter((o) => new Date(o.createdAt) >= mStart);
    const mtdAov =
      mOrders.length === 0
        ? 0
        : mOrders.reduce((s, o) => s + o.total, 0) / mOrders.length;
    return { rev90, split90, topSkus, aov30, mtdAov };
  }, [orders]);

  return (
    <section className="mb-3">
      <SectionTitle>// REVENUE PULSE</SectionTitle>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Panel title="REVENUE — 90D" padding="md">
          <ChartWrap>
            <LineChart data={rev90} margin={CH_MARGIN}>
              <XAxis {...XAXIS} dataKey="date" />
              <YAxis {...YAXIS} orientation="right" tickFormatter={formatCompactCurrency} />
              <Tooltip
                formatter={(v: number) => formatCurrency(v)}
                cursor={{ stroke: "#FF4500", strokeDasharray: "2 3" }}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#00D9FF"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ChartWrap>
        </Panel>

        <Panel title="BTC vs CARD — 90D" padding="md">
          <ChartWrap>
            <AreaChart data={split90} margin={CH_MARGIN}>
              <XAxis {...XAXIS} dataKey="date" />
              <YAxis {...YAXIS} orientation="right" tickFormatter={formatCompactCurrency} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} cursor={false} />
              <Area
                type="monotone"
                dataKey="card"
                stackId="1"
                stroke="#00D9FF"
                fill="#00D9FF"
                fillOpacity={0.25}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="btc"
                stackId="1"
                stroke="#FF4500"
                fill="#FF4500"
                fillOpacity={0.4}
                isAnimationActive={false}
              />
            </AreaChart>
          </ChartWrap>
        </Panel>

        <Panel title="TOP 5 SKUs — 90D REVENUE" padding="md">
          <ChartWrap>
            <BarChart data={topSkus} layout="vertical" margin={{ top: 4, right: 20, bottom: 4, left: 70 }}>
              <XAxis type="number" {...XAXIS} tickFormatter={formatCompactCurrency} />
              <YAxis
                type="category"
                dataKey="sku"
                {...YAXIS}
                width={70}
                tickLine={false}
              />
              <Tooltip formatter={(v: number) => formatCurrency(v)} cursor={false} />
              <Bar dataKey="revenue" fill="#00D9FF" barSize={14} isAnimationActive={false} />
            </BarChart>
          </ChartWrap>
        </Panel>

        <Panel
          title="AOV — 30D"
          padding="md"
          meta={
            <span>
              MTD AOV:{" "}
              <span className="text-data-cyan">
                {formatCurrency(mtdAov, 0)}
              </span>
            </span>
          }
        >
          <ChartWrap>
            <LineChart data={aov30} margin={CH_MARGIN}>
              <XAxis {...XAXIS} dataKey="date" />
              <YAxis {...YAXIS} orientation="right" tickFormatter={formatCompactCurrency} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} cursor={false} />
              <ReferenceLine
                y={mtdAov}
                stroke="#FF4500"
                strokeDasharray="3 3"
                strokeWidth={1}
              />
              <Line
                type="monotone"
                dataKey="aov"
                stroke="#00D9FF"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ChartWrap>
        </Panel>
      </div>
    </section>
  );
}

const CH_MARGIN = { top: 4, right: 16, bottom: 4, left: 4 };

const XAXIS = {
  axisLine: { stroke: "#1F1F23" },
  tickLine: false,
  stroke: "#5A5A62",
  tick: {
    fill: "#5A5A62",
    fontSize: 9,
    fontFamily: "var(--font-jetbrains), monospace",
  },
  interval: "preserveStartEnd" as const,
  minTickGap: 40,
};

const YAXIS = {
  axisLine: { stroke: "#1F1F23" },
  tickLine: false,
  stroke: "#5A5A62",
  tick: {
    fill: "#5A5A62",
    fontSize: 9,
    fontFamily: "var(--font-jetbrains), monospace",
  },
  width: 48,
};

function ChartWrap({ children }: { children: React.ReactElement }) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer>{children}</ResponsiveContainer>
    </div>
  );
}
