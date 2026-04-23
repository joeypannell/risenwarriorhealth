"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useStore } from "@/lib/store";
import { Panel } from "@/components/shell/panel";
import { SectionTitle } from "@/components/shell/section-title";
import { formatCurrency, hoursSince } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";

const COLORS = {
  btc: "#FF4500",
  card: "#00D9FF",
  other: "#8A8A92",
};

export function IntakePanel() {
  const orders = useStore((s) => s.orders);

  const { hourly, todayCount, yesterdayCount, revMix, total24, geo, intl, topStates } =
    useMemo(() => {
      const now = Date.now();
      const last24 = orders.filter((o) => hoursSince(o.createdAt) <= 24);
      const prev24 = orders.filter(
        (o) => hoursSince(o.createdAt) > 24 && hoursSince(o.createdAt) <= 48
      );
      const hourly = Array.from({ length: 24 }, (_, i) => ({
        h: 23 - i,
        c: 0,
      })).reverse();
      for (const o of last24) {
        const h = Math.floor(hoursSince(o.createdAt));
        const idx = 23 - h;
        if (idx >= 0 && idx < 24) hourly[idx].c += 1;
      }
      const mix = { btc: 0, card: 0, other: 0 };
      let total = 0;
      for (const o of last24) {
        total += o.total;
        mix[o.paymentMethod] += o.total;
      }
      const revMix = [
        { name: "BTC", value: mix.btc, fill: COLORS.btc },
        { name: "CARD", value: mix.card, fill: COLORS.card },
        { name: "OTHER", value: mix.other, fill: COLORS.other },
      ];

      const stateCounts: Record<string, number> = {};
      let intl = 0;
      const intlList: Array<{ id: string; country: string }> = [];
      for (const o of last24) {
        if (o.shippingCountry === "US") {
          stateCounts[o.shippingState] =
            (stateCounts[o.shippingState] ?? 0) + 1;
        } else {
          intl += 1;
          intlList.push({ id: o.id, country: o.shippingCountry });
        }
      }
      const topStates = Object.entries(stateCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      return {
        hourly,
        todayCount: last24.length,
        yesterdayCount: prev24.length,
        revMix,
        total24: total,
        geo: stateCounts,
        intl: intlList,
        topStates,
      };
    }, [orders]);

  const delta = todayCount - yesterdayCount;

  return (
    <section className="mb-3">
      <SectionTitle>// TODAY&apos;S INTAKE</SectionTitle>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* A. Orders */}
        <Panel title="ORDERS — 24H" padding="md">
          <div className="flex items-end justify-between">
            <div className="font-mono text-[32px] leading-none tabular-nums text-data-cyan">
              {todayCount.toString().padStart(2, "0")}
            </div>
            <div className="text-right font-mono text-[10px] leading-tight">
              <div className="text-text-dim">vs YESTERDAY</div>
              <div
                className={
                  delta >= 0 ? "text-data-green" : "text-data-red"
                }
              >
                {delta >= 0 ? "+" : ""}
                {delta}
              </div>
            </div>
          </div>
          <div className="mt-3 h-14">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hourly}>
                <XAxis dataKey="h" hide />
                <YAxis hide />
                <Line
                  type="monotone"
                  dataKey="c"
                  stroke="#00D9FF"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 flex justify-between font-mono text-[9px] tabular-nums text-text-dim">
            <span>−24H</span>
            <span>NOW</span>
          </div>
        </Panel>

        {/* B. Revenue */}
        <Panel title="REVENUE — 24H" padding="md">
          <div className="flex items-center gap-4">
            <div className="relative h-[120px] w-[120px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={revMix}
                    innerRadius={40}
                    outerRadius={56}
                    paddingAngle={2}
                    dataKey="value"
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {revMix.map((e, i) => (
                      <Cell key={i} fill={e.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => formatCurrency(v)}
                    cursor={false}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="font-sans text-[9px] uppercase tracking-caps text-text-dim">
                    TOTAL
                  </div>
                  <div className="font-mono text-[13px] tabular-nums text-data-cyan">
                    {formatCurrency(total24, 0)}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex-1 space-y-1">
              {revMix.map((r) => {
                const pct = total24 ? (r.value / total24) * 100 : 0;
                return (
                  <div
                    key={r.name}
                    className="flex items-center justify-between border-b border-border/60 py-1 font-mono text-[10px]"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-2 w-2"
                        style={{ background: r.fill }}
                      />
                      <span className="text-text-secondary">{r.name}</span>
                    </span>
                    <span className="tabular-nums text-data-cyan">
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </Panel>

        {/* C. Geo */}
        <Panel title="GEO DISTRIBUTION — 24H" padding="md">
          <GeoHeatmap stateCounts={geo} />
          <div className="mt-3 space-y-1">
            {topStates.length === 0 ? (
              <div className="py-2 text-center font-mono text-[10px] text-text-dim">
                ── NO DOMESTIC ORDERS ──
              </div>
            ) : (
              topStates.map(([state, count]) => (
                <div
                  key={state}
                  className="flex items-center justify-between font-mono text-[10px]"
                >
                  <span className="text-text-secondary">{state}</span>
                  <span className="tabular-nums text-data-cyan">
                    {count} ORD
                  </span>
                </div>
              ))
            )}
            {intl.length > 0 && (
              <div className="mt-2 flex animate-pulse items-center justify-between border border-data-red/40 bg-data-red/10 px-2 py-1 font-mono text-[10px] text-data-red">
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-3 w-3" strokeWidth={1.5} />
                  INTL: {intl.length} ORDER{intl.length !== 1 && "S"}
                </span>
                <span>
                  {Array.from(new Set(intl.map((i) => i.country))).join(", ")}
                </span>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </section>
  );
}

// Simplified US outline with heat overlay — each state is a rect proxy on a grid map.
// The rendering is abstract — that matches the tactical aesthetic without shipping topojson.
function GeoHeatmap({ stateCounts }: { stateCounts: Record<string, number> }) {
  const max = Math.max(1, ...Object.values(stateCounts));
  // grid layout — approximate US positions (col, row) for the 48 contiguous + AK HI
  const grid: Array<[string, number, number]> = [
    ["WA", 0, 0], ["MT", 1, 0], ["ND", 2, 0], ["MN", 3, 0], ["WI", 4, 0],
    ["MI", 5, 0], ["NY", 7, 0], ["VT", 8, 0], ["NH", 9, 0], ["ME", 10, 0],
    ["OR", 0, 1], ["ID", 1, 1], ["SD", 2, 1], ["IA", 3, 1], ["IL", 4, 1],
    ["IN", 5, 1], ["OH", 6, 1], ["PA", 7, 1], ["NJ", 8, 1], ["CT", 9, 1], ["RI", 10, 1],
    ["CA", 0, 2], ["NV", 1, 2], ["WY", 2, 2], ["NE", 3, 2], ["MO", 4, 2],
    ["KY", 5, 2], ["WV", 6, 2], ["VA", 7, 2], ["MD", 8, 2], ["DE", 9, 2],
    ["AZ", 1, 3], ["UT", 2, 3], ["CO", 3, 3], ["KS", 4, 3], ["AR", 5, 3],
    ["TN", 6, 3], ["NC", 7, 3],
    ["NM", 2, 4], ["OK", 4, 4], ["LA", 5, 4], ["MS", 6, 4], ["AL", 7, 4], ["GA", 8, 4], ["SC", 8, 3],
    ["TX", 3, 5], ["FL", 8, 5],
    ["AK", 0, 5], ["HI", 1, 5],
  ];
  const cell = 18;
  const gap = 2;
  const cols = 11;
  const rows = 6;
  return (
    <div className="relative">
      <svg
        width="100%"
        viewBox={`0 0 ${cols * (cell + gap)} ${rows * (cell + gap)}`}
        className="h-auto"
      >
        {grid.map(([state, c, r]) => {
          const count = stateCounts[state] ?? 0;
          const t = count / max; // 0..1
          const fill = count
            ? `rgba(0, 217, 255, ${0.25 + t * 0.55})`
            : "#17171A";
          const stroke = count ? "#FF4500" : "#1F1F23";
          return (
            <g key={state}>
              <rect
                x={c * (cell + gap)}
                y={r * (cell + gap)}
                width={cell}
                height={cell}
                fill={fill}
                stroke={stroke}
                strokeWidth={count ? 0.5 : 0.5}
              />
              <text
                x={c * (cell + gap) + cell / 2}
                y={r * (cell + gap) + cell / 2 + 3}
                textAnchor="middle"
                fontSize={7}
                fontFamily="var(--font-jetbrains), monospace"
                fill={count ? "#0A0A0B" : "#5A5A62"}
              >
                {state}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
