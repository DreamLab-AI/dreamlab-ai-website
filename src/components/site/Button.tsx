import type { ButtonHTMLAttributes } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { SmartLink, type SmartLinkProps } from "./SmartLink";

type Variant = "primary" | "secondary";

const base =
  "inline-flex min-h-12 items-center justify-center rounded-control px-6 text-small font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-dlm-action text-dlm-ink hover:bg-dlm-bright",
  secondary: "border border-dlm-hairline2 text-dlm-fg hover:border-dlm-fg",
};

/** A form or in-page action. One primary per view; secondary is an outline. */
export const Button = ({
  variant = "primary",
  type = "button",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) => (
  <button type={type} className={cn(base, variants[variant], className)} {...props} />
);

/** The same button as a link. `to` takes a route, URL or mailto:. */
export const ButtonLink = ({
  variant = "primary",
  className,
  ...props
}: SmartLinkProps & { variant?: Variant }) => (
  <SmartLink className={cn(base, variants[variant], className)} {...props} />
);

/** The quiet standalone action: cyan text and an arrow, with a 44px target. */
export const TextLink = ({ className, children, ...props }: SmartLinkProps) => (
  <SmartLink
    className={cn(
      "group inline-flex min-h-11 items-center gap-2 text-small font-medium text-dlm-bright underline-offset-4 hover:underline",
      className,
    )}
    {...props}
  >
    {children}
    <ArrowRight
      className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
      aria-hidden="true"
    />
  </SmartLink>
);
