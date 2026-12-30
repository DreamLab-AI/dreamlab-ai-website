# AI-Powered Knowledge Work - Complete Course Index

## Course Overview

Master AI tools across 10 structured phases — from first setup to production deployment and being found online. This unified curriculum eliminates duplication and follows a single linear progression through every skill a modern knowledge worker needs.

### Target Audience
- Academics & Researchers
- Business Leaders & Consultants
- Government & NGO Professionals
- Creative Professionals & Entrepreneurs
- Anyone working with documents daily

### Course Structure
- **Duration**: 57+ hours (self-paced); residential programmes run one to three days
- **Format**: 10 phases, 16 hands-on workshops
- **Approach**: 60% practical, 40% theory
- **Outcome**: Complete AI-powered professional toolkit

---

## Phase Directory

### Phase 1: Foundations (8 hours)

Set up your AI development environment with VS Code, Git, GitHub, and essential extensions.

| Workshop | Location | Hours |
|----------|----------|-------|
| Infrastructure Setup | [`./workshop-00-infra/`](./workshop-00-infra/) | 2 |
| VS Code as AI Command Centre | [`./workshop-01-morning-vscode-setup/`](./workshop-01-morning-vscode-setup/) | 3 |
| VS Code Learning Pathway | [`./vscode-learning-pathway/`](./vscode-learning-pathway/) | 3 |

**Key Outcome**: Professional AI workspace configured with Git, GitHub, and VS Code extensions.

---

### Phase 2: Visual Documentation & Version Control (3 hours)

Master Mermaid diagrams and deepen your Git skills with visual tools and branching strategies.

| Workshop | Location | Hours |
|----------|----------|-------|
| Visual Tools & Version Control | [`./workshop-01-afternoon-visual-version-control/`](./workshop-01-afternoon-visual-version-control/) | 3 |

**Key Outcome**: Project Gantt chart with version-controlled documentation.

---

### Phase 3: AI APIs & Vibe Coding (6 hours)

Connect directly to AI APIs and master conversational programming — building applications through natural language dialogue.

| Workshop | Location | Hours |
|----------|----------|-------|
| Direct AI API Access | [`./workshop-02-morning-ai-api-access/`](./workshop-02-morning-ai-api-access/) | 3 |
| Vibe Coding Mastery | [`./workshop-02-afternoon-vibe-coding/`](./workshop-02-afternoon-vibe-coding/) | 3 |

**Key Outcome**: Multi-model AI integration and a live website created via conversation.

---

### Phase 4: Claude Code Mastery (6 hours)

Master Claude Code CLI from installation through CLAUDE.md project configuration, MCP servers, hooks, subagents, and workflow orchestration.

| Workshop | Location | Hours |
|----------|----------|-------|
| Claude Code Mastery | [`./workshop-08-claude-code/`](./workshop-08-claude-code/) | 6 |

**Key Outcome**: Full mastery of Anthropic's agentic coding tool.

---

### Phase 5: Local AI & RAG Systems (6 hours)

Run AI models locally with Ollama for complete data privacy. Build retrieval-augmented generation systems that make AI an expert on your own documents.

| Workshop | Location | Hours |
|----------|----------|-------|
| Local AI Models | [`./workshop-03-morning-local-ai/`](./workshop-03-morning-local-ai/) | 3 |
| RAG System Implementation | [`./workshop-03-afternoon-rag-system/`](./workshop-03-afternoon-rag-system/) | 3 |

**Key Outcome**: Private AI running locally with a personal knowledge base.

---

### Phase 6: Docker & Containers (6 hours)

Master Docker fundamentals, VS Code Dev Containers for reproducible environments, and remote Docker for GPU-accelerated development.

| Workshop | Location | Hours |
|----------|----------|-------|
| Docker & Containers | [`./workshop-07-docker-containers/`](./workshop-07-docker-containers/) | 6 |

**Key Outcome**: Reproducible, portable AI development environments.

---

### Phase 7: AI Agents & Orchestration (6 hours)

Create specialised AI agents using the ReAct pattern. Coordinate multi-agent workflows with cost controls, safety measures, and approval chains.

| Workshop | Location | Hours |
|----------|----------|-------|
| Specialised AI Agents | [`./workshop-04-morning-ai-agents/`](./workshop-04-morning-ai-agents/) | 3 |
| Agent Orchestration & Safety | [`./workshop-04-afternoon-orchestration/`](./workshop-04-afternoon-orchestration/) | 3 |

**Key Outcome**: Managed AI team workflows with safety controls.

---

### Phase 8: AI Coding Ecosystem (4 hours)

Survey the full AI coding landscape — Claude Code, Codex CLI, GitHub Copilot, Cursor, Windsurf — with security implications, ethical considerations, and professional practice.

| Workshop | Location | Hours |
|----------|----------|-------|
| AI Coding Ecosystem | [`./workshop-06-codex/`](./workshop-06-codex/) | 4 |

**Key Outcome**: Informed tool selection and secure professional practice.

---

### Phase 9: QA, Publishing & Capstone (6 hours)

Build automated testing pipelines with AI-powered quality engineering tools including [Agentic QE Fleet](https://github.com/proffesor-for-testing/agentic-qe). Master professional publishing workflows for deployment and documentation.

| Workshop | Location | Hours |
|----------|----------|-------|
| QA & Automation | [`./workshop-05-morning-qa-automation/`](./workshop-05-morning-qa-automation/) | 3 |
| Professional Output Suite | [`./workshop-05-afternoon-publishing/`](./workshop-05-afternoon-publishing/) | 3 |

**Key Outcome**: Automated QA pipeline and professional publishing system.

### Phase 10: SEO & AI Discoverability (6 hours)

Make what you publish findable and citable by search engines and AI answer engines. Audit crawling and JavaScript rendering, write valid JSON-LD structured data, set a deliberate policy for AI crawlers (training, search and user-initiated fetches), and structure content so assistants quote it accurately.

| Workshop | Location | Hours |
|----------|----------|-------|
| SEO & AI Discoverability | [`./workshop-10-seo-ai-discoverability/`](./workshop-10-seo-ai-discoverability/) | 6 |

**Key Outcome**: A one-page discoverability audit of your own site, with a crawler policy, validated structured data and a prompt-panel baseline.

---

## Concept Map (ontology-grounded)

How the curriculum's concepts formally relate, drawn from the dreamlab knowledge
graph (Ontology Loom, 8,100+ classes):

- **AI Agent** *requires* Tool Use + Large Language Models + Memory Management;
  *implements* the **ReAct pattern**; *uses* Retrieval-Augmented Generation,
  Function Calling and Chain of Thought; *enables* Automated Planning, Task
  Automation and Multi-Agent Systems. Agents *contrast with* chatbots and
  rule-based systems: they run iterative observe–think–act loops rather than
  single-shot inference. → Phases 3, 4 and 7.
- **Claude** (Anthropic's LLM family) *implements* the **Model Context
  Protocol** and *enables* Tool Use, Conversational AI and Function Calling —
  the foundation Claude Code builds on. → Phases 3–4.
- **Model Context Protocol (MCP)** is an open JSON-RPC 2.0 client–server
  standard connecting LLM hosts to external capability providers (tools,
  resources, prompts); it *enables* agent tool use, context injection and
  multi-agent orchestration. → Phases 4 and 7.
- **Retrieval-Augmented Generation** grounds model output in your own
  documents via vector retrieval — the privacy-preserving pairing with local
  models. → Phase 5.
- **Tool Use** is the load-bearing capability throughout: models invoking
  external functions, APIs and services at inference time. Every phase from 3
  onward exercises it, and Phase 9's agentic QA (test generation, coverage
  analysis, quality gates) is tool use applied to quality engineering.

Watch for **Prompt Injection** (formally *related to* AI Agents in the graph):
any agent that reads untrusted content while holding tool access needs the
safety controls taught in Phase 7.

---

## Prerequisites

### Technical Requirements
- Modern computer (8GB+ RAM)
- Administrative access
- Stable internet connection
- Chrome/Firefox/Edge browser

### Knowledge Requirements
- Basic computer literacy
- Ability to use Word/Google Docs
- No coding experience required

---

## Learning Path

### Recommended Progression
1. **Start Here**: Phase 1 (Foundations)
2. **Build Confidence**: Phases 2-3 (Visual Docs, AI APIs)
3. **Deepen Skills**: Phases 4-6 (Claude Code, Local AI, Docker)
4. **Go Advanced**: Phases 7-8 (Agents, Ecosystem)
5. **Ship It**: Phase 9 (QA, Publishing & Capstone)
6. **Get Found**: Phase 10 (SEO & AI Discoverability)

### Time Investment
- Each phase: 3-8 hours
- Full curriculum: 57+ hours self-paced
- Residential programmes: one to three days ([see the programmes](/programmes/))

---

## Support Resources

### Getting Help
- Workshop Discord channel
- Office hours schedule
- Troubleshooting guides
- Peer community

### Additional Materials
- Video walkthroughs
- Template library
- Code examples
- Best practices guide

---

## Start Your Journey

Ready to transform your professional practice with AI?

**[Begin Phase 1: Foundations →](./workshop-00-infra/)**

---

*Last Updated: 2026-10-10 — Phase 10 (SEO & AI Discoverability) added; concept map grounded via the dreamlab Ontology Loom*
