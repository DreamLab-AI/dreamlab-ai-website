import { forwardRef, type AnchorHTMLAttributes } from "react";
import { Link } from "@/components/SlashLink";

export interface SmartLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  /** A route ("/team"), an in-page anchor ("#faq"), a URL, or a mailto: link. */
  to: string;
}

const leavesTheApp = (to: string) => /^([a-z][a-z\d+.-]*:|\/community(\/|$))/i.test(to);

/**
 * One link for every destination: router navigation for site routes, a plain
 * <a> for other sites, mail and the community forum. ButtonLink, TextLink and
 * RuledRow are built on it; use it directly for links inside sentences.
 */
export const SmartLink = forwardRef<HTMLAnchorElement, SmartLinkProps>(function SmartLink(
  { to, ...props },
  ref,
) {
  return leavesTheApp(to) ? <a ref={ref} href={to} {...props} /> : <Link ref={ref} to={to} {...props} />;
});
