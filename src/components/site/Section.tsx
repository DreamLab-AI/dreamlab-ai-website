import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./Type";

/** The page frame: centred, 84rem wide, with the site gutters. */
export const Container = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("mx-auto w-full max-w-site px-gutter", className)} {...props} />
);

export interface SectionProps extends HTMLAttributes<HTMLElement> {
  /** Optional mono label above the section. */
  eyebrow?: string;
  /**
   * Left column from 1024px (4 of 12, sticky beside long content), stacked
   * above `children` below that. Usually the Heading and a short text.
   * Without it, `children` get the full width.
   */
  side?: ReactNode;
}

/**
 * A page section with the standard rhythm and a hairline above it. Name it by
 * passing `aria-labelledby` with the id of its Heading.
 */
export const Section = ({ eyebrow, side, className, children, ...props }: SectionProps) => (
  <section className={className} {...props}>
    <Container>
      <div className="border-t border-dlm-hairline py-section">
        {eyebrow && <Eyebrow className="mb-6">{eyebrow}</Eyebrow>}
        {side ? (
          <div className="grid gap-y-stack lg:grid-cols-12 lg:gap-x-12">
            <div className="lg:sticky lg:top-[calc(var(--dlm-header-h)+2.5rem)] lg:col-span-4 lg:self-start">
              {side}
            </div>
            <div className="min-w-0 lg:col-span-8">{children}</div>
          </div>
        ) : (
          children
        )}
      </div>
    </Container>
  </section>
);
