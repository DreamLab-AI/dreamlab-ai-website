/** Every navigation destination, shared by SiteHeader and SiteFooter. */
export interface NavItem {
  label: string;
  to: string;
}

/** The visible desktop navigation. */
export const PRIMARY_NAV: readonly NavItem[] = [
  { label: "Programmes", to: "/programmes" },
  { label: "Agent security", to: "/agent-security" },
  { label: "Co-create", to: "/co-create" },
  { label: "Research", to: "/research" },
  { label: "Team", to: "/team" },
  { label: "Contact", to: "/contact" },
];

/** Reached from the small-screen menu and the footer. */
export const SECONDARY_NAV: readonly NavItem[] = [
  { label: "Ecosystem", to: "/ecosystem" },
  { label: "Free workshops", to: "/workshops" },
  { label: "Testimonials", to: "/testimonials" },
  { label: "Ventures", to: "/ventures" },
];

/** The community forum is a separate app, so SmartLink loads it as a page. */
export const COMMUNITY: NavItem = { label: "Community forum", to: "/community/" };

export const SOCIAL_NAV: readonly NavItem[] = [
  { label: "GitHub", to: "https://github.com/DreamLab-AI" },
  { label: "LinkedIn", to: "https://www.linkedin.com/company/dreamlab-ai-consulting/" },
  { label: "Bluesky", to: "https://bsky.app/profile/thedreamlab.bsky.social" },
];

/** The site's one primary action. It leads to the contact form. */
export const REQUEST_A_CALL: NavItem = { label: "Request a call", to: "/contact" };
