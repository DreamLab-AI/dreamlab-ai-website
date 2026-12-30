import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import workshopList from "@/data/workshop-list.json";
import { MODULE_ORDER, PHASES } from "@/data/workshop-meta";
import WorkshopIndex from "@/pages/WorkshopIndex";
import WorkshopPage from "@/pages/WorkshopPage";

const manifest = {
  title: "Claude Code",
  pages: [
    { slug: "README.md", title: "Claude Code" },
    { slug: "00_introduction.md", title: "Introduction" },
    { slug: "01_getting_started.md", title: "Getting started" },
  ],
};

const lesson = [
  "# Introduction",
  "",
  "See [the next one](./01_getting_started.md) and [the list](#a-heading).",
  "",
  "## A heading",
  "",
  "<script>window.hacked = true</script>",
  '<img src="x.png" onerror="window.hacked = true" alt="picture">',
  "[bad](javascript:alert(1))",
  "",
  "<details><summary>Answer</summary>Hidden text</details>",
].join("\n");

const renderLesson = () =>
  render(
    <MemoryRouter initialEntries={["/workshops/workshop-08-claude-code/00_introduction.md"]}>
      <Routes>
        <Route
          path="/workshops/:workshopId/:pageSlug?"
          element={<WorkshopPage initialManifest={manifest} initialContent={lesson} />}
        />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      Promise.resolve(new Response(url.endsWith("manifest.json") ? JSON.stringify(manifest) : lesson)),
    ),
  );
});

describe("workshop index", () => {
  it("puts every module in exactly one phase", () => {
    expect([...MODULE_ORDER].sort()).toEqual(workshopList.map((w) => w.id).sort());
  });

  it("derives its counts from the data", () => {
    render(
      <MemoryRouter>
        <WorkshopIndex />
      </MemoryRouter>,
    );
    const fact = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling;
    expect(fact("Phases")).toHaveTextContent(String(PHASES.length));
    expect(fact("Modules")).toHaveTextContent(String(workshopList.length));
    expect(Number(fact("Lessons")?.textContent)).toBeGreaterThan(workshopList.length);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
});

describe("lesson page", () => {
  it("shows one h1, a count without the overview, and previous and next links", () => {
    renderLesson();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Introduction");
    expect(screen.getByText(/Lesson 1 of 2/)).toBeInTheDocument();
    const steps = screen.getByRole("navigation", { name: "Previous and next" });
    expect(within(steps).getByRole("link", { name: /Next lesson/ })).toHaveAttribute(
      "href",
      expect.stringContaining("01_getting_started.md"),
    );
  });

  it("sanitises the markdown and routes links between lessons", () => {
    const { container } = renderLesson();
    const article = container.querySelector("article") as HTMLElement;
    expect(article.querySelector("script")).toBeNull();
    expect(article.querySelector("[onerror]")).toBeNull();
    expect(article.querySelector('a[href^="javascript:"]')).toBeNull();
    expect(article.querySelector("details summary")).toHaveTextContent("Answer");
    expect(within(article).getByRole("link", { name: "the next one" }).getAttribute("href")).toContain(
      "/workshops/workshop-08-claude-code/01_getting_started.md",
    );
    expect(article.querySelector("#a-heading")).not.toBeNull();
  });
});
