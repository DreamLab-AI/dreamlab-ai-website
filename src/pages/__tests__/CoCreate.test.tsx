import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SITE_FACTS } from "@/data/site-facts";
import CoCreate from "../CoCreate";

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
  render(
    <MemoryRouter initialEntries={["/co-create"]}>
      <CoCreate />
    </MemoryRouter>,
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("CoCreate", () => {
  it("has one h1 in one main region, and no skipped heading levels", () => {
    const main = screen.getByRole("main");
    expect(within(main).getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const levels = [...main.querySelectorAll("h1,h2,h3,h4")].map((h) => Number(h.tagName[1]));
    levels.reduce((previous, level) => {
      expect(level - previous).toBeLessThanOrEqual(1);
      return level;
    }, 0);
  });

  it("shows the guide prices and carries the sprint into the contact form", () => {
    const sprint = screen.getByRole("article", { name: "Build sprint" });
    expect(sprint.textContent).toContain(SITE_FACTS.priceSprintFrom);
    expect(within(sprint).getByRole("link").getAttribute("href")).toMatch(/^\/contact\/?\?type=sme-sprint$/);
    expect(screen.getByRole("main").textContent).toContain(SITE_FACTS.priceResidentialFrom);
  });

  it("makes no claim the claims policy rules out, and shows no lab renders", () => {
    const main = screen.getByRole("main");
    expect(main.textContent).not.toMatch(/our research team|our PhDs|proven|Catapult|TRL/i);
    for (const img of main.querySelectorAll("img")) expect(img.getAttribute("src")).not.toContain("labview");
  });
});
