/**
 * Dr John O'Hare's confirmed credentials, shared by every page that names him.
 * They are his own and are shown beside his name, never as an endorsement of
 * dreamlab by the bodies listed. Add nothing the owner has not confirmed.
 */
export interface Credential {
  /** A year, a range, or "Current" (see FOUNDER.asOf). */
  when: string;
  title: string;
  detail: string;
}

export const FOUNDER = {
  name: "Dr John O'Hare",
  role: "Founder, dreamlab AI",
  portrait: { src: "/images/team/04.webp", width: 512, height: 512, alt: "Portrait of Dr John O'Hare" },
  /** When the "Current" roles were last confirmed. */
  asOf: "December 2026",
  roles: [
    { when: "Current", title: "Co-chair, W3C Semantic Agent Communication Community Group", detail: "How AI agents describe themselves and talk to one another." },
    { when: "Current", title: "Member, BSI committee IST/31", detail: "Immersive Technologies." },
    { when: "Current", title: "Founding member, Agentic Alliance", detail: "Also its Cumbria chapter lead." },
    { when: "Current", title: "Forward deployed engineer, Cognitum One", detail: "Alongside his work at dreamlab." },
  ] satisfies Credential[],
  background: [
    { when: "2022", title: "Co-author, “Convergence and Disruption in Digital Society”", detail: "arXiv:2207.09460." },
    { when: "2007–2022", title: "Technical Director, Octave, University of Salford", detail: "A mixed-reality research lab." },
    { when: "2019", title: "PhD in telepresence, University of Salford", detail: "" },
  ] satisfies Credential[],
  visionflowUrl: "https://github.com/DreamLab-AI/VisionFlow",
  paperUrl: "https://arxiv.org/abs/2207.09460",
} as const;
