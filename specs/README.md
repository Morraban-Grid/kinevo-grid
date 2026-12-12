# Specifications

Kinevo follows spec-driven development: every feature starts as a spec, and code is written to satisfy it.

Each feature lives in `specs/NNN-feature-name/` with three files:

1. `spec.md` — what and why: user stories, requirements, acceptance criteria.
2. `plan.md` — how: design decisions, data model, endpoints.
3. `tasks.md` — an ordered checklist of implementation steps.

`specs/openapi.yaml` is the API contract. Update it **before** changing handlers.

Workflow: spec → plan → tasks → implement → verify against acceptance criteria.
