// src/data/workshop-meta.ts
//
// The free self-study pathway: how the modules in public/data/workshops/ are
// titled, described and grouped into phases. The generator only sees folder
// names (e.g. `01 - Morning Vscode Setup`), so titles and order are curated
// here. Lessons are not listed here: they come from each module's manifest.
//
// WORKSHOP_META keys are the folder ids in src/data/workshop-list.json and in
// useWorkshopProgress storage. Both pages in src/pages/Workshop*.tsx read this.

export type WorkshopDifficulty = "beginner" | "intermediate" | "advanced";

export interface WorkshopMeta {
  title: string;
  /** One line on what the module covers. */
  description: string;
  difficulty: WorkshopDifficulty;
  /** Estimated hours of self-study. */
  hours: number;
}

export const WORKSHOP_META: Record<string, WorkshopMeta> = {
  "workshop-00-infra": { title: "Infrastructure setup", description: "Git, GitHub, VS Code and Claude Code basics.", difficulty: "beginner", hours: 2 },
  "workshop-01-morning-vscode-setup": { title: "VS Code setup", description: "Configure VS Code with AI extensions and tools.", difficulty: "beginner", hours: 3 },
  "vscode-learning-pathway": { title: "VS Code learning pathway", description: "A reference to VS Code, from shortcuts to remote development.", difficulty: "beginner", hours: 3 },
  "workshop-01-afternoon-visual-version-control": { title: "Visual tools and version control", description: "Mermaid diagrams, visual Git tools and GitHub workflows.", difficulty: "beginner", hours: 3 },
  "workshop-02-morning-ai-api-access": { title: "Direct AI API access", description: "Connect to the OpenAI, Anthropic and Gemini APIs.", difficulty: "intermediate", hours: 3 },
  "workshop-02-afternoon-vibe-coding": { title: "Vibe coding", description: "Build applications by describing them to an AI in plain language.", difficulty: "intermediate", hours: 3 },
  "workshop-08-claude-code": { title: "Claude Code", description: "Installation, CLAUDE.md, MCP servers, hooks and subagents.", difficulty: "intermediate", hours: 6 },
  "workshop-03-morning-local-ai": { title: "Local AI models", description: "Run models on your own machine with Ollama and LM Studio.", difficulty: "intermediate", hours: 3 },
  "workshop-03-afternoon-rag-system": { title: "RAG systems", description: "Retrieval-augmented generation over your own documents.", difficulty: "intermediate", hours: 3 },
  "workshop-07-docker-containers": { title: "Docker and containers", description: "Docker, Dev Containers and remote development.", difficulty: "intermediate", hours: 6 },
  "workshop-04-morning-ai-agents": { title: "Specialised AI agents", description: "Create agents for one job using the ReAct pattern.", difficulty: "advanced", hours: 3 },
  "workshop-04-afternoon-orchestration": { title: "Agent orchestration and safety", description: "Coordinate several agents with cost controls and approval steps.", difficulty: "advanced", hours: 3 },
  "workshop-06-codex": { title: "AI coding ecosystem", description: "Codex and other coding assistants, with their security and ethical limits.", difficulty: "advanced", hours: 4 },
  "workshop-05-morning-qa-automation": { title: "QA and automation", description: "Automated testing, CI/CD and AI-assisted quality checks.", difficulty: "intermediate", hours: 3 },
  "workshop-05-afternoon-publishing": { title: "Publishing your work", description: "Deploy and document what you have built.", difficulty: "intermediate", hours: 3 },
  "workshop-10-seo-ai-discoverability": { title: "SEO and AI discoverability", description: "Crawling, structured data, AI crawler controls and answer engines.", difficulty: "intermediate", hours: 6 },
};

export interface Phase {
  id: string;
  title: string;
  summary: string;
  /** Module ids, in study order. */
  modules: string[];
  /** A related paid programme, linked under the phase. */
  related?: { to: string; label: string };
}

export const PHASES: Phase[] = [
  {
    id: "foundations",
    title: "Foundations",
    summary: "Set up the tools: an editor, Git and GitHub, and the extensions you will use afterwards.",
    modules: ["workshop-00-infra", "workshop-01-morning-vscode-setup", "vscode-learning-pathway"],
  },
  {
    id: "visual-docs",
    title: "Diagrams and version control",
    summary: "Draw your system as text, and work with branches and reviews.",
    modules: ["workshop-01-afternoon-visual-version-control"],
  },
  {
    id: "ai-apis",
    title: "AI APIs and vibe coding",
    summary: "Call the models directly, then build small applications in conversation with them.",
    modules: ["workshop-02-morning-ai-api-access", "workshop-02-afternoon-vibe-coding"],
  },
  {
    id: "claude-code",
    title: "Claude Code",
    summary: "Anthropic’s agentic coding tool, from first run to multi-agent workflows.",
    modules: ["workshop-08-claude-code"],
  },
  {
    id: "local-ai",
    title: "Local AI and retrieval",
    summary: "Keep data on your own hardware, and answer questions from your own documents.",
    modules: ["workshop-03-morning-local-ai", "workshop-03-afternoon-rag-system"],
  },
  {
    id: "docker",
    title: "Containers",
    summary: "Environments that behave the same on every machine.",
    modules: ["workshop-07-docker-containers"],
  },
  {
    id: "agents",
    title: "AI agents",
    summary: "Give an agent a job, limit what it can do, and coordinate more than one.",
    modules: ["workshop-04-morning-ai-agents", "workshop-04-afternoon-orchestration"],
    related: { to: "/agent-security", label: "Agent security for teams" },
  },
  {
    id: "coding-ecosystem",
    title: "Coding assistants",
    summary: "The wider field of AI coding tools, and what to check before relying on one.",
    modules: ["workshop-06-codex"],
  },
  {
    id: "qa-publishing",
    title: "Testing and publishing",
    summary: "Test what you have built, then ship and document it.",
    modules: ["workshop-05-morning-qa-automation", "workshop-05-afternoon-publishing"],
  },
  {
    id: "discoverability",
    title: "Being found",
    summary: "Make what you publish findable by search engines and answer engines.",
    modules: ["workshop-10-seo-ai-discoverability"],
  },
];

/** Every module id in study order. */
export const MODULE_ORDER = PHASES.flatMap((phase) => phase.modules);

export const modulePath = (id: string) => `/workshops/${id}`;
