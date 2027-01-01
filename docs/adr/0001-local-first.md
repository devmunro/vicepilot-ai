# ADR 0001 — Local-first console companion
**Status:** accepted · **Date:** 2027-01-01

**Context:** console players need second-screen guidance, have no supported live game data interface, and may use phones without reliable internet. A cloud account or always-on generative model adds friction, processing and cost.

**Decision:** vanilla browser modules, a deterministic domain layer and bundled licensed community map. LocalStorage records manual progress. Separate, optional OpenAI-compatible proxy. No live console hooks, official achievements claim, authentication or tracking. Static deployment supports public demo without paid model dependencies.

**Alternatives:** framework/managed database: greater ecosystem options, but adds build/runtime dependencies and cloud state for no MVP need. Remote map service: smaller host package, but offline availability and privacy depend on another server. Generative-first guidance: richer dialogue, but higher hallucination and cost risk.

**Consequences:** small deployable application with a clear test surface; capture storage quota and manual state limitations; offline lexical guidance rather than open-domain answers. Revisit persistence when larger offline gallery or sync is explicitly approved; preserve source-backed route boundaries.
