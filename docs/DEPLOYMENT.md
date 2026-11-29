# Deployment and recovery

This is the target deployment for the first release. Docker packaging and infrastructure are planned for Phase 8. [Roadmap](ROADMAP.md)

## Runtime

- Build an immutable release with a multi-stage Docker build. Use lockfile-based installs, compile frontend assets during the build, and ship PHP 8.5 with PostgreSQL support and production Composer dependencies. Serve only the public web root.
- Run the web server and PHP process behind a TLS reverse proxy. Supervise a Laravel queue worker and a single scheduler from the same release. Use the database drivers for sessions, cache, and queues. Run scheduling with a single supervised process or a once-per-minute system scheduler.
- Use a managed PostgreSQL 18 instance and a production mail relay for verification, recovery, and notifications. Start with one application host. Document the availability impact of that host and size it using pilot traffic.
- Inject credentials and app settings at runtime. Keep `APP_ENV=production`, `APP_DEBUG=false`, and a stable application key. Configure HTTPS and trusted proxies, secure session cookies, request and worker timeouts, and separate runtime and migration database principals. [Docker multi-stage builds](https://docs.docker.com/build/building/multi-stage/)

## Release procedure

1. Build and identify the image by commit and immutable digest. Pass CI and rehearse the same image and configuration model in staging.
2. Verify database health, backup freshness, schema compatibility with both application versions, and the approved window for any higher-risk migration.
3. Run migrations once using the release principal. Apply backward-compatible schema changes and defer destructive cleanup until dependent code is retired.
4. Roll out the web process, worker, and scheduler. Refresh cached configuration with the deployed environment and gracefully restart or replace workers. Check route health, authenticated availability, queue processing, and an agreed stock workflow in staging.
5. Monitor errors, lock contention, database connections and capacity, queue age and failures, scheduler activity, and mail delivery. Alert on stale backups and queue buildup.

For an application regression, restore the preceding image and restart its worker and scheduler. Verify compatibility with the current schema and reconcile affected operations. Handle destructive or incompatible database recovery through the approved incident procedure. Review idempotency and failure cause before retrying failed jobs.

## Backup and disaster recovery

Use encrypted backups and point-in-time recovery with restricted restore access. Confirm the proposed objectives of 15 minutes maximum data loss and four hours to restore service with the provider, pilot team, and incident owner. Retention, hosting, and mail provider selection are open until provisioning.

Before launch, restore a production-like backup to an isolated environment, verify credentials and schema, reconcile stock snapshots and movements, and confirm key application workflows. Record elapsed time and recovered data age. For a production restore, pause writes and workers, select the recovery point, validate data and schema, reopen traffic in a controlled sequence, and reconcile operations after the recovery point.
