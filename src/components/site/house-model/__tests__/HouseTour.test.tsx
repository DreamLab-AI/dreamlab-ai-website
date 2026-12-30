import { readFileSync } from "node:fs";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HouseTour from "../HouseTour";
import type { HouseSceneOptions } from "../scene";
import { STOPS } from "../tour";

// Counts evaluations of the only module that imports three.
const loads = vi.hoisted(() => ({ three: 0 }));
const createHouseScene = vi.hoisted(() => vi.fn());
vi.mock("../scene", () => {
  loads.three += 1;
  return { createHouseScene };
});

const scene = {
  siteLoaded: Promise.resolve(),
  surroundLoaded: Promise.resolve(),
  rotate: vi.fn(),
  zoom: vi.fn(),
  goTo: vi.fn(),
  highlight: vi.fn(),
  dispose: vi.fn(),
};

const webgl = (available: boolean) =>
  vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue((available ? { getExtension: () => null } : null) as never);

const startTour = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Explore the house in 3D" }));
  await screen.findByRole("group", { name: "Tour stops" });
};
const options = () => createHouseScene.mock.calls[0][0] as HouseSceneOptions;

beforeEach(() => {
  createHouseScene.mockReset().mockResolvedValue(scene);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

// The site's Content-Security-Policy refuses WebAssembly, which these need.
it.each(["fairfield-house", "fairfield-site", "fairfield-surround"])("%s.glb needs no WebAssembly decoder", (name) => {
  const glb = readFileSync(`public/models/${name}.glb`);
  const { extensionsRequired } = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  expect(extensionsRequired).toContain("KHR_mesh_quantization");
  expect(extensionsRequired.join()).not.toMatch(/meshopt|draco|basisu/i);
});

describe("HouseTour", () => {
  // First, while the mocked module has not been loaded by another test.
  it("shows the photograph and a button, and loads no 3D code until it is pressed", async () => {
    webgl(true);
    render(<HouseTour />);
    expect(screen.getByRole("img").getAttribute("src")).toBe("/images/venue/aerial-house.webp");
    expect(screen.getByText(/MB download/)).toBeInTheDocument();
    expect(screen.getByText(/Environment Agency LiDAR, Open Government Licence v3\.0/)).toBeInTheDocument();
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(loads.three).toBe(0);

    await startTour();
    expect(loads.three).toBe(1);
    expect(screen.getByRole("img", { name: /3D model of Fairfield House/ }).tagName).toBe("CANVAS");
  });

  it("moves between the stops and shows each caption", async () => {
    webgl(true);
    render(<HouseTour />);
    await startTour();
    const stops = within(screen.getByRole("group", { name: "Tour stops" })).getAllByRole("button");
    expect(stops).toHaveLength(4);
    STOPS.forEach((stop, i) => {
      fireEvent.click(stops[i]);
      expect(scene.goTo).toHaveBeenLastCalledWith(stop.id);
      expect(stops[i].getAttribute("aria-pressed")).toBe("true");
      expect(screen.getByRole("heading", { name: stop.title })).toBeInTheDocument();
      expect(screen.getByText(stop.text)).toBeInTheDocument();
    });
    expect(screen.getByText(/equipment positions are indicative/)).toBeInTheDocument();
  });

  it("credits the source of the landscape's colour, before and after the model loads", async () => {
    webgl(true);
    render(<HouseTour caption="Our house." />);
    const credit =
      "Ground colour beyond the site derived from Esri World Imagery (Esri, Maxar, Earthstar Geographics, and the GIS User Community).";
    expect(screen.getByText(/^Our house\./)).toHaveTextContent(credit);
    await startTour();
    expect(screen.getByText(/^Our house\./)).toHaveTextContent(credit);
  });

  it("carries on with the site alone when the landscape does not load", async () => {
    webgl(true);
    createHouseScene.mockResolvedValue({ ...scene, surroundLoaded: Promise.reject(new Error("HTTP 404")) });
    render(<HouseTour />);
    await startTour();
    fireEvent.click(await screen.findByRole("button", { name: /The grounds$/ }));
    expect(screen.getByText("Ground shown: about 72 m × 72 m")).toBeInTheDocument();
    expect(screen.queryByText(/220 m/)).toBeNull();
    expect(document.querySelector("canvas")).not.toBeNull();
  });

  it("does not ask for the landscape when the visitor is saving data", async () => {
    webgl(true);
    vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { connection: { saveData: true } }));
    try {
      render(<HouseTour />);
      await startTour();
      expect(options().surroundUrl).toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("puts the view controls straight after the picture", async () => {
    webgl(true);
    render(<HouseTour />);
    await startTour();
    const controls = screen.getByRole("group", { name: "Move the model" });
    const stops = screen.getByRole("group", { name: "Tour stops" });
    expect(controls.compareDocumentPosition(stops) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("picks out lab equipment from the buttons and from a tap on the model", async () => {
    webgl(true);
    render(<HouseTour />);
    await startTour();
    fireEvent.click(screen.getByRole("button", { name: /The lab/ }));
    fireEvent.click(screen.getByRole("button", { name: "Spatial sound" }));
    expect(scene.highlight).toHaveBeenLastCalledWith("audio");
    expect(screen.getByText(/^24 speakers/)).toBeInTheDocument();

    act(() => options().onPick("led"));
    expect(scene.highlight).toHaveBeenLastCalledWith("led");
    expect(screen.getByRole("button", { name: "LED wall" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("falls back to the photograph and every caption without WebGL", () => {
    webgl(false);
    render(<HouseTour />);
    fireEvent.click(screen.getByRole("button", { name: "Explore the house in 3D" }));
    expect(createHouseScene).not.toHaveBeenCalled();
    expect(screen.getAllByText(/cannot show 3D graphics/).length).toBeGreaterThan(0);
    expect(screen.getByRole("img").getAttribute("src")).toBe("/images/venue/aerial-house.webp");
    for (const stop of STOPS) {
      expect(screen.getByText(stop.text)).toBeInTheDocument();
      for (const { fact } of stop.items ?? []) expect(screen.getByText(fact)).toBeInTheDocument();
    }
  });

  it("falls back when the context is lost, stops the scene, and can start again", async () => {
    webgl(true);
    render(<HouseTour />);
    await startTour();
    act(() => options().onContextLost());
    expect(options().signal.aborted).toBe(true);
    expect(document.querySelector("canvas")).toBeNull();
    expect(screen.getAllByText(/could not be shown/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByRole("group", { name: "Tour stops" });
    expect(createHouseScene).toHaveBeenCalledTimes(2);
  });

  it("falls back when loading fails, and releases the scene on unmount", async () => {
    webgl(true);
    createHouseScene.mockRejectedValueOnce(new Error("HTTP 404"));
    const { unmount } = render(<HouseTour />);
    fireEvent.click(screen.getByRole("button", { name: "Explore the house in 3D" }));
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await screen.findByRole("group", { name: "Tour stops" });
    const { signal } = createHouseScene.mock.calls[1][0] as HouseSceneOptions;
    unmount();
    expect(signal.aborted).toBe(true);
  });
});
