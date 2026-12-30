import { readFileSync } from "node:fs";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, within, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { parseTeamMarkdown } from "@/lib/markdown";
import Team from "../Team";

/** The real manifest and bios, so the tests follow the published content. */
const read = (file: string) => readFileSync(`public/data/team/${file}`, "utf8");
const IDS: string[] = JSON.parse(read("manifest.json")).members;
const MEMBERS = IDS.map((id) => ({
  id,
  imageSrc: `/images/team/${id}.webp`,
  ...parseTeamMarkdown(read(`${id}.md`)),
}));

const offline = () => vi.fn().mockRejectedValue(new Error("offline"));

function mount(initialMembers?: typeof MEMBERS, fetchStub: typeof fetch = offline()) {
  vi.stubGlobal("fetch", fetchStub);
  return render(
    <MemoryRouter>
      <Team initialMembers={initialMembers} />
    </MemoryRouter>,
  );
}

const specialists = () => within(screen.getByRole("region", { name: "Specialists who join per project" }));

describe("Team page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("has one h1 and puts the founder, with his bio and roles, before the specialists", () => {
    const { container } = mount(MEMBERS);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    const founder = screen.getByRole("region", { name: "Dr John O'Hare" });
    expect(founder).toHaveAttribute("id", "john-ohare");
    expect(within(founder).getByText(/He holds a PhD in telepresence/)).toBeInTheDocument();
    expect(within(founder).getByText("Member, BSI committee IST/31")).toBeInTheDocument();

    const order = [...container.querySelectorAll("#john-ohare, #specialists")].map((el) => el.id);
    expect(order).toEqual(["john-ohare", "specialists"]);
  });

  it("lists every other person in the manifest exactly once, each with a portrait and a bio", () => {
    const { container } = mount(MEMBERS);
    const rows = [...container.querySelectorAll("li[id^='team-']")];
    const expected = IDS.filter((id) => !["01", "04", "44"].includes(id));
    expect(rows.map((row) => row.id).sort()).toEqual(expected.map((id) => `team-${id}`).sort());

    for (const row of rows) {
      expect(row.querySelector("summary")?.textContent?.trim()).toBeTruthy();
      expect(row.querySelector("details p")?.textContent).toBeTruthy();
      const portrait = row.querySelector("img");
      expect(portrait?.alt).toMatch(/^Portrait of \S/);
      expect(portrait).toHaveAttribute("loading", "lazy");
    }
  });

  it("keeps bios closed until asked for, and splits the name from the role", () => {
    const { container } = mount(MEMBERS);
    const row = container.querySelector("#team-29")!;
    expect(row.querySelector("details")).not.toHaveAttribute("open");
    expect(within(row as HTMLElement).getByText("Bernard Steer")).toBeInTheDocument();
    expect(within(row as HTMLElement).getByText("Spatial Audio Consultant")).toBeInTheDocument();
  });

  it("shows no officer titles in the list and describes the agent as software, last", () => {
    const { container } = mount(MEMBERS);
    for (const summary of container.querySelectorAll("summary")) {
      expect(summary.textContent).not.toMatch(/\bChief\b/);
    }
    expect(specialists().getByText(/It is software, not a person/)).toBeInTheDocument();
    const headings = specialists().getAllByRole("heading", { level: 3 });
    expect(headings[headings.length - 1]).toHaveTextContent("And one software agent");
  });

  it("still shows someone added to the manifest before they are given a discipline", () => {
    mount([
      ...MEMBERS,
      { id: "99", imageSrc: "/images/team/99.webp", headline: "Ada Lovelace, Analytical engines", fullDetails: "Bio." },
    ]);
    expect(specialists().getByRole("heading", { name: "More specialists" })).toBeInTheDocument();
    expect(specialists().getByText("Ada Lovelace")).toBeInTheDocument();
  });

  it("loads the manifest and bios at runtime", async () => {
    const serve = vi.fn(async (url: string) => new Response(read(url.replace("/data/team/", ""))));
    mount(undefined, serve as unknown as typeof fetch);
    expect(screen.getByRole("status")).toHaveTextContent("Loading the team");
    expect(await screen.findByText("Kriss Dunk")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("says so when nothing loads, and still names the founder and offers a call", async () => {
    mount();
    await waitFor(() => expect(screen.getByText(/The bios did not load/)).toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Dr John O'Hare" })).toBeInTheDocument();
    expect(within(screen.getByRole("main")).getAllByRole("link", { name: "Request a call" })[0]).toHaveAttribute(
      "href",
      "/contact/",
    );
  });
});
