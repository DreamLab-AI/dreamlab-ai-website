/**
 * The programme catalogue: the only place a programme or track is described.
 * The programmes page, the homepage and the structured data all read it.
 *
 * `slug` is public: it is the anchor in /programmes#<slug>, so never change one
 * that has shipped. SITE_FACTS.programmes and .tracks state the counts in copy;
 * src/data/__tests__/site-facts.test.ts keeps them equal to this file.
 */

export type TrackId =
  | "scale-innovation"
  | "operationalise-ai"
  | "data-decisions"
  | "immersive-experiences"
  | "secure-infrastructure"
  | "creative-production";

export interface Track {
  /** Anchor in /programmes#<id>; shares one namespace with programme slugs. */
  id: TrackId;
  title: string;
  /** What the buyer gets from the track, in one sentence. */
  value: string;
}

export const TRACKS: readonly Track[] = [
  {
    id: "scale-innovation",
    title: "Scale innovation across the organisation",
    value: "Work out where AI fits, agree a roadmap and build the first prototypes.",
  },
  {
    id: "operationalise-ai",
    title: "Put AI agents to work",
    value: "Move from a pilot to agents that do real work, with people in control.",
  },
  {
    id: "data-decisions",
    title: "Decide from spatial data",
    value: "Use satellite, drone and location data to answer practical questions.",
  },
  {
    id: "immersive-experiences",
    title: "Build immersive experiences",
    value: "Learn XR, virtual production, motion capture and neural rendering by making something.",
  },
  {
    id: "secure-infrastructure",
    title: "Secure agents and infrastructure",
    value: "Secure the AI agents your business relies on, and the networks and cloud they run on.",
  },
  {
    id: "creative-production",
    title: "Modernise creative production",
    value: "Bring spatial audio, real-time visualisation and AI-assisted development into creative work.",
  },
];

export interface Programme {
  slug: string;
  /** Shown on the homepage, in catalogue order. */
  featured?: boolean;
  title: string;
  duration: string;
  format: string;
  /** One line for lists; `description` is the full text. */
  summary: string;
  description: string;
  /** Only people with a bio in public/data/team, spelled as in the bio. */
  instructors: string;
  outcomes: string[];
  /** The first is the programme's home on the page; the others cross-refer. */
  categories: [TrackId, ...TrackId[]];
}

export const PROGRAMMES: readonly Programme[] = [
  // ── AI agents ──
  {
    slug: "securing-ai-agents",
    featured: true,
    title: "Securing AI Agents",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Map what your agents can reach, test it with a red-team exercise, and leave with prioritised fixes.",
    description: "Every AI agent you deploy can read, decide and act on your behalf. Map what yours can reach, then test it: threat modelling, prompt injection, agent identity and permissions, human approval for high-risk actions, and a red-team exercise on a workflow you bring. Worked examples come from VisionFlow, the agent stack Dr John O'Hare created. Its source is public, and in it agents hold their own cryptographic identities. By design, people review and sign changes to shared knowledge; some development paths do not yet enforce that.",
    instructors: "Dr John O'Hare, with John Donlon on network and cloud infrastructure",
    outcomes: ["Agent threat model", "Permissions and approval design", "Red-team findings with prioritised fixes"],
    categories: ["secure-infrastructure", "operationalise-ai"],
  },
  {
    slug: "ai-commander",
    featured: true,
    title: "AI Commander Week",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Design, build and deploy a system of several agents, with people in the right places.",
    description: "Work through agentic architecture, multi-agent orchestration and LLM integration, then take the system to production. The interfaces where people and agents work together are part of the build.",
    instructors: "Dr John O'Hare, with Pete Woodbridge, Jing Li and Kriss Dunk",
    outcomes: ["Working multi-agent system", "Production deployment pipeline", "Strategic AI roadmap"],
    categories: ["operationalise-ai"],
  },
  // ── Enterprise Innovation ──
  {
    slug: "enterprise-residency",
    title: "Enterprise Innovation Residency",
    duration: "1–3 days",
    format: "Residential, bespoke",
    summary: "Strategy briefings, hands-on demonstrations and roadmap work, scoped to your industry and challenge.",
    description: "AI strategy briefings, hands-on demonstrations, facilitated innovation work, team building and a roadmap. Every engagement is scoped to your industry and challenge.",
    instructors: "Dr John O'Hare, with Dr Jessica Symons (VisioningLab), Dr Andy Bennett and domain specialists",
    outcomes: ["Innovation strategy document", "Technology adoption roadmap", "Proof-of-concept prototypes"],
    categories: ["scale-innovation", "operationalise-ai"],
  },
  {
    slug: "enterprise-intro",
    featured: true,
    title: "Introduction to Enterprise Innovation using AI",
    duration: "1 day",
    format: "Open or private, up to 12",
    summary: "A practical day for working out where AI fits in your organisation, ending with a roadmap.",
    description: "A tailored hack day for individuals and teams exploring what AI could do for their organisation. It combines AI strategy, hands-on demonstrations, facilitated innovation work and roadmap development.",
    instructors: "Dr John O'Hare, with Dr Jessica Symons (VisioningLab) and domain specialists",
    outcomes: ["Insight into AI potential for your organisation", "AI adoption roadmap", "Proof-of-concept prototypes"],
    categories: ["scale-innovation"],
  },
  // ── Geospatial & Space Data ──
  {
    slug: "geo-earth-observation",
    title: "Geospatial AI & Earth Observation",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Deep learning on satellite imagery: classification, change detection and feature extraction.",
    description: "Analyse satellite imagery with deep learning: multi-spectral classification, change detection and feature extraction. Bring Sentinel, Landsat and commercial data into AI pipelines for environmental monitoring, agriculture and infrastructure assessment.",
    instructors: "Dr John O'Hare, with Dr Andy Bennett (PhD in geology) and domain specialists",
    outcomes: ["Satellite data processing pipeline", "Geospatial AI classification model", "Change detection workflow"],
    categories: ["data-decisions", "operationalise-ai"],
  },
  {
    slug: "geo-digital-twins",
    title: "Space Data Analytics & Digital Twins",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Digital twins built from satellite, drone, LiDAR and Gaussian splatting data.",
    description: "Build digital twins from satellite, drone, LiDAR and Gaussian splatting data, with real-time dashboards, predictive environmental models and a cloud-native geospatial stack.",
    instructors: "Dr John O'Hare, with Dr Andy Bennett (PhD in geology) and Pete Woodbridge",
    outcomes: ["Geospatial digital twin prototype", "Predictive environmental model", "Cloud-native GIS deployment"],
    categories: ["data-decisions", "immersive-experiences"],
  },
  {
    slug: "drone-gaussian",
    title: "Drone Survey & Gaussian Capture",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Drone survey from flight planning and CAA rules to photo-realistic 3D reconstruction.",
    description: "Run a drone survey end to end, from CAA regulations and flight planning to data processing. Photogrammetry, LiDAR and Gaussian splatting turn the flight into photo-realistic 3D reconstructions for terrain mapping, environmental monitoring and site inspection.",
    instructors: "Dr John O'Hare, with Dr Andy Bennett (PhD in geology)",
    outcomes: ["Drone survey capture workflow", "Gaussian splat terrain reconstruction", "Photogrammetry processing pipeline"],
    categories: ["data-decisions", "immersive-experiences", "creative-production"],
  },
  {
    slug: "location-intelligence",
    title: "Location Intelligence for Enterprise",
    duration: "1 day",
    format: "Open or private, up to 12",
    summary: "A practical introduction to spatial data for site selection, supply chains and risk.",
    description: "A practical introduction to spatial data for business decisions: location analytics, site selection, supply chains and environmental risk, using accessible tools and open data.",
    instructors: "Dr John O'Hare, with Dr Andy Bennett (PhD in geology) and domain specialists",
    outcomes: ["Location intelligence strategy", "Spatial analytics proof-of-concept", "Open data integration roadmap"],
    categories: ["data-decisions", "scale-innovation"],
  },
  // ── Knowledge graphs & neural capture ──
  {
    slug: "visionclaw",
    featured: true,
    title: "VisionClaw Power User",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Build and query 3D knowledge graphs with teams of AI agents, on your own hardware.",
    description: "Teams of AI agents build and query 3D knowledge graphs grounded in an ontology. Covers OWL 2 EL reasoning, GPU-accelerated graph physics and immersive XR visualisation, deployed on-premise.",
    instructors: "Dr John O'Hare, with Pete Woodbridge, Kriss Dunk and Jing Li",
    outcomes: ["Deployed knowledge graph system", "OWL 2 EL ontology pipeline", "GPU-accelerated 3D visualisation"],
    categories: ["operationalise-ai", "secure-infrastructure"],
  },
  {
    slug: "neural-content",
    title: "Neural Content Creation",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Gaussian splatting, NeRF and photogrammetry pipelines for production assets.",
    description: "Capture real objects and places with Gaussian splatting, NeRF and photogrammetry, and render them in real time as production assets.",
    instructors: "Dr John O'Hare, with specialists chosen for your project",
    outcomes: ["Neural rendering pipeline", "Production-ready 3D assets", "Capture methodology"],
    categories: ["immersive-experiences", "creative-production", "data-decisions"],
  },
  // ── Immersive & XR ──
  {
    slug: "virtual-production",
    title: "Virtual Production Master",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "LED volume work in Unreal Engine: camera tracking, motion control and compositing.",
    description: "Work an LED volume with Unreal Engine: motion control, camera tracking, real-time compositing and colour science.",
    instructors: "Pete Woodbridge, Roger McKinley, Thadeous Matthews and Bradley Harris",
    outcomes: ["End-to-end virtual production workflow", "In-camera VFX pipeline", "Production-ready skills"],
    categories: ["immersive-experiences", "creative-production"],
  },
  {
    slug: "xr-intensive",
    title: "XR Innovation Intensive",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Vision Pro and Quest development for industrial training and mixed-reality interfaces.",
    description: "Develop for Apple Vision Pro and Meta Quest: mixed-reality interfaces and industrial training systems, with applications in healthcare and engineering.",
    instructors: "Arpana Nandakumar, Christian G H Frost, Dr David Tully and Lewis Hackett",
    outcomes: ["XR application prototype", "Cross-platform deployment", "Industrial training system"],
    categories: ["immersive-experiences", "scale-innovation"],
  },
  {
    slug: "digital-human",
    title: "Digital Human & MoCap",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Motion capture, performance retargeting, MetaHuman creation and real-time animation.",
    description: "Operate a motion capture system, capture and retarget a performance, create a MetaHuman and animate it in real time.",
    instructors: "Bradley Harris, Garth Williams and Christian G H Frost",
    outcomes: ["Motion capture pipeline", "Digital human assets", "Real-time animation setup"],
    categories: ["immersive-experiences", "creative-production"],
  },
  // ── Infrastructure & Trust ──
  {
    slug: "cyber-infra",
    title: "Cyber Infrastructure",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Network architecture, zero-trust security, and cloud and hybrid infrastructure.",
    description: "Design enterprise network architecture, put zero-trust security in place, and plan cloud and hybrid infrastructure.",
    instructors: "John Donlon",
    outcomes: ["Security architecture blueprint", "Zero-trust implementation", "Incident response playbook"],
    categories: ["secure-infrastructure"],
  },
  {
    slug: "decentralised-agents",
    title: "Decentralised Agent Infrastructure",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Agent identity, payments and private negotiation on Nostr, Bitcoin and Lightning.",
    description: "Give autonomous agents a did:nostr identity, the means to pay over Bitcoin and Lightning, and a private way to negotiate contracts. Also covers the RGB protocol.",
    instructors: "Pete Woodbridge, Kriss Dunk and Jing Li",
    outcomes: ["Decentralised agent system", "did:nostr identity implementation", "Cryptographic payment rails"],
    categories: ["secure-infrastructure", "operationalise-ai"],
  },
  // ── Creative Technology ──
  {
    slug: "creative-fundamentals",
    title: "Creative Technology Fundamentals",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Development environments, Git and AI-assisted coding for newcomers and career changers.",
    description: "For newcomers and career changers. Set up a development environment, learn Git, build with AI assistants such as Claude and Copilot, then structure and deploy a project.",
    instructors: "Pete Woodbridge and Arpana Nandakumar",
    outcomes: ["Full development environment", "Portfolio project", "AI-assisted workflow"],
    categories: ["creative-production"],
  },
  {
    slug: "spatial-audio",
    title: "Spatial Audio Production",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "Dolby Atmos mixing, binaural audio for VR and AR, and field recording.",
    description: "Mix and master in Dolby Atmos, make binaural audio for VR and AR, implement a spatial audio engine, and record in the field for immersive media.",
    instructors: "Bernard Steer, Noelle Nurdin and Dr Sean LCM Hill",
    outcomes: ["Atmos mix deliverable", "Binaural audio pipeline", "Spatial audio engine"],
    categories: ["creative-production", "immersive-experiences"],
  },
  {
    slug: "engineering-viz",
    title: "Engineering Visualisation",
    duration: "1–3 days",
    format: "Residential, up to 4",
    summary: "CAE and CFD data turned into real-time, interactive visualisation in Unreal Engine.",
    description: "Import and optimise CAE and CFD data, then explore it through real-time scientific visualisation and interactive simulation in Unreal Engine.",
    instructors: "Marco E. Ghilardi, Dr Sean LCM Hill and Daniel Maktabi",
    outcomes: ["Interactive engineering visualisation", "Data pipeline", "Interactive simulation interface"],
    categories: ["creative-production", "data-decisions"],
  },
];

export const FEATURED_PROGRAMMES = PROGRAMMES.filter((p) => p.featured);

export const programmesInTrack = (track: TrackId) =>
  PROGRAMMES.filter((p) => p.categories.includes(track));
