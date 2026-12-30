import { useRef, type ReactNode } from "react";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { useScrollOnNavigate } from "./useScrollOnNavigate";

/**
 * The shell of every page: header, one <main id="main-content">, footer.
 *
 * - The skip link lives in index.html so it works before the app has loaded;
 *   it targets the main region rendered here.
 * - The chat button is mounted once in App.tsx. A page that still needs
 *   MobileActionBar renders it among its children; the chat button moves up.
 * - The header is sticky and takes its own space: do not pad for it.
 * - `dl-site` switches on the token palette and in-text link rules in
 *   src/styles/design-tokens.css.
 */
export const SiteLayout = ({ children }: { children: ReactNode }) => {
  const main = useRef<HTMLElement>(null);
  useScrollOnNavigate(main);
  return (
    <div className="dl-site flex min-h-screen flex-col bg-dlm-base font-sans text-read text-dlm-body antialiased">
      <SiteHeader />
      <main ref={main} id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
};
