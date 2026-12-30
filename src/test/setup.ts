// Sprint v9 STREAM-E3: vitest setup file.
// Registers @testing-library/jest-dom matchers (toBeInTheDocument, toHaveTextContent, etc.)
// for use in all test files via the global `expect`.
import "@testing-library/jest-dom/vitest";

// jsdom does not implement matchMedia, which some dependencies read. The stub
// answers matches:false to every query.
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}
