import testimonials from "./testimonials.json";

export type Testimonial = (typeof testimonials)[number];

/** Every quote, as generated from content/site-content.yaml. */
export const TESTIMONIALS: readonly Testimonial[] = testimonials;

/**
 * People who also work with dreamlab, with the line shown under their name in
 * place of the data's role and caption. Add anyone connected to the company
 * here, so no page shows their quote without saying so.
 */
export const WORKS_WITH: Readonly<Record<string, string>> = {
  "peter-woodbridge": "Works with dreamlab, and was trained by dreamlab. Google review, October 2026",
  "jess-symons": "Visioning Lab. Works with dreamlab",
  "ste-moyler": "THG Ingenuity. Works with dreamlab",
};

/** Attribution for the people with no tie to the company. */
const OUTSIDE_DETAIL: Readonly<Record<string, string>> = {
  "google-local-guide-2026-10": "Course attendee and Local Guide. Google review, October 2026",
  "viv-andrews": "Gorton Monastery, Manchester",
  "andy-mills": "Google review",
};

/** The line under the name, on every page that shows a quote. */
export const testimonialDetail = (t: Testimonial) => WORKS_WITH[t.id] ?? OUTSIDE_DETAIL[t.id] ?? t.role;

/** The quotes with these ids, in this order. Unknown ids are left out. */
export const testimonialsById = (ids: readonly string[]) =>
  ids.flatMap((id) => TESTIMONIALS.find((t) => t.id === id) ?? []);
