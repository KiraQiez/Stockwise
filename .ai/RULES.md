# Agent development rules

- Preserve Laravel’s existing entry points, authentication structure, and frontend conventions. Apply the relevant skills and look up version-sensitive APIs through Boost. Follow matching repository rules and use installed package versions.
- Keep writes inside the owning module. Call its public action for cross-module changes. Use the transaction, authorization, and audit rules in the relevant specification before changing a state transition.
- Reuse existing code and UI primitives. Prefer straightforward Laravel and Inertia features. Add abstractions and folders when the implementation needs them. Obtain approval before changing dependencies.
- Keep changes within the requested scope. Preserve unrelated behavior and existing tests. Obtain approval before removing working functionality or running destructive database commands.
- Keep secrets, production data, and sensitive logs out of source, fixtures, and output. Check current authorization on the backend for protected operations.
- Update the relevant authoritative guide when a behavior or decision changes. Follow the existing documentation structure and record meaningful architectural decisions in an ADR.
- Report actual checks, assumptions, limitations, and incomplete work. Mark phases or features complete only when the relevant acceptance criteria are met.

See [Engineering standards](reference/ENGINEERING_STANDARDS.md), [Security](../docs/SECURITY.md), and the [Roadmap](../docs/ROADMAP.md).
