# Starter baseline

## Verified baseline

The project was initialized with the Laravel React starter kit. Dependency versions below are installed versions from planning. Use the checked-in manifests and lockfiles to review changes.

| Area              | Versions and conventions                                                                                                                                                                                                                                              |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PHP               | Local PHP 8.5.12 with PostgreSQL, SQLite, and BCMath support. Laravel 13.44.1, Fortify 1.44.0, Inertia Laravel 3.8.0, Wayfinder 0.1.23.                                                                                                                               |
| Frontend          | React 19.3.1, Inertia React and Vite plugin 3.11.0, TypeScript 5.9.3, Tailwind 4.3.5, Vite+ 1.8.0, Wayfinder Vite plugin 0.1.11. Local Node is 26.13.1. The current CI selects Node 22. The installed tooling supports Node 22 from 22.18.                            |
| Development tools | Boost 2.10.4, Pest 5.3.7, Pest Laravel plugin 5.0.1, Pint 1.32.3, Larastan 3.15.0, Sail 1.71.0.                                                                                                                                                                       |
| Application       | Fortify login, signup, reset, and starter settings. Verification and MFA are disabled. The Inertia app has shared auth, app, and settings layouts, Tailwind tokens, and Radix-based primitives. Wayfinder routes and actions are generated and ignored by Git.        |
| Runtime and CI    | The local application is configured for PostgreSQL. The environment example defaults to SQLite, with database-backed sessions, cache, and queues, and a log mailer. The test suite defaults to in-memory SQLite. CI runs setup, asset build, and `composer ci:check`. |
| Boost             | Boost is configured for Codex and Claude Code. The local MCP command is `php artisan boost:mcp`. The root instructions include Boost-managed guidance.                                                                                                                |
