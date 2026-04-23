import { cn } from "@/lib/utils";
import { ReactNode } from "react";

type PanelProps = {
  children: ReactNode;
  className?: string;
  active?: boolean;
  brackets?: boolean;
  padding?: "none" | "sm" | "md";
  title?: string;
  meta?: ReactNode;
};

export function Panel({
  children,
  className,
  active = false,
  brackets = false,
  padding = "md",
  title,
  meta,
}: PanelProps) {
  const padClass =
    padding === "none" ? "" : padding === "sm" ? "p-3" : "p-4";
  return (
    <div
      className={cn(
        "relative border border-border bg-surface/80 backdrop-blur-sm",
        brackets && "corner-brackets",
        className
      )}
    >
      {active && (
        <div className="absolute left-0 right-0 top-0 h-[2px] bg-data-orange" />
      )}
      {brackets && (
        <>
          <span className="corner-tr" aria-hidden />
          <span className="corner-bl" aria-hidden />
        </>
      )}
      {(title || meta) && (
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          {title && (
            <span className="font-sans text-[11px] font-semibold uppercase tracking-caps text-text-secondary">
              {title}
            </span>
          )}
          {meta && (
            <div className="flex items-center gap-2 font-mono text-[10px] text-text-dim">
              {meta}
            </div>
          )}
        </div>
      )}
      <div className={padClass}>{children}</div>
    </div>
  );
}
