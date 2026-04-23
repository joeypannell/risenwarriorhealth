"use client";

import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileCheck, FileX, X, type LucideIcon } from "lucide-react";
import {
  parseOrdersFile,
  parseInventoryFile,
  parseXAnalyticsFile,
  parsePaymentsFile,
} from "@/lib/csv-parser";
import { useStore } from "@/lib/store";
import { Panel } from "@/components/shell/panel";
import { SectionTitle } from "@/components/shell/section-title";
import { cn, formatTimestamp } from "@/lib/utils";
import type { ZodIssue } from "zod";

type ZoneKey = "orders" | "inventory" | "x_analytics" | "payments";

type PreviewState = {
  key: ZoneKey;
  fileName: string;
  valid: unknown[];
  rejected: Array<{ row: Record<string, unknown>; errors: ZodIssue[] }>;
  headers: string[];
};

const ZONE_CONFIG: Record<
  ZoneKey,
  { label: string; fileHint: string; parser: (f: File) => Promise<unknown> }
> = {
  orders: {
    label: "ORDERS",
    fileHint: "orders.csv / xlsx",
    parser: parseOrdersFile,
  },
  inventory: {
    label: "INVENTORY",
    fileHint: "inventory.csv / xlsx",
    parser: parseInventoryFile,
  },
  x_analytics: {
    label: "X ANALYTICS",
    fileHint: "x_analytics.csv / xlsx",
    parser: parseXAnalyticsFile,
  },
  payments: {
    label: "PAYMENT LOG",
    fileHint: "payments.csv / xlsx",
    parser: parsePaymentsFile,
  },
};

export function DataIntakeHub() {
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const ingestionLog = useStore((s) => s.ingestionLog);
  const ingestOrders = useStore((s) => s.ingestOrders);
  const ingestInventory = useStore((s) => s.ingestInventory);
  const ingestXAnalytics = useStore((s) => s.ingestXAnalytics);
  const resetToSeed = useStore((s) => s.resetToSeed);

  const handleCommit = () => {
    if (!preview) return;
    if (preview.key === "orders") {
      ingestOrders(preview.valid as never, preview.fileName);
    } else if (preview.key === "inventory") {
      ingestInventory(preview.valid as never, preview.fileName);
    } else if (preview.key === "x_analytics") {
      ingestXAnalytics(preview.valid as never, preview.fileName);
    }
    setPreview(null);
  };

  return (
    <section className="mb-3">
      <SectionTitle>// DATA INTAKE</SectionTitle>
      <Panel padding="md">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(ZONE_CONFIG) as ZoneKey[]).map((k) => (
            <DropZone
              key={k}
              zoneKey={k}
              onPreview={(p) => setPreview(p)}
            />
          ))}
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between">
            <span className="font-sans text-[10px] font-bold uppercase tracking-caps text-text-dim">
              LAST INGESTION LOG
            </span>
            <button
              onClick={() => {
                if (confirm("Reset all data to seed values? This wipes local storage.")) {
                  resetToSeed();
                }
              }}
              className="border border-border bg-surface-2/40 px-2 py-1 font-sans text-[9px] font-bold uppercase tracking-caps text-text-dim hover:border-data-orange hover:text-data-orange"
            >
              RESET TO SEED
            </button>
          </div>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-border">
                  <Th>TIMESTAMP</Th>
                  <Th>FILE</Th>
                  <Th>TYPE</Th>
                  <Th className="text-right">ADDED</Th>
                  <Th className="text-right">REJECTED</Th>
                </tr>
              </thead>
              <tbody>
                {ingestionLog.slice(0, 10).length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-3 text-center font-mono text-[10px] text-text-dim"
                    >
                      ── NO INGESTIONS YET ──
                    </td>
                  </tr>
                ) : (
                  ingestionLog.slice(0, 10).map((e) => (
                    <tr key={e.id} className="border-b border-border/60">
                      <td className="px-3 py-1 font-mono text-[10px] text-text-dim">
                        {formatTimestamp(e.timestamp)}
                      </td>
                      <td className="px-3 py-1 font-mono text-[10px] text-text-primary">
                        {e.fileName}
                      </td>
                      <td className="px-3 py-1 font-mono text-[10px] text-text-secondary">
                        {e.type}
                      </td>
                      <td className="px-3 py-1 text-right font-mono text-[10px] tabular-nums text-data-green">
                        +{e.added}
                      </td>
                      <td className="px-3 py-1 text-right font-mono text-[10px] tabular-nums text-data-red">
                        {e.rejected > 0 ? `-${e.rejected}` : "0"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Panel>

      {preview && (
        <DiffPreview
          state={preview}
          onClose={() => setPreview(null)}
          onCommit={handleCommit}
        />
      )}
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

function DropZone({
  zoneKey,
  onPreview,
}: {
  zoneKey: ZoneKey;
  onPreview: (p: PreviewState) => void;
}) {
  const cfg = ZONE_CONFIG[zoneKey];
  const [status, setStatus] = useState<{
    fileName: string;
    rows: number;
    rejected: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onDrop = async (files: File[]) => {
    setError(null);
    const file = files[0];
    if (!file) return;
    try {
      const result = (await cfg.parser(file)) as {
        valid: unknown[];
        rejected: Array<{ row: Record<string, unknown>; errors: ZodIssue[] }>;
        headers: string[];
      };
      setStatus({
        fileName: file.name,
        rows: result.valid.length,
        rejected: result.rejected.length,
      });
      onPreview({
        key: zoneKey,
        fileName: file.name,
        valid: result.valid,
        rejected: result.rejected,
        headers: result.headers,
      });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
    },
    multiple: false,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "relative flex h-[160px] cursor-pointer flex-col items-center justify-center border border-dashed p-3 text-center transition-colors",
        isDragActive
          ? "border-data-orange bg-data-orange/5"
          : "border-border hover:border-text-dim"
      )}
    >
      <input {...getInputProps()} />
      <Upload
        className={cn(
          "h-5 w-5",
          isDragActive ? "text-data-orange" : "text-text-dim"
        )}
        strokeWidth={1.5}
      />
      <div className="mt-2 font-sans text-[11px] font-bold uppercase tracking-caps text-text-secondary">
        {cfg.label}
      </div>
      <div className="font-mono text-[9px] text-text-dim">{cfg.fileHint}</div>
      {status && (
        <div className="mt-2 font-mono text-[9px] text-text-primary">
          <div className="truncate">{status.fileName}</div>
          <div className="text-data-green">
            {status.rows} rows OK
            {status.rejected > 0 && (
              <span className="ml-2 text-data-red">
                {status.rejected} REJECTED
              </span>
            )}
          </div>
        </div>
      )}
      {error && (
        <div className="mt-1 font-mono text-[9px] text-data-red">{error}</div>
      )}
    </div>
  );
}

function DiffPreview({
  state,
  onClose,
  onCommit,
}: {
  state: PreviewState;
  onClose: () => void;
  onCommit: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-[900px] max-w-[95vw] border border-border-accent bg-surface corner-brackets"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="corner-tr" aria-hidden />
        <span className="corner-bl" aria-hidden />
        <div className="flex items-center justify-between border-b border-border px-4 py-2">
          <span className="font-sans text-[11px] font-bold uppercase tracking-caps text-text-secondary">
            // DIFF PREVIEW — {state.key.toUpperCase()} — {state.fileName}
          </span>
          <button
            onClick={onClose}
            className="text-text-dim hover:text-data-orange"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-0 border-b border-border font-mono text-[10px]">
          <Stat
            icon={FileCheck}
            label="VALID ROWS"
            value={state.valid.length}
            color="text-data-green"
          />
          <Stat
            icon={FileX}
            label="REJECTED"
            value={state.rejected.length}
            color="text-data-red"
            bordered
          />
          <Stat
            icon={Upload}
            label="HEADERS"
            value={state.headers.length}
            color="text-data-cyan"
            bordered
          />
        </div>

        <div className="max-h-[400px] overflow-auto">
          {state.rejected.length > 0 && (
            <div className="border-b border-border p-3">
              <div className="mb-2 font-sans text-[10px] font-bold uppercase tracking-caps text-data-red">
                REJECTED ROWS ({state.rejected.length})
              </div>
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="px-2 py-1 text-left font-sans text-[9px] uppercase tracking-caps text-text-dim">
                      ROW
                    </th>
                    <th className="px-2 py-1 text-left font-sans text-[9px] uppercase tracking-caps text-text-dim">
                      FIELD
                    </th>
                    <th className="px-2 py-1 text-left font-sans text-[9px] uppercase tracking-caps text-text-dim">
                      ERROR
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {state.rejected.slice(0, 20).flatMap((r, idx) =>
                    r.errors.map((err, j) => (
                      <tr
                        key={`${idx}-${j}`}
                        className="border-t border-border/60"
                      >
                        <td className="px-2 py-1 font-mono text-[10px] text-text-dim">
                          {idx + 1}
                        </td>
                        <td className="px-2 py-1 font-mono text-[10px] text-data-amber">
                          {err.path.join(".") || "—"}
                        </td>
                        <td className="px-2 py-1 font-mono text-[10px] text-data-red">
                          {err.message}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
          <div className="p-3">
            <div className="mb-2 font-sans text-[10px] font-bold uppercase tracking-caps text-data-green">
              VALID PREVIEW ({Math.min(10, state.valid.length)} of {state.valid.length})
            </div>
            <pre className="max-h-[220px] overflow-auto border border-border bg-bg/40 p-2 font-mono text-[10px] leading-relaxed text-text-primary">
              {JSON.stringify(state.valid.slice(0, 10), null, 2)}
            </pre>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-2">
          <span className="font-mono text-[9px] text-text-dim">
            {state.rejected.length > 0
              ? `${state.rejected.length} INVALID ROWS WILL BE EXCLUDED`
              : "ALL ROWS PASS VALIDATION"}
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="border border-border px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-caps text-text-dim hover:text-text-secondary"
            >
              CANCEL
            </button>
            <button
              onClick={onCommit}
              disabled={state.valid.length === 0}
              className="border border-data-orange bg-data-orange/10 px-3 py-1.5 font-sans text-[10px] font-bold uppercase tracking-caps text-data-orange hover:bg-data-orange/20 disabled:opacity-40"
            >
              &gt; COMMIT {state.valid.length} ROWS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  color,
  bordered,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  color: string;
  bordered?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-4 py-3",
        bordered && "border-l border-border"
      )}
    >
      <Icon className={cn("h-4 w-4", color)} strokeWidth={1.5} />
      <div>
        <div className="font-sans text-[9px] uppercase tracking-caps text-text-dim">
          {label}
        </div>
        <div className={cn("font-mono text-[16px] tabular-nums", color)}>
          {value}
        </div>
      </div>
    </div>
  );
}
