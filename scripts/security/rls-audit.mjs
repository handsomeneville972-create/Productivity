#!/usr/bin/env bun
/**
 * Read-only RLS audit for the Supabase project.
 *
 * Usage: bun scripts/security/rls-audit.mjs <keys-file>
 *
 * Prints, for every public table, whether row level security is on and how many
 * policies protect it, then lists any table that is missing RLS. The access
 * token is read from the keys file and never printed.
 */
import { readFileSync } from 'node:fs';

const keysFile = process.argv[2];
if (!keysFile) {
  console.error('Usage: bun scripts/security/rls-audit.mjs <keys-file>');
  process.exit(1);
}

const text = readFileSync(keysFile, 'utf8');
const pat = text.match(/sbp_[A-Za-z0-9_-]+/)?.[0];
const projectRef = text.match(/project[_ ]?ref[:\s]+([a-z]{20})/i)?.[1] || 'blchczeppmsffjoqqnyu';
if (!pat) {
  console.error('No management token (sbp_...) found in the keys file');
  process.exit(1);
}

const sql = `
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  (select count(*) from pg_policies p
     where p.schemaname = 'public' and p.tablename = c.relname) as policies
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relrowsecurity asc, c.relname;
`;

const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${pat}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: sql }),
});

if (!res.ok) {
  console.error(`Management API error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  process.exit(1);
}

const rows = await res.json();
const off = rows.filter((r) => !r.rls_enabled);
const noPolicy = rows.filter((r) => r.rls_enabled && Number(r.policies) === 0);

console.log(`Tables in public: ${rows.length}`);
console.log(`RLS disabled:     ${off.length}`);
console.log(`RLS on, no policy: ${noPolicy.length}\n`);

if (off.length) {
  console.log('RLS DISABLED:');
  for (const r of off) console.log(`  - ${r.table_name} (policies: ${r.policies})`);
  console.log('');
}
if (noPolicy.length) {
  console.log('RLS ON BUT NO POLICY:');
  for (const r of noPolicy) console.log(`  - ${r.table_name}`);
  console.log('');
}
if (!off.length && !noPolicy.length) {
  console.log('All public tables have RLS enabled and at least one policy.');
}
