import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

const sizes = {
  1: "text-display",
  2: "text-title",
  3: "text-heading",
} as const;

/**
 * A heading. `level` sets the element; `size` changes the look only when a
 * heading must be smaller or larger than its level (default: same as level).
 */
export const Heading = ({
  level = 2,
  size = level,
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement> & { level?: 1 | 2 | 3; size?: 1 | 2 | 3 }) => {
  const Tag = `h${level}` as const;
  return <Tag className={cn(sizes[size], "text-balance text-dlm-fg", className)} {...props} />;
};

/** The sentence under a heading. */
export const Lede = ({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn("max-w-measure text-pretty text-lede text-dlm-body", className)} {...props} />
);

/** Mono uppercase label. Use sparingly: about one per screen. */
export const Eyebrow = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn("font-mono text-meta uppercase text-dlm-bright", className)}>{children}</p>
);
