import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FEATURED_PROGRAMMES, PROGRAMMES, TRACKS } from "@/data/programmes";
import Programmes from "../Programmes";

const scrolledTo: string[] = [];

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Programmes />
    </MemoryRouter>,
  );

describe("Programmes", () => {
  beforeEach(() => {
    scrolledTo.length = 0;
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolledTo.push(this.id);
    };
  });

  it("sets out every programme once, with no click, at its own anchor", () => {
    const { container } = renderAt("/programmes/");
    for (const p of PROGRAMMES) {
      const matches = container.querySelectorAll(`[id="${p.slug}"]`);
      expect(matches, p.slug).toHaveLength(1);
      const text = matches[0].textContent;
      for (const fact of [p.title, p.description, p.duration, p.format, p.instructors, ...p.outcomes]) {
        expect(text, p.slug).toContain(fact);
      }
    }
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("puts the featured programmes before the tracks", () => {
    const { container } = renderAt("/programmes/");
    const ids = [...container.querySelectorAll("[id]")].map((el) => el.id);
    const firstTrack = Math.min(...TRACKS.map((t) => ids.indexOf(t.id)));
    for (const p of FEATURED_PROGRAMMES) expect(ids.indexOf(p.slug)).toBeLessThan(firstTrack);
  });

  it("carries the programme into the enquiry link", () => {
    const { container } = renderAt("/programmes/");
    for (const p of PROGRAMMES) {
      const block = container.querySelector<HTMLElement>(`[id="${p.slug}"]`)!;
      expect(within(block).getByRole("link", { name: `Request a call about ${p.title}` })).toHaveAttribute(
        "href",
        `/contact/?type=${p.slug === "securing-ai-agents" ? "agent-security" : "residential"}&programme=${p.slug}`,
      );
    }
  });

  it.each([...TRACKS.map((t) => t.id), "securing-ai-agents", "spatial-audio"])("scrolls to #%s", (id) => {
    renderAt(`/programmes#${id}`);
    expect(scrolledTo).toEqual([id]);
  });

  it("lists the same courses in the structured data", () => {
    const { container } = renderAt("/programmes/");
    const data = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(data.itemListElement.map((e: { item: { name: string } }) => e.item.name)).toEqual(
      PROGRAMMES.map((p) => p.title),
    );
  });
});
