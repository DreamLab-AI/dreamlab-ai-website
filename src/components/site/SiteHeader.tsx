import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { useLocation } from "react-router";
import { openChat } from "@/lib/open-chat";
import { cn } from "@/lib/utils";
import { ButtonLink } from "./Button";
import { COMMUNITY, PRIMARY_NAV, REQUEST_A_CALL, SECONDARY_NAV, type NavItem } from "./nav";
import { SmartLink } from "./SmartLink";

const Logo = ({ onClick }: { onClick?: () => void }) => (
  <SmartLink to="/" onClick={onClick} aria-label="dreamlab AI, home" className="flex min-h-11 items-center gap-2.5">
    <img src="/brand/mark.svg" alt="" width={28} height={28} className="h-7 w-7 shrink-0" />
    <span className="whitespace-nowrap text-[1.0625rem] font-semibold tracking-tight text-dlm-fg">dreamlab AI</span>
  </SmartLink>
);

/** "page" on the page itself, "true" on pages beneath it (a workshop lesson). */
const useCurrent = () => {
  const path = useLocation().pathname.replace(/\/+$/, "");
  return ({ to }: NavItem) =>
    path === to ? ("page" as const) : path.startsWith(`${to}/`) ? ("true" as const) : undefined;
};

const iconButton = "-mr-2.5 flex h-11 w-11 items-center justify-center rounded-control text-dlm-fg";

/** Full-screen menu below 1024px. Radix Dialog traps focus and handles Escape. */
const SmallScreenMenu = () => {
  const [open, setOpen] = useState(false);
  const current = useCurrent();
  const close = () => setOpen(false);
  const chatNext = useRef(false);
  const row = (item: NavItem, large: boolean) => (
    <li key={item.to} className="border-t border-dlm-hairline">
      <SmartLink
        to={item.to}
        onClick={close}
        aria-current={current(item)}
        className={cn(
          "flex items-center text-dlm-fg aria-[current]:text-dlm-bright",
          large ? "min-h-14 text-[1.375rem] font-semibold tracking-tight" : "min-h-12 text-read",
        )}
      >
        {item.label}
      </SmartLink>
    </li>
  );
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger aria-label="Open menu" className={cn(iconButton, "lg:hidden")}>
        <Menu className="h-6 w-6" aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          // Opened once the menu has gone, so its focus trap cannot take the
          // focus back from the chat.
          onCloseAutoFocus={(event) => {
            if (!chatNext.current) return;
            chatNext.current = false;
            event.preventDefault();
            openChat();
          }}
          className="dl-site fixed inset-0 z-[60] overflow-y-auto bg-dlm-base focus:outline-none lg:hidden"
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="flex h-header items-center justify-between px-gutter">
            <Logo onClick={close} />
            <Dialog.Close aria-label="Close menu" className={iconButton}>
              <X className="h-6 w-6" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <nav aria-label="Main" className="px-gutter pb-10 pt-4">
            <ul className="border-b border-dlm-hairline">{PRIMARY_NAV.map((item) => row(item, true))}</ul>
            <ButtonLink to={REQUEST_A_CALL.to} onClick={close} className="my-8 w-full">
              {REQUEST_A_CALL.label}
            </ButtonLink>
            <ul className="border-b border-dlm-hairline sm:grid sm:grid-cols-2 sm:gap-x-8">
              {[...SECONDARY_NAV, COMMUNITY, { label: "Privacy", to: "/privacy" }].map((item) => row(item, false))}
              <li className="border-t border-dlm-hairline">
                <button
                  type="button"
                  onClick={() => {
                    chatNext.current = true;
                    close();
                  }}
                  className="flex min-h-12 w-full items-center text-left text-read text-dlm-fg"
                >
                  Talk to AI
                </button>
              </li>
            </ul>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

/**
 * The site header: logo, visible navigation from 1024px, "Request a call" at
 * every width, and a full-screen menu below 1024px. Sticky, so pages need no
 * top padding for it; its height is the `header` spacing token.
 */
export const SiteHeader = () => {
  const current = useCurrent();
  return (
    <header className="sticky top-0 z-50 border-b border-dlm-hairline bg-dlm-base">
      <div className="mx-auto flex h-header w-full max-w-site items-center justify-between gap-4 px-gutter">
        <Logo />
        <div className="flex items-center gap-2 lg:gap-8">
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-5 xl:gap-8">
              {PRIMARY_NAV.map((item) => (
                <li key={item.to}>
                  <SmartLink
                    to={item.to}
                    aria-current={current(item)}
                    className="flex min-h-11 items-center whitespace-nowrap text-small text-dlm-body underline-offset-8 transition-colors hover:text-dlm-fg aria-[current]:text-dlm-fg aria-[current]:underline aria-[current]:decoration-dlm-bright aria-[current]:decoration-2"
                  >
                    {item.label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </nav>
          {/* Hidden only where it cannot fit beside the logo and menu. */}
          <ButtonLink
            to={REQUEST_A_CALL.to}
            className="min-h-11 whitespace-nowrap px-4 max-[359px]:hidden lg:px-5"
          >
            {REQUEST_A_CALL.label}
          </ButtonLink>
          <SmallScreenMenu />
        </div>
      </div>
    </header>
  );
};
