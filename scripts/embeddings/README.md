# scripts/embeddings

These scripts belong to the **agent-memory pipeline**, not the website build.

> **Do not run them as they are (21 December 2026).** They were written for the
> `ruvector-postgres` instance of Agentbox, the agent runtime that has been retired.
> No replacement target is decided. Two of them reach the database through a fixed
> container name, so check the target first.

They sync content embeddings into that instance for agent semantic memory. They are not part of the Vite build, the Cloudflare
Workers deploy, or forum search, and they are not invoked by any `npm` script
or CI workflow. Do not remove them as build debt.
