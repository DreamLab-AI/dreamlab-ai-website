import { useEffect, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router";

/**
 * What a page load does and a client-side route change does not: start at the
 * top (or at the #anchor) and move focus to the new page's main region. Back
 * and forward are left to the browser, which restores the old position.
 */
export const useScrollOnNavigate = (main: RefObject<HTMLElement>) => {
  const { key, hash } = useLocation();
  const type = useNavigationType();

  useEffect(() => {
    if (hash) {
      // The page is rendered in the browser, so an anchor in the address did
      // not exist when the browser first looked for it.
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: "instant" });
    } else if (type !== "POP") {
      window.scrollTo({ top: 0, behavior: "instant" });
      main.current?.focus({ preventScroll: true });
    }
  }, [key, hash, type, main]);
};
