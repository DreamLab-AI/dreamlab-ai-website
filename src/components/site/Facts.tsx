import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A band of up to four headline facts: two columns on small screens, one row
 * from 1024px. Children are Fact.
 */
export const FactGrid = ({ children, className }: { children: ReactNode; className?: string }) => (
  <dl
    className={cn(
      "grid grid-cols-2 border-b border-dlm-hairline lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none",
      className,
    )}
  >
    {children}
  </dl>
);

/** A label, a mono figure and an optional note. */
export const Fact = ({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) => (
  <div className="border-t border-dlm-hairline py-6 pr-4 lg:py-8 lg:pr-8">
    <dt className="text-small text-dlm-muted">{label}</dt>
    <dd className="mt-2">
      <span className="block font-mono text-figure tabular-nums text-dlm-fg">{value}</span>
      {note && <span className="mt-1.5 block text-small text-dlm-body">{note}</span>}
    </dd>
  </div>
);

/** A specification list: label left, text right. Children are FactRow. */
export const FactList = ({ children, className }: { children: ReactNode; className?: string }) => (
  <dl className={cn("border-b border-dlm-hairline", className)}>{children}</dl>
);

export const FactRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-6 border-t border-dlm-hairline py-4">
    <dt className="text-small text-dlm-muted">{label}</dt>
    <dd className="text-small text-dlm-fg">{children}</dd>
  </div>
);
