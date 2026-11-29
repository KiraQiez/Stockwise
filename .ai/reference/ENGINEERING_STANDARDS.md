# Engineering standards

## Structure and readability

- Follow existing Laravel and React conventions. Check sibling code and installed package versions. Use Laravel generators for new framework files and keep root entry points familiar.
- Give controllers, Form Requests, policies, actions, services, and jobs their distinct responsibilities. Name actions for business operations such as `ReceiveStock` or `ApprovePurchaseOrder`. Type PHP parameters and return values, and use strict TypeScript page and form types.
- Keep the simplest implementation that meets the rule. Reuse existing utilities and extract shared behavior where callers have the same invariant. Introduce interfaces when there are real interchangeable implementations or a clear external boundary.
- Write comments for a rationale the code cannot express directly, such as lock ordering, an unusual constraint, or a security invariant. Use PHPDoc to communicate meaningful array shapes and generics.

## Business and operational behavior

- Validate and authorize at the server boundary. Apply domain invariants in the owning action so they also hold for other callers. Keep cross-module writes behind the published interface.
- Use explicit state transitions and named capabilities. Keep transactional changes and required audit together, and schedule secondary work after commit. Review concurrent retries whenever a use case creates durable state.
- Return field-level validation guidance and safe domain conflict messages. Report unexpected failures with correlation and operation identifiers that support investigation. Handle retries explicitly and preserve the original exception in operational reporting.
- Use exact arithmetic and deliberate query bounds. Review eager loading and indexes on list, report, and worker paths. Use a targeted benchmark against representative data for an expensive change.

## Dependencies and review

Prefer the existing Laravel, Inertia, and starter UI stack. For a proposed addition, document the need, installed-version compatibility, maintenance and security implications, and the existing mechanisms considered. Obtain approval before dependency changes and commit the appropriate lockfile changes when those changes are made.

Review each change for scope, module ownership, authorization, validation, database integrity, failure handling, relevant tests, and supportability. Use Pint for PHP formatting and Vite+ for client formatting and linting. Include evidence from the [quality gate](TESTING.md#quality-gate). Update the affected module guide and record significant architectural decisions in an [ADR](adr/README.md).
