import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { FOUNDER } from "@/data/founder";
import { SITE_FACTS } from "@/data/site-facts";
import AgentSecurity from "../AgentSecurity";

// Rendered the way the prerender step does it, without a browser.
const doc = new DOMParser().parseFromString(
  renderToString(
    <StaticRouter location="/agent-security">
      <AgentSecurity />
    </StaticRouter>,
  ),
  "text/html",
);
const main = doc.querySelector("main")!;
const text = main.textContent!.replace(/\s+/g, " ");

describe("agent security page", () => {
  it("has one h1 and never skips a heading level", () => {
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    const levels = [...main.querySelectorAll("h1,h2,h3,h4")].map((h) => Number(h.tagName[1]));
    levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1));
  });

  it("carries the enquiry type into every call request in the page", () => {
    const calls = [...main.querySelectorAll("a")].filter((a) => a.textContent === "Request a call");
    expect(calls).toHaveLength(2);
    calls.forEach((a) => expect(a.getAttribute("href")).toBe("/contact/?type=agent-security"));
  });

  it("states the shared price and says what the work is not", () => {
    expect(text).toContain(`${SITE_FACTS.priceResidentialFrom} ${SITE_FACTS.priceResidentialUnit}`);
    expect(text).toContain("not an accredited penetration test, an audit or a certification");
    expect(text).not.toMatch(/cannot be forged|immutable|tamper-proof|unhackable/i);
  });

  it("points in-page links at ids that exist", () => {
    for (const a of main.querySelectorAll('a[href^="#"]')) {
      expect(doc.getElementById(a.getAttribute("href")!.slice(1))).not.toBeNull();
    }
  });

  it("publishes a Course and an FAQ that matches the visible answers", () => {
    const data = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent!));
    const course = data.find((d) => d["@type"] === "Course");
    expect(course.hasCourseInstance.instructor.name).toBe(FOUNDER.name);
    const faq = data.find((d) => d["@type"] === "FAQPage");
    const visible = [...doc.querySelectorAll("details")].map((d) => [
      d.querySelector("summary")!.textContent,
      d.querySelector("p")!.textContent,
    ]);
    expect(faq.mainEntity.map((e) => [e.name, e.acceptedAnswer.text])).toEqual(visible);
  });
});

describe("the /agent-security route", () => {
  it.each([
    ["src/App.tsx", 'path="/agent-security"'],
    ["src/prerender.tsx", "'/agent-security': AgentSecurity"],
    ["scripts/prerender.mjs", "'/agent-security': ["],
    ["scripts/generate-llms-full.mjs", "'/agent-security/'"],
    ["scripts/seo-watch/config.json", '"/agent-security/"'],
    ["public/sitemap.xml", "<loc>https://dreamlab-ai.com/agent-security</loc>"],
    ["public/llms.txt", "https://dreamlab-ai.com/agent-security/"],
  ])("is listed in %s", (file, entry) => {
    expect(readFileSync(file, "utf8")).toContain(entry);
  });
});
