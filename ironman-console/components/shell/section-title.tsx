import { cn } from "@/lib/utils";
import { ReactNode } from "react";

type SectionTitleProps = {
  children: ReactNode;
  right?: ReactNode;
  className?: string;
};

export function SectionTitle({ children, right, className }: SectionTitleProps) {
  return (
    <div className={cn("flex items-center gap-3 mb-3", className)}>
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-none bg-data-orange" aria-hidden />
        <h2 className="font-sans text-[11px] font-bold uppercase tracking-caps text-text-primary">
          {children}
        </h2>
      </div>
      <div className="h-px flex-1 bg-border" />
      {right && (
        <div className="flex items-center gap-2 font-mono text-[10px] text-text-dim">
          {right}
        </div>
      )}
    </div>
  );
}
