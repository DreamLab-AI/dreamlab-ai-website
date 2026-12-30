import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface QuoteProps {
  /** The words exactly as given. Quotation marks are added here. */
  children: ReactNode;
  name: string;
  /** Role, source, date. */
  detail?: string;
  className?: string;
}

/** A pull quote with its attribution. */
export const Quote = ({ children, name, detail, className }: QuoteProps) => (
  <figure className={cn("max-w-3xl", className)}>
    <blockquote className="text-pretty text-lede text-dlm-fg">“{children}”</blockquote>
    <figcaption className="mt-5 text-small text-dlm-muted">
      <span className="font-medium text-dlm-fg">{name}</span>
      {detail && <span className="block">{detail}</span>}
    </figcaption>
  </figure>
);
