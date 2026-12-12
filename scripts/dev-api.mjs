/**
 * Temporary local-dev bridge: serves the Vercel `/api/*` function and proxies
 * every other request to the running Vite dev server, so the storefront can be
 * opened with live catalogue data. Not part of the app.
 */
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiFile = path.join(root, 'api', '[...path].js');
const { default: apiHandler } = await import(new URL(`file:///${apiFile.replace(/\\/g, '/')}`).href);

const VITE = 'http://127.0.0.1:5199';
const PORT = 5200;

function makeRes() {
  let statusCode = 200;
  const headers = new Headers();
  return {
    headers,
    setHeader(name, value) { headers.set(name, String(value)); },
    status(code) { statusCode = code; return this; },
    json(body) {
      headers.set('content-type', 'application/json; charset=utf-8');
      return new Response(JSON.stringify(body), { status: statusCode, headers });
    },
    send(body) {
      return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status: statusCode, headers });
    },
    end(body) { return new Response(body ?? null, { status: statusCode, headers }); },
  };
}

Bun.serve({
  port: PORT,
  hostname: '127.0.0.1',
  idleTimeout: 60,
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      const segments = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
      let body;
      const raw = request.method === 'GET' || request.method === 'HEAD' ? '' : await request.text();
      if (raw) { try { body = JSON.parse(raw); } catch { body = raw; } }
      const query = Object.fromEntries(url.searchParams.entries());
      const req = {
        method: request.method,
        url: url.pathname + url.search,
        headers: Object.fromEntries(request.headers.entries()),
        body,
        query: { ...query, path: segments },
      };
      const res = makeRes();
      return (await apiHandler(req, res)) || res.end();
    }

    const target = VITE + url.pathname + url.search;
    const upstream = await fetch(target, {
      method: request.method,
      headers: request.headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer(),
      redirect: 'manual',
    });
    return new Response(upstream.body, { status: upstream.status, headers: upstream.headers });
  },
});

console.log(`dev bridge on http://127.0.0.1:${PORT}`);
