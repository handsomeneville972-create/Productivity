import supabase from '../lib/db-client.js';

/**
 * `/sitemap.xml` (rewritten from vercel.json) — static core routes plus one
 * entry per purchasable product. Cached at the edge for an hour.
 */

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_APP_URL || 'https://www.scorptec.shop').replace(/\/+$/, '');

const CORE_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/shop', priority: '0.9', changefreq: 'daily' },
  // One entry per category and subcategory in TAXONOMY (src/data/taxonomy.ts).
  ...[
    ['computers-systems', ['computers-systems-laptops', 'computers-systems-desktop-pcs', 'computers-systems-all-in-one-pcs', 'computers-systems-workstations', 'computers-systems-mini-pcs']],
    ['pc-components', ['pc-components-processors', 'pc-components-motherboards', 'pc-components-memory', 'pc-components-graphics-cards', 'pc-components-power-supplies', 'pc-components-cases', 'pc-components-cooling']],
    ['storage-devices', ['storage-devices-internal', 'storage-devices-external', 'storage-devices-usb-flash', 'storage-devices-memory-cards']],
    ['monitors-peripherals', ['monitors-peripherals-monitors', 'monitors-peripherals-keyboards-mice', 'monitors-peripherals-webcams', 'monitors-peripherals-speakers-headsets', 'monitors-peripherals-projectors']],
    ['cables-accessories', ['cables-accessories-display', 'cables-accessories-usb', 'cables-accessories-bags', 'cables-accessories-stands', 'cables-accessories-power', 'cables-accessories-cleaning']],
    ['networking', ['networking-routers-modems', 'networking-switches', 'networking-ethernet']],
    ['printers-office', ['printers-office-printers-scanners', 'printers-office-ink-toner', 'printers-office-paper-supplies']],
    ['software-mobile', ['software-mobile-os-office', 'software-mobile-antivirus', 'software-mobile-smartphones-tablets', 'software-mobile-power-banks', 'software-mobile-gaming']],
  ].flatMap(([group, subs]) => [
    { path: `/shop/${group}`, priority: '0.8', changefreq: 'daily' },
    ...subs.map((s) => ({ path: `/shop/${s}`, priority: '0.7', changefreq: 'weekly' })),
  ]),
  { path: '/computer-finder', priority: '0.7', changefreq: 'monthly' },
  { path: '/compare', priority: '0.6', changefreq: 'monthly' },
  { path: '/components/glossary', priority: '0.6', changefreq: 'monthly' },
  { path: '/upgrade', priority: '0.6', changefreq: 'monthly' },
  { path: '/web-design', priority: '0.8', changefreq: 'weekly' },
  { path: '/web-design/request', priority: '0.7', changefreq: 'monthly' },
];

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[ch]));
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_ORIGIN || '*');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let products = [];
  try {
    const { data } = await supabase
      .from('products')
      .select('name,updated_at,availability')
      .order('updated_at', { ascending: false })
      .limit(1000);
    products = (data || []).filter((p) => p.availability !== 'Discontinued' && slugify(p.name));
  } catch (error) {
    console.error('sitemap product lookup failed', error);
  }

  const urls = [
    ...CORE_ROUTES.map((route) => ({ loc: `${SITE}${route.path}`, priority: route.priority, changefreq: route.changefreq })),
    ...products.map((p) => ({
      loc: `${SITE}/product/${slugify(p.name)}`,
      lastmod: p.updated_at ? new Date(p.updated_at).toISOString().slice(0, 10) : undefined,
      priority: '0.7',
      changefreq: 'weekly',
    })),
  ];

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(({ loc, lastmod, priority, changefreq }) =>
      `<url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}` +
      `<changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`),
    '</urlset>',
  ].join('');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).end(body);
}
