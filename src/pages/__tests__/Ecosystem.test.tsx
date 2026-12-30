import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Ecosystem from "../Ecosystem";

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
  render(
    <MemoryRouter initialEntries={["/ecosystem"]}>
      <Ecosystem />
    </MemoryRouter>,
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Ecosystem", () => {
  it("has one h1 in one main region, and no skipped heading levels", () => {
    const main = screen.getByRole("main");
    expect(within(main).getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const levels = [...main.querySelectorAll("h1,h2,h3,h4")].map((h) => Number(h.tagName[1]));
    levels.reduce((previous, level) => {
      expect(level - previous).toBeLessThanOrEqual(1);
      return level;
    }, 0);
  });

  it("keeps the anchors that other pages and sites link to", () => {
    for (const id of ["decision-intelligence", "sovereign-identity"]) {
      expect(document.getElementById(id)).not.toBeNull();
    }
  });

  it("links to agent security and to each component's repository", () => {
    const hrefs = within(screen.getByRole("main"))
      .getAllByRole("link")
      .map((a) => a.getAttribute("href")?.replace(/\/$/, ""));
    expect(hrefs).toContain("/agent-security");
    for (const repo of ["VisionFlow", "VisionClaw", "loom", "stratum", "solid-pod-rs", "nostr-rust-forum", "dreamlab-ai-website"]) {
      expect(hrefs).toContain(`https://github.com/DreamLab-AI/${repo}`);
    }
  });

  it("bounds its security claims and states their limits", () => {
    const text = screen.getByRole("main").textContent ?? "";
    expect(text).not.toMatch(/forge|immutable|tamper-?proof|no exceptions|unbreakable|proven/i);
    expect(text).toContain("What this does not prove");
    expect(text).toContain("not yet in use on live data");
    expect(text).toContain("retired that September");
  });
});
