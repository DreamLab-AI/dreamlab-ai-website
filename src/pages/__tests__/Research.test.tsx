import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Research from "../Research";

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
  render(
    <MemoryRouter initialEntries={["/research"]}>
      <Research />
    </MemoryRouter>,
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Research", () => {
  it("has one h1 and makes no withdrawn claim", () => {
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.body.textContent).not.toMatch(/world[- ]first|8 hours|2 hours|2023 Octave|16 years/i);
  });

  it("loads no video until its play button is pressed, then shows a muted player with controls", () => {
    expect(document.querySelector("video")).toBeNull();
    expect(screen.getAllByRole("button", { name: /^Play video/ })).toHaveLength(9);

    fireEvent.click(screen.getByRole("button", { name: /^Play video: Robot arm/ }));

    const videos = document.querySelectorAll("video");
    expect(videos).toHaveLength(1);
    expect(videos[0].controls).toBe(true);
    expect(videos[0].muted).toBe(true);
    expect(videos[0].getAttribute("src")).toBe("/data/media/videos/robot-arm.mp4");
    expect(videos[0].getAttribute("poster")).toBe("/images/portfolio/robot-arm-thumb.webp");
    expect(document.activeElement).toBe(videos[0]);
  });
});
