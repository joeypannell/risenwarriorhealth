"use client";

import { useStore } from "@/lib/store";
import { Panel } from "@/components/shell/panel";
import { SectionTitle } from "@/components/shell/section-title";
import { cn, formatTimestamp } from "@/lib/utils";
import {
  AlertOctagon,
  AlertTriangle,
  Info,
  Shield,
  Check,
  X,
  Lock,
} from "lucide-react";
import type { ComplianceFlag, DisclaimerStatus } from "@/types";

const DISCLAIMER_LABELS: Array<{ key: keyof DisclaimerStatus; label: string }> = [
  { key: "ruo", label: "For research use only — on every product page" },
  { key: "notForHuman", label: "Not for human consumption — at checkout" },
  { key: "ageGate", label: "Age verification gate active" },
  { key: "tos", label: "Terms of sale acknowledged checkbox" },
];

export function ComplianceWatchtower() {
  const flags = useStore((s) => s.complianceFlags);
  const ackFlag = useStore((s) => s.ackFlag);
  const disclaimerStatus = useStore((s) => s.disclaimerStatus);
  const setDisclaimer = useStore((s) => s.setDisclaimer);
  const rwhAcked = useStore((s) => s.rwhFirewallAcknowledged);
  const ackRwh = useStore((s) => s.acknowledgeRwhFirewall);

  const active = flags.filter((f) => !f.acknowledged);

  return (
    <aside className="flex w-[320px] flex-shrink-0 flex-col gap-3">
      <SectionTitle
        right={
          <span className="text-data-red">
            {active.length > 0 ? `${active.length} ACTIVE` : "CLEAR"}
          </span>
        }
      >
        // WATCHTOWER
      </SectionTitle>

      {/* RUO disclaimers */}
      <Panel title="RUO DISCLAIMERS" padding="sm">
        <ul className="space-y-1">
          {DISCLAIMER_LABELS.map((d) => (
            <li key={d.key} className="flex items-start gap-2">
              <button
                onClick={() =>
                  setDisclaimer(d.key, !disclaimerStatus[d.key])
                }
                className={cn(
                  "mt-[2px] flex h-3 w-3 flex-shrink-0 items-center justify-center border",
                  disclaimerStatus[d.key]
                    ? "border-data-green bg-data-green/20"
                    : "border-data-red bg-data-red/20"
                )}
              >
                {disclaimerStatus[d.key] ? (
                  <Check
                    className="h-2 w-2 text-data-green"
                    strokeWidth={2}
                  />
                ) : (
                  <X className="h-2 w-2 text-data-red" strokeWidth={2} />
                )}
              </button>
              <span className="font-sans text-[10px] leading-tight text-text-secondary">
                {d.label}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      {/* Active flags */}
      <Panel
        title={`ACTIVE FLAGS (${active.length})`}
        padding="none"
      >
        <div className="max-h-[320px] divide-y divide-border/60 overflow-y-auto">
          {flags.length === 0 && (
            <div className="py-6 text-center font-mono text-[10px] text-text-dim">
              ── NO FLAGS ──
            </div>
          )}
          {flags.map((f) => (
            <FlagRow key={f.id} flag={f} onAck={() => ackFlag(f.id)} />
          ))}
        </div>
      </Panel>

      {/* Firewall status */}
      <Panel title="BRAND FIREWALL" padding="sm">
        <div
          className={cn(
            "border p-2",
            rwhAcked
              ? "border-data-amber/40 bg-data-amber/5"
              : "border-data-red/40 bg-data-red/10 animate-pulse"
          )}
        >
          <div className="flex items-start gap-2">
            <Shield
              className={cn(
                "mt-0.5 h-3 w-3 flex-shrink-0",
                rwhAcked ? "text-data-amber" : "text-data-red"
              )}
              strokeWidth={1.5}
            />
            <div className="flex-1">
              <div className="font-mono text-[10px] text-data-red">
                recon.risenwarriorhealth.com
              </div>
              <div className="mt-1 font-sans text-[10px] leading-tight text-text-secondary">
                BREACH — Warrior Recon calculator must migrate to
                ironmanpeptides.com subdomain.
              </div>
              <button
                onClick={() => ackRwh(!rwhAcked)}
                className="mt-2 border border-border bg-surface px-2 py-0.5 font-sans text-[9px] font-bold uppercase tracking-caps text-text-secondary hover:border-data-orange hover:text-data-orange"
              >
                {rwhAcked ? "UNACK" : "ACKNOWLEDGE"}
              </button>
            </div>
          </div>
        </div>
      </Panel>

      {/* Entity firewall reminders */}
      <Panel title="ENTITY FIREWALL" padding="sm">
        <div className="space-y-2 font-sans text-[10px] leading-tight text-text-secondary">
          <div className="flex gap-2">
            <Lock
              className="mt-0.5 h-3 w-3 flex-shrink-0 text-data-cyan"
              strokeWidth={1.5}
            />
            <div>
              <div className="font-mono text-[10px] text-text-primary">
                Ironman Peptides LLC (NM)
              </div>
              <div className="text-text-dim">
                Anonymous registered agent — active.
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Lock
              className="mt-0.5 h-3 w-3 flex-shrink-0 text-data-cyan"
              strokeWidth={1.5}
            />
            <div>
              <div className="font-mono text-[10px] text-text-primary">
                Payment doctrine
              </div>
              <div className="text-text-dim">
                BTC primary / card secondary — maintain ratio.
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Lock
              className="mt-0.5 h-3 w-3 flex-shrink-0 text-data-cyan"
              strokeWidth={1.5}
            />
            <div>
              <div className="font-mono text-[10px] text-text-primary">
                Brand separation
              </div>
              <div className="text-text-dim">
                No RWH cross-promotion — separate LLC, separate brand.
              </div>
            </div>
          </div>
        </div>
      </Panel>
    </aside>
  );
}

function FlagRow({
  flag,
  onAck,
}: {
  flag: ComplianceFlag;
  onAck: () => void;
}) {
  const cfg = {
    critical: {
      icon: AlertOctagon,
      color: "text-data-red",
      border: "border-l-data-red",
    },
    watch: {
      icon: AlertTriangle,
      color: "text-data-amber",
      border: "border-l-data-amber",
    },
    info: {
      icon: Info,
      color: "text-data-cyan",
      border: "border-l-data-cyan",
    },
  }[flag.severity];
  const Icon = cfg.icon;
  return (
    <div
      className={cn(
        "flex gap-2 border-l-2 p-2 transition-colors",
        cfg.border,
        flag.acknowledged && "opacity-40"
      )}
    >
      <Icon
        className={cn("mt-0.5 h-3 w-3 flex-shrink-0", cfg.color)}
        strokeWidth={1.5}
      />
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <span className="font-sans text-[9px] font-bold uppercase tracking-caps text-text-secondary">
            {flag.type.replace(/_/g, " ")}
          </span>
          <span className="font-mono text-[9px] text-text-dim">
            {formatTimestamp(flag.createdAt).slice(5)}
          </span>
        </div>
        <div className="mt-1 font-sans text-[10px] leading-tight text-text-primary">
          {flag.message}
        </div>
        {!flag.acknowledged && (
          <button
            onClick={onAck}
            className="mt-1 border border-border bg-surface px-2 py-0.5 font-sans text-[9px] font-bold uppercase tracking-caps text-text-dim hover:border-data-orange hover:text-data-orange"
          >
            ACK
          </button>
        )}
      </div>
    </div>
  );
}
