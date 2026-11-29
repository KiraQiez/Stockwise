# Starter baseline

## Verified baseline

The project was initialized with the Laravel React starter kit. This records the installed versions and application behavior observed in Phase 0. Use the checked-in manifests and lockfiles to review changes and the [development guide](../../docs/DEVELOPMENT.md) for current setup.

| Area              | Versions and conventions                                                                                                                                                                                                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PHP               | Local PHP 8.5.12 with PostgreSQL, SQLite, and BCMath support. Laravel 13.44.1, Fortify 1.44.0, Inertia Laravel 3.8.0, Wayfinder 0.1.23.                                                                                                                                           |
| Frontend          | React 19.3.1, Inertia React and Vite plugin 3.11.0, TypeScript 5.9.3, Tailwind 4.3.5, Vite+ 1.8.0, Wayfinder Vite plugin 0.1.11. Local Node is 26.13.1. CI selected Node 22. The installed tooling supports Node 22 from 22.18.                                                   |
| Development tools | Boost 2.10.4, Pest 5.3.7, Pest Laravel plugin 5.0.1, Pint 1.32.3, Larastan 3.15.0, Sail 1.71.0.                                                                                                                                                                                   |
| Application       | Fortify login, signup, reset, and starter settings. Verification and MFA were disabled at this baseline. The Inertia app had shared auth, app, and settings layouts, Tailwind tokens, and Radix-based primitives. Wayfinder routes and actions were generated and ignored by Git. |
| Runtime and CI    | The local application used PostgreSQL. The environment example defaulted to SQLite, with database-backed sessions, cache, and queues, and a log mailer. Tests used in-memory SQLite. CI ran setup, asset build, and `composer ci:check`.                                          |
| Boost             | Boost is configured for Codex and Claude Code. The local MCP command is `php artisan boost:mcp`. The root instructions include Boost-managed guidance.                                                                                                                            |
