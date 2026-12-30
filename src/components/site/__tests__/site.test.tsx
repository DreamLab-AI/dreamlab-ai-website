import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { MemoryRouter, StaticRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cn } from "@/lib/utils";
import Index from "@/pages/Index";
import { SiteLayout } from "..";
import { COMMUNITY, PRIMARY_NAV, SECONDARY_NAV } from "../nav";

const show = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <SiteLayout>
        <h1>Page</h1>
      </SiteLayout>
    </MemoryRouter>,
  );

beforeEach(() => vi.stubGlobal("scrollTo", vi.fn()));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SiteLayout", () => {
  it("renders one main region that the skip link can focus", () => {
    show("/");
    const main = screen.getByRole("main");
    expect(main.id).toBe("main-content");
    expect(main.tabIndex).toBe(-1);
  });

  it("marks the current page, with or without the trailing slash", () => {
    show("/team/");
    const nav = within(screen.getByRole("banner")).getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Team" }).getAttribute("aria-current")).toBe("page");
    expect(within(nav).getByRole("link", { name: "Research" }).hasAttribute("aria-current")).toBe(false);
  });

  it("links to every page from the footer", () => {
    show("/");
    const hrefs = within(screen.getByRole("contentinfo"))
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
    for (const { to } of [...PRIMARY_NAV, ...SECONDARY_NAV, COMMUNITY, { to: "/privacy" }]) {
      expect(hrefs).toContain(to.endsWith("/") ? to : `${to}/`);
    }
  });

  it("opens the menu with every destination and closes it with Escape", async () => {
    show("/");
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const menu = await screen.findByRole("dialog", { name: "Menu" });
    for (const { label } of [...PRIMARY_NAV, ...SECONDARY_NAV]) {
      expect(within(menu).getByRole("link", { name: label })).toBeTruthy();
    }
    fireEvent.keyDown(menu, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("cn", () => {
  it("keeps a site font size beside a text colour", () => {
    expect(cn("text-title", "text-dlm-fg")).toBe("text-title text-dlm-fg");
    expect(cn("text-title", "text-heading")).toBe("text-heading");
  });
});

describe("home page", () => {
  // The prerender step renders it this way, without a browser.
  const html = renderToString(
    <StaticRouter location="/">
      <Index />
    </StaticRouter>,
  );
  const doc = new DOMParser().parseFromString(html, "text/html");

  it("has one h1 and never skips a heading level", () => {
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    const levels = [...doc.querySelectorAll("main :is(h1,h2,h3,h4)")].map((h) => Number(h.tagName[1]));
    levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1));
  });

  it("publishes FAQ structured data that matches the visible answers", () => {
    const faq = JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(faq["@type"]).toBe("FAQPage");
    const visible = [...doc.querySelectorAll("details")].map((d) => [
      d.querySelector("summary")!.textContent,
      d.querySelector("p")!.textContent,
    ]);
    expect(faq.mainEntity.map((e) => [e.name, e.acceptedAnswer.text])).toEqual(visible);
  });
});
