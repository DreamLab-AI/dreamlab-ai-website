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
    title: "Scale Innovation Organisation-Wide",
    value: "Build internal capability to drive sustained innovation across your teams.",
  },
  {
    id: "operationalise-ai",
    title: "Operationalise AI Workflows",
    value: "Move beyond pilots — deploy autonomous systems that power real operations.",
  },
  {
    id: "data-decisions",
    title: "Unlock Data-Driven Decisions",
    value: "Transform spatial, earth observation, and location data into competitive intelligence.",
  },
  {
    id: "immersive-experiences",
    title: "Create Immersive Experiences",
    value: "Build XR, virtual production, and digital twin capabilities that captivate.",
  },
  {
    id: "secure-infrastructure",
    title: "Secure Infrastructure & Trust",
    value: "Secure the AI agents your business relies on, and the networks and cloud they run on.",
  },
  {
    id: "creative-production",
    title: "Modernise Creative Production",
    value: "Future-proof creative workflows with spatial audio, neural rendering, and emerging tech.",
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
  instructors: string;
  outcomes: string[];
  /** Innovate UK technology readiness levels, "low-high". */
  trl: string;
  categories: TrackId[];
  sectors: string[];
  partnership?: { name: string; logo: string };
}

export const PROGRAMMES: readonly Programme[] = [
  // ── AI agents ──
  {
    slug: "securing-ai-agents",
    featured: true,
    title: "Securing AI Agents",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "Map what your agents can reach, test it with a red-team exercise, and leave with prioritised fixes.",
    description: "Every AI agent you deploy can read, decide and act on your behalf. Map what yours can reach, then test it: threat modelling, prompt injection, agent identity and permissions, human approval for high-risk actions, and a red-team exercise on a workflow you bring. Worked examples come from VisionFlow, the open-source agent stack he created, where agents hold their own cryptographic identities and people approve changes to shared knowledge. Led by Dr John O'Hare.",
    instructors: "Dr John O'Hare, with John Donlon on network and cloud infrastructure",
    outcomes: ["Agent threat model", "Permissions and approval design", "Red-team findings with prioritised fixes"],
    trl: "4-7",
    categories: ["secure-infrastructure", "operationalise-ai"],
    sectors: ["defence", "manufacturing"],
  },
  {
    slug: "ai-commander",
    featured: true,
    title: "AI Commander Week",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "Design, build and deploy a system of several agents, with people in the right places.",
    description: "Agentic architecture, multi-agent orchestration, LLM integration, production deployment, and human-AI collaboration interfaces.",
    instructors: "Pete Woodbridge (CTO), Dr John O'Hare, Jing Li, Kriss Dunk",
    outcomes: ["Working multi-agent system", "Production deployment pipeline", "Strategic AI roadmap"],
    trl: "3-7",
    categories: ["operationalise-ai"],
    sectors: ["defence", "manufacturing"],
  },
  // ── Enterprise Innovation ──
  {
    slug: "enterprise-residency",
    title: "Enterprise Innovation Residency",
    duration: "1-3 Days",
    format: "Residential, bespoke",
    summary: "Strategy briefings, hands-on demonstrations and roadmap work, scoped to your industry and challenge.",
    description: "Tailored executive experience combining strategic AI briefings, hands-on technology demonstrations, innovation facilitation, team building, and strategic roadmap development. Every engagement is scoped to your industry and challenge.",
    instructors: "Dr Jessica Symons (VisioningLab), Dr John O'Hare, Dr Andy Bennett, plus domain specialists",
    outcomes: ["Innovation strategy document", "Technology adoption roadmap", "Proof-of-concept prototypes"],
    trl: "5-8",
    categories: ["scale-innovation", "operationalise-ai"],
    sectors: ["construction", "defence", "manufacturing"],
    partnership: { name: "VisioningLab", logo: "/images/partners/visioninglab-dark.png" },
  },
  {
    slug: "enterprise-intro",
    featured: true,
    title: "Introduction to Enterprise Innovation using AI",
    duration: "1 Day",
    format: "Open or private, up to 12",
    summary: "A practical day for working out where AI fits in your organisation, ending with a roadmap.",
    description: "Tailored 'hack' day for individuals and teams to explore the potential for using AI in their organisations. Combines AI strategy exploration, hands-on demonstrations, innovation facilitation, and roadmap development.",
    instructors: "Dr Jessica Symons (VisioningLab), Dr John O'Hare, plus domain specialists",
    outcomes: ["Insight into AI potential for your organisation", "AI adoption roadmap", "Proof-of-concept prototypes"],
    trl: "5-8",
    categories: ["scale-innovation"],
    sectors: ["construction", "defence", "manufacturing", "media"],
    partnership: { name: "VisioningLab", logo: "/images/partners/visioninglab-dark.png" },
  },
  // ── Geospatial & Space Data ──
  {
    slug: "geo-earth-observation",
    title: "Geospatial AI & Earth Observation",
    duration: "1-3 Days",
    format: "Residential, up to 8",
    summary: "Deep learning on satellite imagery: classification, change detection and feature extraction.",
    description: "Satellite imagery analysis with deep learning, multi-spectral classification, change detection, and geospatial feature extraction. Integrating Sentinel, Landsat, and commercial EO data with AI pipelines for environmental monitoring, agriculture, and infrastructure assessment.",
    instructors: "Dr Andy Bennett (PhD Geology), Dr John O'Hare, plus domain specialists",
    outcomes: ["EO data processing pipeline", "Geospatial AI classification model", "Change detection workflow"],
    trl: "3-7",
    categories: ["data-decisions", "operationalise-ai"],
    sectors: ["construction", "defence", "manufacturing"],
  },
  {
    slug: "geo-digital-twins",
    title: "Space Data Analytics & Digital Twins",
    duration: "1-3 Days",
    format: "Residential, up to 8",
    summary: "Digital twins built from satellite, drone, LiDAR and Gaussian splatting data.",
    description: "Building digital twin environments from satellite, drone survey, LiDAR, and Gaussian splatting capture data. Real-time geospatial dashboards, predictive environmental modelling, and cloud-native geospatial stacks.",
    instructors: "Dr Andy Bennett (PhD Geology), Dr John O'Hare, Pete Woodbridge",
    outcomes: ["Geospatial digital twin prototype", "Predictive environmental model", "Cloud-native GIS deployment"],
    trl: "3-7",
    categories: ["data-decisions", "immersive-experiences"],
    sectors: ["construction", "defence", "manufacturing"],
  },
  {
    slug: "drone-gaussian",
    title: "Drone Survey & Gaussian Capture",
    duration: "1-3 Days",
    format: "Residential, up to 8",
    summary: "Drone survey from flight planning and CAA rules to photo-realistic 3D reconstruction.",
    description: "End-to-end drone survey operations for terrain mapping, environmental monitoring, and site inspection. Combines photogrammetry, LiDAR processing, and Gaussian splatting to produce photo-realistic 3D reconstructions from aerial capture data. Covers CAA regulations, flight planning, and data processing pipelines.",
    instructors: "Dr Andy Bennett (PhD Geology), Dr John O'Hare, Will Sheridan, Zack Lewis",
    outcomes: ["Drone survey capture workflow", "Gaussian splat terrain reconstruction", "Photogrammetry processing pipeline"],
    trl: "3-7",
    categories: ["data-decisions", "immersive-experiences", "creative-production"],
    sectors: ["construction", "defence", "manufacturing"],
  },
  {
    slug: "location-intelligence",
    title: "Location Intelligence for Enterprise",
    duration: "1 Day",
    format: "Open or private, up to 12",
    summary: "A practical introduction to spatial data for site selection, supply chains and risk.",
    description: "Practical introduction to geospatial AI for business decision-making. Spatial data strategy, location analytics, supply chain optimisation, site selection, and environmental risk assessment using accessible tools and open data.",
    instructors: "Dr Andy Bennett (PhD Geology), Dr John O'Hare, plus domain specialists",
    outcomes: ["Location intelligence strategy", "Spatial analytics proof-of-concept", "Open data integration roadmap"],
    trl: "3-7",
    categories: ["data-decisions", "scale-innovation"],
    sectors: ["construction", "manufacturing"],
  },
  // ── Knowledge graphs & neural capture ──
  {
    slug: "visionclaw",
    featured: true,
    title: "VisionClaw Power User",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "Build and query 3D knowledge graphs with teams of AI agents, on your own hardware.",
    description: "Ontology-grounded 3D knowledge graphs, built and queried by autonomous AI agent teams. OWL 2 EL reasoning, GPU-accelerated graph physics, and immersive XR visualisation, deployed on-premise.",
    instructors: "Pete Woodbridge (CTO), Kriss Dunk, Jing Li",
    outcomes: ["Deployed knowledge graph system", "OWL 2 EL ontology pipeline", "GPU-accelerated 3D visualisation"],
    trl: "3-7",
    categories: ["operationalise-ai", "secure-infrastructure"],
    sectors: ["defence", "manufacturing"],
  },
  {
    slug: "neural-content",
    title: "Neural Content Creation",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "Gaussian splatting, NeRF and photogrammetry pipelines for production assets.",
    description: "Gaussian splatting capture, NeRF implementation, photogrammetry pipelines, and real-time neural rendering for production assets.",
    instructors: "Will Sheridan, Zack Lewis, James Berry",
    outcomes: ["Neural rendering pipeline", "Production-ready 3D assets", "Capture methodology"],
    trl: "3-7",
    categories: ["immersive-experiences", "creative-production", "data-decisions"],
    sectors: ["media", "construction"],
  },
  // ── Immersive & XR ──
  {
    slug: "virtual-production",
    title: "Virtual Production Master",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "LED volume work in Unreal Engine: camera tracking, motion control and compositing.",
    description: "LED volume operations, Unreal Engine for real-time production, motion control, camera tracking, real-time compositing, and colour science.",
    instructors: "Pete Woodbridge, Roger McKinley, Thadeous Letitia, Bradley Harris",
    outcomes: ["End-to-end VP workflow", "ICVFX pipeline", "Production-ready skills"],
    trl: "4-7",
    categories: ["immersive-experiences", "creative-production"],
    sectors: ["media"],
  },
  {
    slug: "xr-intensive",
    title: "XR Innovation Intensive",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "Vision Pro and Quest development for industrial training and mixed-reality interfaces.",
    description: "Apple Vision Pro and Meta Quest development, industrial XR training systems, mixed reality interface design, and healthcare/engineering applications.",
    instructors: "Dr Arpana Sherpa (PhD), Christian Frost, Dr David Tully, Lewis Hackett",
    outcomes: ["XR application prototype", "Cross-platform deployment", "Industrial training system"],
    trl: "4-7",
    categories: ["immersive-experiences", "scale-innovation"],
    sectors: ["manufacturing", "defence", "media"],
  },
  {
    slug: "digital-human",
    title: "Digital Human & MoCap",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "Motion capture, performance retargeting, MetaHuman creation and real-time animation.",
    description: "Motion capture system operation, performance capture and retargeting, MetaHuman creation, and real-time character animation.",
    instructors: "Bradley Harris, Garth Williams, Christian Frost",
    outcomes: ["MoCap pipeline", "Digital human assets", "Real-time animation setup"],
    trl: "4-7",
    categories: ["immersive-experiences", "creative-production"],
    sectors: ["media"],
  },
  // ── Infrastructure & Trust ──
  {
    slug: "cyber-infra",
    title: "Cyber Infrastructure",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "Network architecture, zero-trust security, and cloud and hybrid infrastructure.",
    description: "Enterprise network architecture, zero-trust security implementation, and cloud and hybrid infrastructure.",
    instructors: "John Donlon and team",
    outcomes: ["Security architecture blueprint", "Zero-trust implementation", "Incident response playbook"],
    trl: "3-6",
    categories: ["secure-infrastructure"],
    sectors: ["defence", "manufacturing"],
  },
  {
    slug: "decentralised-agents",
    title: "Decentralised Agent Infrastructure",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "Agent identity, payments and private negotiation on Nostr, Bitcoin and Lightning.",
    description: "Bitcoin and Lightning for agent payments, RGB protocol, did:nostr identity for autonomous agents, private contract negotiation, and sovereign agent-first architecture.",
    instructors: "Pete Woodbridge, Kriss Dunk, Jing Li",
    outcomes: ["Decentralised agent system", "did:nostr identity implementation", "Cryptographic payment rails"],
    trl: "3-6",
    categories: ["secure-infrastructure", "operationalise-ai"],
    sectors: ["defence"],
  },
  // ── Creative Technology ──
  {
    slug: "creative-fundamentals",
    title: "Creative Technology Fundamentals",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "Development environments, Git and AI-assisted coding for newcomers and career changers.",
    description: "Development environment setup, Git workflows, AI-assisted development with Claude and Copilot, project structure, and deployment. Designed for career changers and newcomers.",
    instructors: "Pete Woodbridge, Dr Arpana Sherpa, Marcus Sherpa",
    outcomes: ["Full development environment", "Portfolio project", "AI-assisted workflow"],
    trl: "2-5",
    categories: ["creative-production"],
    sectors: ["media"],
  },
  {
    slug: "spatial-audio",
    title: "Spatial Audio Production",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "Dolby Atmos mixing, binaural audio for VR and AR, and field recording.",
    description: "Dolby Atmos mixing and mastering, binaural audio for VR/AR, spatial audio engine implementation, field recording for immersive media.",
    instructors: "Bernard Steer (Dolby Atmos), Noelle Nurdin, Dr Sean Hill",
    outcomes: ["Atmos mix deliverable", "Binaural audio pipeline", "Spatial audio engine"],
    trl: "2-5",
    categories: ["creative-production", "immersive-experiences"],
    sectors: ["media"],
  },
  {
    slug: "engineering-viz",
    title: "Engineering Visualisation",
    duration: "1-3 Days",
    format: "Residential, up to 4",
    summary: "CAE and CFD data turned into real-time, interactive visualisation in Unreal Engine.",
    description: "CAE/CFD data import and optimisation, real-time scientific visualisation in Unreal Engine, interactive simulation interfaces.",
    instructors: "Marco Ghilardi, Dr Sean Hill, Daniel Maktabi",
    outcomes: ["Interactive engineering viz", "Data pipeline", "Nuclear sector application"],
    trl: "2-5",
    categories: ["creative-production", "data-decisions"],
    sectors: ["manufacturing", "defence"],
  },
];

export const FEATURED_PROGRAMMES = PROGRAMMES.filter((p) => p.featured);

export const programmesInTrack = (track: TrackId) =>
  PROGRAMMES.filter((p) => p.categories.includes(track));
