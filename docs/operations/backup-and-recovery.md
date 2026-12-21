# Backup & Recovery

- Frontend stateless web application requires no durable local disk persistence; session cookies rely on Supabase Auth SSR tokens and reservation state lives in server-side Postgres/storage.
- Database migration scripts (`supabase/migrations/*.sql`), restore verification scripts (`scripts/restore-verification.ts`), and recovery procedures (`ops/recovery/restore-validation.md`, `ops/runbooks/backup-restore.md`) remain frozen `0`-byte placeholders awaiting the backend/database implementation phase.
