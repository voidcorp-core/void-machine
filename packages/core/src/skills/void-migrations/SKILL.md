---
name: void-migrations
description: Zero-downtime Postgres migrations. Two-phase changes, batched backfills, locking analysis, banned DDL patterns, CONCURRENTLY indexes, dev branch test, immutable after merge. Use on DB schema changes.
---

# migrations — voidcorp craftsman edition

A "simple" `ALTER COLUMN ... SET NOT NULL` on a 10M-row Postgres table scans every row under an ACCESS EXCLUSIVE lock and blocks reads and writes until it finishes. A "harmless" `RENAME COLUMN` breaks active requests. This skill encodes the lessons so the first migration in a new project gets them too.

**Attribution**: see `.source`. Foundation: GoCardless "Zero-Downtime Postgres Migrations" + Strong Migrations (Ruby) + Drizzle docs + Neon branching.

---

## The two-phase change pattern

Plan expansion, application rollout, backfill, validation and contraction separately:

1. Add a backwards-compatible schema shape.
2. Deploy compatible readers/writers; account for older instances still running.
3. Backfill in bounded transactions and reconcile concurrent writes.
4. Validate the new data and constraints before relying on them.
5. Switch reads, then stop legacy writes. Confirm all old readers/writers have drained.
6. Remove the legacy shape in a later migration, with the rollback window explicit.

A release count alone proves no compatibility. Constraint tightening must also remain
compatible with every writer still deployed.

---

## Migration PR body — mandatory template

Every migration PR includes:

```markdown
## Migration safety

- **Table affected**: <name>
- **Approximate row count**: <number or "< 1k" / "10k–100k" / "100k–1M" / "1M+">
- **Locking impact**: <AccessExclusiveLock / ShareLock / RowExclusiveLock>
  - Estimated lock duration: <seconds / minutes — be conservative>
  - Acceptable during business hours: <yes / no — if no, schedule>
- **Backfill strategy**: <none / batched 10k per tx / online via pgroll>
- **Rollback plan**: <how to back this out if it fails in prod>
- **Tested on dev branch**: <Neon branch SHA / "pglite — table tiny" / N/A>
```

If any section is missing, the PR is incomplete. No installed hook checks the PR body; `void-code-review` blocks.

---

## Banned DDL patterns

### Every migration sets a lock timeout

Even a fast DDL statement waits for its lock behind long transactions, and every new query on the table queues behind it. Start each migration with a short timeout and retry when it expires:

```sql
SET lock_timeout = '5s';
```

### `NOT NULL` on a large table — two-phase

Since Postgres 11, adding a column with a constant (non-volatile) default stores the default in the catalog and rewrites no row, even with `NOT NULL`:

```sql
-- allowed on Postgres 11+
ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'pending';
```

A volatile default such as `gen_random_uuid()` rewrites the table. `SET NOT NULL` on an existing column scans the whole table under an ACCESS EXCLUSIVE lock. Prove the constraint first with a CHECK; Postgres 12+ then skips that scan. Separate the lock-taking and validation transactions. Distinct files do not suffice if the migrator wraps them together:

```sql
-- migration A
ALTER TABLE orders ADD COLUMN status TEXT;
-- backfill (batched, see below)
-- migration B: brief lock, no scan
ALTER TABLE orders ADD CONSTRAINT orders_status_not_null CHECK (status IS NOT NULL) NOT VALID;
-- migration C: scans under SHARE UPDATE EXCLUSIVE, writes continue
ALTER TABLE orders VALIDATE CONSTRAINT orders_status_not_null;
-- migration D: no scan, the valid CHECK proves it
ALTER TABLE orders ALTER COLUMN status SET NOT NULL;
ALTER TABLE orders DROP CONSTRAINT orders_status_not_null;
```

### `RENAME COLUMN` direct — banned

```sql
-- banned
ALTER TABLE users RENAME COLUMN email TO email_address;
```

Two-phase:

```sql
-- migration A
ALTER TABLE users ADD COLUMN email_address TEXT;
-- deploy code that dual-writes both columns
-- backfill
UPDATE users SET email_address = email WHERE email_address IS NULL AND id BETWEEN $1 AND $2;
-- deploy code that reads from email_address
-- stop legacy writes; wait for every old reader/writer to drain
-- later migration B
ALTER TABLE users DROP COLUMN email;
```

### Column type change on a large table — banned

Forces a full table rewrite + AccessExclusiveLock. Two-phase via new column + backfill + swap + drop.

### `DROP COLUMN` referenced by active code — banned

Deploy code that ignores the column FIRST. Confirm old readers/writers have drained,
then DROP in a later migration; preserve the agreed rollback window.

### `CREATE INDEX` (blocking) on large table — banned

```sql
-- banned
CREATE INDEX orders_status_idx ON orders (status);
-- only outside a transaction block, using the verified execution path
CREATE INDEX CONCURRENTLY orders_status_idx ON orders (status);
```

`CONCURRENTLY` avoids the lock that blocks ordinary writes, but it can wait on transactions
and leave an invalid index after failure. Verify completion and plan recovery.
PostgreSQL forbids it inside a transaction block. Inspect the actual migrator, driver and
transaction scope before editing generated SQL. If that path is transactional, use an
existing approved nontransactional deployment step or stop the index operation pending
that decision. Do not invent a runner or disable transactions for unrelated migrations.
A normal index on a new, unexposed table can be appropriate.
See [PostgreSQL 17 CREATE INDEX](https://www.postgresql.org/docs/17/sql-createindex.html).

### Foreign keys and enum changes

For foreign keys, `NOT VALID` separates initial enforcement from scanning existing rows.
It does not remove locking: PostgreSQL 17 takes SHARE ROW EXCLUSIVE on both tables when
adding the key, then SHARE UPDATE EXCLUSIVE on the altered table during validation.
Verify transaction separation and the target version's restrictions.
For enums, check the exact PostgreSQL syntax and ensure deployed readers/writers accept
all values encountered during rollout; generated SQL alone cannot prove compatibility.

### Modifying a merged migration — banned

Fix forward via a new migration. Existing environments have already applied the original; mutating it would diverge state.

No installed hook detects an edit to a merged migration; check the diff in review.

---

## Backfill discipline

Use the project's existing database API, with bounded batches and a separate transaction
per batch. Choose batch size and time limits from representative volume and contention.
Keep progress durable or make reprocessing safe; an in-memory cursor does not survive restart.
Reconcile rows changed by concurrent writers before declaring the backfill complete.
Log progress without row contents through `void-observability`. Do not hide the full backfill
inside the schema migrator's transaction.

---

## Drizzle: installed versions and execution path

1. Identify PostgreSQL, ORM, Kit, driver and the migration entry point from the consumer's
   lockfile, scripts and configuration. Read their matching official documentation.
2. Use that project's installed generation and validation commands. Inspect generated SQL,
   migration order and transaction boundaries; generation is not a rollout safety proof.
3. Match application types to the data each deployed version can actually read. Do not
   declare `.notNull()` while existing rows can still be null. Preserve deployed migration
   history; never reorder or edit it to force the desired diff.
4. Verify the real migrator's transaction behavior, including whether several files share
   one transaction. Follow the index restriction above; changing SQL alone cannot fix it.
5. Apply the reviewed migration to the authorized dev/local database before integration
   and E2E tests. Run those tests against that same migrated database.

Version limits matter: [ORM 0.31.0](https://orm.drizzle.team/docs/latest-releases/drizzle-orm-v0310)
documented `.concurrently()` with Kit 0.22.0 or higher;
[ORM/Kit 1.0.0-rc.6](https://orm.drizzle.team/docs/latest-releases/drizzle-orm-v1rc6)
removed it because migrations run in transactions. These are historical API boundaries,
not recommended versions or proof of the consumer's installed migrator.

Dev/local application belongs to the implementation cycle. Production application belongs
to the human-approved deployment pipeline after review and merge, never to the worker or
this session. An unavailable authorized dev target is a missing proof, not permission to
use production.

---

## Testing migrations

### Integration tests (composes with `void-tdd`)

Use the actual migration entry point against an isolated dev/local database with existing
rows. Verify preserved data, expected constraints, compatible application reads/writes,
backfill interruption/restart and failure recovery where affected. Small local fixtures
can establish data behavior; they cannot establish production lock duration or throughput.

### Lock-impact dry run

For lock-sensitive migrations, use representative volume and concurrent traffic on an
authorized dev database. Observe blocked queries and locks during the actual migrator run;
compare the result with the declared lock and time budgets.

---

## Rollback

Forward-only is the default — but every migration PR states a rollback plan, even if it is "create a new migration that reverses the change."

Some changes cannot be cleanly reversed (data loss on `DROP COLUMN`). Document that explicitly: "Rollback: only via point-in-time restore; this migration is one-way."

---

## When to escalate to online schema change tooling

For tables > 100M rows or critical 24/7 surface, even two-phase may have a window of concern. Options:

- **pgroll** (Xata) — multi-version schema, allows reading old shape while new shape exists
- **pg_repack** — for table rewrites without lock
- **pt-osc** — Percona, MySQL-flavor (we are Postgres, so less relevant)

Adopt an escape hatch only after measuring why the existing migration path cannot meet its budget.

---

## Composition with other skills

- **With `void-tdd`**: integration tests on pglite or Neon dev branch BEFORE merge.
- **With `void-observability`**: structured logs at backfill progress; capture `pg_stat_activity` for long migrations.
- **With `void-security`**: migration logs MUST NOT include PII.
- **With `void-code-review`**: dimension `correctness` includes "lock analysis present, banned patterns absent, two-phase where required."
- **Commit rationale**: migration commits' "why" mentions the linked plan + the two-phase decomposition if applicable.
- **With `void-ticket`**: multi-migration schema changes flow through brainstorm + plans.
- **With `void-domain-driven-design`**: schema changes are downstream of aggregate / value object decisions.

---

## Enforcement

No migration hook is installed. Hand the banned DDL above to Squawk in the project's CI,
on the SQL actually selected for deployment. Start from `references/squawk.toml`: copy it
to the repository root as `.squawk.toml`, set `pg_version` to production's version and
`assume_in_transaction` to how the real migrator runs, then run `squawk` on the migration
files. Keep every default rule; silence one statement with a `-- squawk-ignore <rule>`
comment that says why. Migration D above is one: after the CHECK is validated, `SET NOT
NULL` scans nothing and the dropped CHECK is redundant, yet Squawk reports
`adding-not-nullable-field` and `ban-drop-constraint`. This repository runs
that reference against unsafe and safe SQL in its own CI, pinned to Squawk 2.75.0.

Squawk cannot see a transaction the reference does not declare, report a concurrent index
that is alone in its file, prove a real lock duration, establish backfill completion or show compatibility between application
deployments. Those stay with the steps above and with review.

---

## Anti-rules

- MUST NOT auto-apply migrations on push to main (manual deploy approval).
- MUST NOT amend a merged migration.
- MUST NOT decide schema design (DDD's call).
- MUST NOT skip the PR body template, even for "tiny" migrations.
- MUST NOT silently allow banned DDL patterns.
- MUST NOT skip the dev-branch test step.

---

## When you are stuck

| Problem | Solution |
|---|---|
| Migration too risky for two-phase | Consider pgroll for multi-version schema. |
| Backfill takes hours | Smaller batch size, run during off-peak, or pgroll. |
| Cannot test on dev branch (no snapshot) | Use anonymized prod snapshot via Neon branching, or pglite for small tables. |
| Need to fix a merged migration | Forward only — new migration that fixes. |
| Locking analysis unclear | Run on dev branch with `pg_stat_activity` snapshot. |

---

## Final rule

```
Every migration → compatible rollout, bounded backfill, verified migrator transactions and index path,
                  dev branch tested, PR template complete, immutable after merge.
Otherwise → it is not voidcorp migrations.
```

The cheapest place to catch a downtime-inducing migration is before merge.
