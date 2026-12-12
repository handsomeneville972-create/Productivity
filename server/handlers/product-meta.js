import supabase from '../lib/db-client.js';

/**
 * Server-side product metadata for search crawlers and AI agents.
 *
 * A product page is a React app. Without JavaScript, a crawler only sees the
 * homepage title, the homepage description and the homepage canonical — the
 * per-product title, price and Product schema are added later by the browser.
 * Many crawlers never run JavaScript, so they never see the product at all.
 *
 * This handler reads the product from the database, builds the same title,
 * description and Product/Offer schema the page builder uses, and returns
 * that as a head fragment. vercel.json sends /product/<slug> to it. The
 * fragment alone is not a page, so proxy.js fetches it, drops it into the
 * built index.html just before </head>, and serves the combined document:
 * index.html builds first, so the fragment must carry the real title,
 * description and canonical (they are the ones a crawler reads).
 *
 * The tags are marked data-server-meta. When the app loads on a product page
 * it sets its own tags (src/lib/seo.ts) and removes the server copies, so a
 * browser visitor never sees two titles or duplicate schema. If anything
 * fails, the handler returns an empty fragment and the page falls back to the
 * normal homepage tags.
 *
 * Access: GET /api/product-meta?slug=<slug>
 */

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_APP_URL || 'https://www.scorptec.shop').replace(/\/+$/, '');
const SITE_NAME = 'SCORPTEC';
export const SITE_URL = SITE;

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[<>&"']/g, (ch) => (
    { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

function escapeJsonForHtml(json) {
  // Keep the JSON valid while preventing a "</script>" breakout.
  return json.replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function formatKES(n) {
  return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(Number(n) || 0);
}

function absoluteUrl(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  return v.startsWith('http') ? v : `${SITE}${v.startsWith('/') ? v : `/${v}`}`;
}

/**
 * Full product label without the brand repeated. Most product names already
 * start with the brand ("HP EliteBook 840 G8"), so prefixing the brand field
 * again reads "HP HP EliteBook 840 G8". Brands repeat only when the name
 * does not already start with them, case-insensitively.
 */
export function productTitle(product) {
  const name = String(product?.name || '').trim();
  const brand = String(product?.brand || '').trim();
  if (!name) return brand;
  if (!brand) return name;
  return name.toLowerCase().startsWith(brand.toLowerCase()) ? name : `${brand} ${name}`;
}

/** Standard description line used in the title, meta description and schema. */
export function productPerfLine(product) {
  return `${productTitle(product)} — ${[product.processor, product.ram, product.storage, product.graphics].filter(Boolean).join(' ')}`
    .replace(/\s+/g, ' ')
    .trim();
}

/** Must match the SEO effect in src/pages/ProductDetailPage.tsx exactly. */
export function productSeo(product, slug) {
  const perf = productPerfLine(product);
  const price = product.original_price && product.original_price > product.price
    ? `${formatKES(product.price)} (was ${formatKES(product.original_price)})`
    : formatKES(product.price);
  const desc = `${perf}. Condition: ${product.condition || ''}. ${price}. ${product.stock > 0 ? `${product.stock} in stock` : 'Currently out of stock'}. ${product.warranty_months}-month warranty, Paystack (KES) and countrywide delivery from SCORPTEC, Westlands, Nairobi.`;
  return {
    title: `${productTitle(product)} for sale in Kenya — ${desc.slice(0, 60)}`,
    description: desc.slice(0, 300),
    path: `/product/${slug}`,
    image: absoluteUrl(product.image) || undefined,
  };
}

export function productSchema(product, slug) {
  const condition = String(product.condition || '');
  const itemCondition = condition === 'New' || condition === 'Brand New'
    ? 'https://schema.org/NewCondition'
    : condition.includes('Refurb')
      ? 'https://schema.org/RefurbishedCondition'
      : 'https://schema.org/UsedCondition';
  const images = [product.image, ...(Array.isArray(product.images) ? product.images : [])]
    .filter(Boolean)
    .map(absoluteUrl);

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || productPerfLine(product),
    image: images,
    ...(product.sku ? { sku: product.sku } : {}),
    ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand } } : {}),
    ...(product.category ? { category: product.category } : {}),
    ...(product.condition ? { itemCondition } : {}),
    ...(product.rating && product.rating > 0
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating, bestRating: 5, reviewCount: 1 } }
      : {}),
    offers: {
      '@type': 'Offer',
      url: `${SITE}/product/${slug}`,
      priceCurrency: 'KES',
      price: product.price,
      ...(product.original_price && product.original_price > product.price
        ? {
            priceSpecification: {
              '@type': 'PriceSpecification',
              price: product.price,
              priceCurrency: 'KES',
              validFrom: new Date().toISOString().slice(0, 10),
              validThrough: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
            },
          }
        : {}),
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition,
      seller: { '@type': 'Organization', name: SITE_NAME, url: SITE },
    },
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE}/shop` },
      ...(product.category
        ? [{ '@type': 'ListItem', position: 3, name: product.category, item: `${SITE}/shop/${product.category.toLowerCase()}` }]
        : []),
      ...(product.brand
        ? [{ '@type': 'ListItem', position: 4, name: product.brand, item: `${SITE}/shop/${String(product.category || '').toLowerCase()}?brand=${encodeURIComponent(product.brand)}` }]
        : []),
      { '@type': 'ListItem', position: 5, name: product.name },
    ],
  };

  return [schema, breadcrumb];
}

/**
 * Head fragment injected into the product page HTML. The tags come first so a
 * crawler that stops reading early still sees them; the JSON-LD follows.
 */
export function buildProductMetaFragment(product, slug) {
  const seo = productSeo(product, slug);
  const fullTitle = seo.title.includes(SITE_NAME) ? seo.title : `${seo.title} | ${SITE_NAME}, an association of C. Levi Company`;
  const canonical = absoluteUrl(seo.path);
  const image = seo.image || `${SITE}/scorptec-logo.png`;
  const [productJson, breadcrumbJson] = productSchema(product, slug);

  const lines = [
    `<title data-server-meta>${escapeHtml(fullTitle)}</title>`,
    `<meta name="description" data-server-meta content="${escapeHtml(seo.description)}" />`,
    `<link rel="canonical" data-server-meta href="${escapeHtml(canonical)}" />`,
    `<meta property="og:type" data-server-meta content="product" />`,
    `<meta property="og:url" data-server-meta content="${escapeHtml(canonical)}" />`,
    `<meta property="og:title" data-server-meta content="${escapeHtml(fullTitle)}" />`,
    `<meta property="og:description" data-server-meta content="${escapeHtml(seo.description)}" />`,
    `<meta property="og:image" data-server-meta content="${escapeHtml(image)}" />`,
    `<meta name="twitter:card" data-server-meta content="summary_large_image" />`,
    `<meta name="twitter:title" data-server-meta content="${escapeHtml(fullTitle)}" />`,
    `<meta name="twitter:description" data-server-meta content="${escapeHtml(seo.description)}" />`,
    `<meta name="twitter:image" data-server-meta content="${escapeHtml(image)}" />`,
    `<script type="application/ld+json" data-product-schema>${escapeJsonForHtml(JSON.stringify(productJson))}</script>`,
    `<script type="application/ld+json" data-breadcrumb-schema>${escapeJsonForHtml(JSON.stringify(breadcrumbJson))}</script>`,
  ];
  return lines.join('\n    ');
}

/** Same slug rules as the app: slugified name, name+id, or brand-name. */
export function findProductBySlug(products, slug) {
  if (!slug) return null;
  return (products || []).find((p) =>
    slugify(p.name) === slug ||
    slugify(`${p.name}-${p.id}`) === slug ||
    slugify(`${p.brand}-${p.name}`) === slug,
  ) || null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_ORIGIN || '*');
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const slug = slugify(req.query?.slug || '');
  if (!slug) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).end('');
  }

  let product = null;
  try {
    const { data } = await supabase.from('products').select('*').limit(1000);
    product = findProductBySlug(data || [], slug);
  } catch (error) {
    console.error('product-meta lookup failed', error);
  }

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  if (!product || product.availability === 'Discontinued' || product.is_active === false || product.is_published === false) {
    return res.status(200).end('');
  }
  return res.status(200).end(buildProductMetaFragment(product, slug));
}
