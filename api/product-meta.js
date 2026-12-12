/**
 * Vercel serverless wrapper for /api/product-meta.
 *
 * vercel.json rewrites /product/<slug> to this endpoint (see the `has` rule
 * there). The endpoint returns the product title, description and Product
 * schema as a head fragment, which the edge then injects into index.html.
 * This file is the thin entry point Vercel needs; the logic lives in
 * server/handlers/product-meta.js next to the other handlers.
 */
import productMeta from '../server/handlers/product-meta.js';

export default productMeta;
