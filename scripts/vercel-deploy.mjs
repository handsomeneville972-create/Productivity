/**
 * Deploy the site to Vercel production with the Vercel REST API.
 *
 * It uploads the source files (the same set Vercel CLI sends), and Vercel runs
 * `npm ci` and `npm run build` on its own machines. The API functions under
 * `api/` and `server/` go up too, so `/api/*` keeps working.
 *
 * Usage:
 *   VERCEL_TOKEN=... bun scripts/vercel-deploy.mjs
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const TOKEN = process.env.VERCEL_TOKEN;
const PROJECT_ID = process.env.VERCEL_PROJECT_ID || 'prj_WYEUiuj5YjqrOhpfz1CAAMWrmflu';
const PROJECT_NAME = process.env.VERCEL_PROJECT_NAME || 'scorptec_comps';
const ROOT = process.cwd();

if (!TOKEN) {
  console.error('VERCEL_TOKEN is missing');
  process.exit(1);
}

const TOP_FILES = [
  'index.html',
  'package.json',
  'package-lock.json',
  'vercel.json',
  'vite.config.ts',
  'tsconfig.json',
  'tsconfig.app.json',
  'tsconfig.node.json',
];
const DIRS = ['api', 'server', 'src', 'public'];
// Serverless entries Vercel must build as functions. api/product-meta.js and
// api/[...path].js are entry points, not static files to copy.

async function walk(dir, out) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out);
    else if (entry.isFile()) out.push(relative(ROOT, full));
  }
}

const paths = [];
for (const f of TOP_FILES) {
  try {
    if ((await stat(join(ROOT, f))).isFile()) paths.push(f);
  } catch {}
}
for (const d of DIRS) {
  const list = [];
  try {
    await walk(join(ROOT, d), list);
    paths.push(...list);
  } catch {}
}
// Do not upload the serverless entry points as plain files: Vercel builds them
// from the same paths, and a file copy would shadow the function.
const FUNCTION_ENTRIES = new Set(['api/product-meta.js', 'api/[...path].js']);
const uploadPaths = paths.filter((p) => !FUNCTION_ENTRIES.has(p.split(sep).join('/')));

const files = [];
for (const p of uploadPaths) {
  const buf = await readFile(p);
  files.push({ file: p.split(sep).join('/'), data: buf.toString('base64'), encoding: 'base64' });
}
console.log(`uploading ${files.length} files`);

const res = await fetch('https://api.vercel.com/v13/deployments?forceNew=1', {
  method: 'POST',
  headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: PROJECT_NAME,
    project: PROJECT_ID,
    target: 'production',
    files,
    projectSettings: {
      framework: 'vite',
      buildCommand: 'npm run build',
      installCommand: 'npm ci',
      outputDirectory: 'dist',
      nodeVersion: '22.x',
    },
  }),
});

const body = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error('deploy failed', res.status, JSON.stringify(body).slice(0, 800));
  process.exit(1);
}
console.log('created', body.id, body.url || '');

const id = body.id;
for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 5000));
  const r = await fetch(`https://api.vercel.com/v13/deployments/${id}`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  const d = await r.json();
  const state = d.readyState || d.status;
  console.log(i, state, d.alias?.[0] || d.url || '');
  if (state === 'READY') {
    console.log('live at', (d.alias || []).join(', ') || d.url);
    process.exit(0);
  }
  if (state === 'ERROR' || state === 'CANCELED') {
    console.error('build error', JSON.stringify(d.errorMessage || d.error || {}).slice(0, 500));
    process.exit(1);
  }
}
console.error('timed out waiting for the build');
process.exit(1);
