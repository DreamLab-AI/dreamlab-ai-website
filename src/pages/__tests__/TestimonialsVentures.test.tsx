import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import { BrowserRouter } from "react-router";
import testimonials from "@/data/testimonials.json";
import Testimonials from "../Testimonials";
import Ventures from "../Ventures";

vi.mock("@/hooks/useOGMeta", () => ({ useOGMeta: () => undefined }));

afterEach(cleanup);

const show = (page: JSX.Element) => render(<BrowserRouter>{page}</BrowserRouter>);
const figureFor = (name: string) => screen.getByText(name).closest("figure") as HTMLElement;

describe("Testimonials", () => {
  it("shows every quote, the outside accounts first", () => {
    show(<Testimonials />);
    const quotes = Array.from(document.querySelectorAll("main blockquote"), (q) => q.textContent);
    expect(quotes).toHaveLength(testimonials.length);
    expect(quotes[0]).toContain("thoroughly enjoyable few days");
    expect(quotes[1]).toContain("three years of practicable strategy");
  });

  it("discloses everyone who also works with dreamlab, and nobody else", () => {
    show(<Testimonials />);
    for (const name of ["Peter Woodbridge", "Dr Jessica Symons", "Ste Moyler"]) {
      expect(within(figureFor(name)).getByText(/works with dreamlab/i)).toBeInTheDocument();
    }
    for (const name of ["Viv Andrews", "Andy Mills", "Google reviewer"]) {
      expect(within(figureFor(name)).queryByText(/works with dreamlab/i)).toBeNull();
    }
  });

  it("leaves out the private captions", () => {
    show(<Testimonials />);
    expect(screen.queryByText(/roof terrace|that bog/i)).toBeNull();
  });
});

describe("Ventures", () => {
  it("has one h1 and carries the enquiry type into the contact form", () => {
    show(<Ventures />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const calls = within(screen.getByRole("main")).getAllByRole("link", { name: "Request a call" });
    for (const link of calls) expect(link).toHaveAttribute("href", "/contact/?type=venture-lab");
  });
});
