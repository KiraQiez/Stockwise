# Agent workflow

1. **Inspect.** Read the task, working-tree status, matching rules, current routes and data model, nearby code and tests, and the relevant module documents. Verify dependencies before choosing an API.
2. **Plan.** Identify the owner of each write, the public entry point, the expected success and failure outcomes, and the smallest test set that proves the change. Clarify ambiguities that materially change product behavior, architecture, or security.
3. **Implement.** Use normal application entry points. Reuse established code and keep validation, authorization, transactional integrity, and UI feedback connected through the workflow.
4. **Verify.** Run the narrowest relevant tests, then applicable formatting, analysis, type, and build checks. Use an isolated PostgreSQL test database for behavior that depends on real constraints or locks.
5. **Document and report.** Update the relevant source of truth and status when warranted. Report the changes, executed checks, and anything still unverified. Review the [Checklist](CHECKLIST.md).
