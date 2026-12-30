import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { SmartLink } from "./SmartLink";

/** A list drawn with hairlines instead of cards. Children are RuledRow. */
export const RuledList = ({ children, className }: { children: ReactNode; className?: string }) => (
  <ul className={cn("border-b border-dlm-hairline", className)}>{children}</ul>
);

export interface RuledRowProps {
  title: ReactNode;
  /** Short mono facts: dates, length, price. Right column from 768px. */
  meta?: ReactNode;
  /** Description. */
  children?: ReactNode;
  /** Makes the whole row a link. Do not put other links in a linked row. */
  to?: string;
  /** Anchor id, offset for the sticky header. */
  id?: string;
  /** "h3" by default; "p" where the rows are data rather than sections. */
  as?: "h3" | "h4" | "p";
}

/** One row: title and description on the left, mono meta on the right. */
export const RuledRow = ({ title, meta, children, to, id, as: Title = "h3" }: RuledRowProps) => (
  <li
    id={id}
    className="group relative grid gap-y-3 border-t border-dlm-hairline py-6 md:grid-cols-[minmax(0,1fr)_13.5rem] md:gap-x-10 md:py-7"
  >
    <div>
      <Title className="text-heading text-dlm-fg">
        {to ? (
          <SmartLink
            to={to}
            className="transition-colors after:absolute after:inset-0 group-hover:text-dlm-bright"
          >
            {title}
            <ArrowRight
              className="ml-2 inline h-4 w-4 align-baseline text-dlm-bright transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </SmartLink>
        ) : (
          title
        )}
      </Title>
      {children && (
        <div className="mt-2 max-w-measure text-pretty text-read text-dlm-body">{children}</div>
      )}
    </div>
    {meta && (
      <div className="font-mono text-[0.8125rem] leading-6 text-dlm-muted md:pt-1">{meta}</div>
    )}
  </li>
);
