# Completion checklist

- [ ] Read relevant rules and inspected existing code and tests.
- [ ] Confirmed scope, module ownership, and affected callers.
- [ ] Checked capability, resource authorization, and validation at the backend entry point where applicable.
- [ ] Preserved transaction, retry, audit, and history guarantees for state changes.
- [ ] Exercised relevant success and failure paths. Used PostgreSQL when concurrency or database semantics matter.
- [ ] Ran applicable formatting, lint, static analysis, type checks, and builds. Recorded what ran and its result.
- [ ] Reviewed the diff for unrelated changes, secrets, and generated files.
- [ ] Updated authoritative documentation and phase status where warranted. Recorded assumptions and open items.
