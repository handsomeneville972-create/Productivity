/**
 * Serves a product page as built index.html plus server-injected head tags.
 *
 * vercel.json rewrites /product/<slug> here. Without JavaScript a crawler
 * would otherwise only see the homepage title, description and canonical:
 * the per-product tags are added by the browser (src/lib/seo.ts), and many
 * crawlers never run JavaScript. This function fetches the built index.html,
 * asks /api/product-meta for the product's fragment, and inserts it before
 * </head>. The React app then takes over normally and replaces those tags
 * with its own on load (it removes the data-server-meta copies first, so the
 * visitor never sees duplicates).
 *
 * Failure mode is safe: if the fragment is empty or a fetch fails, the plain
 * index.html is served, which is exactly what a product page without this
 * function looks like today.
 */
import productMeta from '../server/handlers/product-meta.js';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_APP_URL || 'https://www.scorptec.shop').replace(/\/+$/, '');

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function fetchFragment(req, slug) {
  // Call the handler directly: no HTTP round-trip, no extra function.
  const chunks = [];
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[String(name).toLowerCase()] = value; },
    getHeader(name) { return this.headers[String(name).toLowerCase()]; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = JSON.stringify(body); this.headers['content-type'] = 'application/json'; return this; },
    end(body) { this.body = body == null ? '' : body; return this; },
  };
  try {
    await productMeta({ method: 'GET', query: { slug } }, res);
  } catch {
    return '';
  }
  if (res.statusCode && res.statusCode >= 400) return '';
  return typeof res.body === 'string' ? res.body : String(res.body || '');
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // The slug arrives as ?slug= from the rewrite, but be forgiving about the
  // incoming path so direct hits such as /api/proxy work too.
  let slug = slugify(req.query?.slug || '');
  if (!slug) {
    try {
      const url = new URL(req.url || '/', `https://${req.headers?.host || 'localhost'}`);
      slug = slugify(url.pathname.replace(/^\/product\//, ''));
    } catch { /* keep slug empty */ }
  }

  let html = '';
  try {
    const indexRes = await fetch(`${SITE}/index.html`, { headers: { accept: 'text/html' } });
    if (indexRes.ok) html = await indexRes.text();
  } catch { /* html stays empty; the fallback below still serves a page */ }

  if (!html) {
    // Last resort: redirect to the homepage rather than a blank body. This
    // should not happen because index.html is a static file in the deployment.
    res.setHeader('Location', '/');
    return res.status(302).end();
  }

  const fragment = slug ? await fetchFragment(req, slug) : '';
  // Strip the homepage title, description and canonical from the template:
  // index.html still carries them, and a page with two titles or two
  // canonicals is ambiguous to crawlers. The fragment's tags come last, so
  // they are the ones a crawler reads when both are present.
  const document = fragment && html.includes('</head>')
    ? html
        .replace(/<title[^>]*>[^<]*<\/title>/, '')
        .replace(/<meta name="description"[^>]*>/, '')
        .replace(/<link rel="canonical"[^>]*>/, '')
        .replace('</head>', `${fragment}\n  </head>`)
    : html;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).end(document);
}
