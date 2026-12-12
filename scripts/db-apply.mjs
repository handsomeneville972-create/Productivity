#!/usr/bin/env node
/**
 * Apply Supabase SQL migrations through the Management API.
 *
 * Usage:
 *   SUPABASE_ACCESS_TOKEN=sbp_xxx node scripts/db-apply.mjs [--dry] [0013_taxonomy]
 *
 * With no file argument every migration runs in order. With an argument only
 * the matching files run, so a single change does not re-seed demo rows.
 *
 * Requires SUPABASE_PROJECT_REF (or defaults to the SCORPTEC production ref).
 * Migrations are applied in filename order; each file runs as a single query.
 * Existing objects are created with IF NOT EXISTS so re-runs are safe, but
 * seeds are upserts and will refresh demo rows.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, '..', 'supabase', 'migrations');
const token = process.env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF || 'blchczeppmsffjoqqnyu';
const dryRun = process.argv.includes('--dry');

if (!token) {
  console.error('SUPABASE_ACCESS_TOKEN is required');
  process.exit(1);
}

// Optional arguments limit the run to matching files, e.g. `0013_taxonomy`.
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const files = (await readdir(migrationsDir))
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .filter((f) => only.length === 0 || only.some((o) => f.startsWith(o)));

for (const file of files) {
  const sql = await readFile(join(migrationsDir, file), 'utf8');
  if (dryRun) {
    console.log(`[dry] ${file} (${sql.length} bytes)`);
    continue;
  }
  const started = Date.now();
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`FAILED ${file} -> ${res.status}\n${text}`);
    process.exit(1);
  }
  console.log(`applied ${file} (${Date.now() - started}ms)`);
}

console.log('All migrations applied.');
