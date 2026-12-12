/**
 * Single serverless entry point for every `/api/*` route.
 *
 * Vercel's Hobby plan allows at most 12 Serverless Functions per deployment, so
 * the individual handlers live in `server/handlers` and are dispatched from
 * here. Keeping one function also means one cold-start and one shared Supabase
 * client per instance.
 */
import categories from '../server/handlers/categories.js';
import collections from '../server/handlers/collections.js';
import collectionProducts from '../server/handlers/collection_products.js';
import education from '../server/handlers/education.js';
import email from '../server/handlers/email.js';
import enquiries from '../server/handlers/enquiries.js';
import health from '../server/handlers/health.js';
import orders from '../server/handlers/orders.js';
import products from '../server/handlers/products.js';
import productMeta from '../server/handlers/product-meta.js';
import projects from '../server/handlers/projects.js';
import quotations from '../server/handlers/quotations.js';
import sitemap from '../server/handlers/sitemap.js';
import sitesettings from '../server/handlers/sitesettings.js';
import upload from '../server/handlers/upload.js';
import webDesignAttachment from '../server/handlers/web-design-attachment.js';
import webDesignEnquiry from '../server/handlers/web-design-enquiry.js';

import adminAudit from '../server/handlers/admin/audit.js';
import adminBootstrap from '../server/handlers/admin/bootstrap.js';
import adminCheck from '../server/handlers/admin/check.js';
import adminInvitations from '../server/handlers/admin/invitations.js';
import adminInvite from '../server/handlers/admin/invite.js';
import adminMembers from '../server/handlers/admin/members.js';
import adminRevokeSession from '../server/handlers/admin/revoke-session.js';
import adminStaffAccept from '../server/handlers/admin/staff-accept.js';

const routes = {
  categories,
  collections,
  collection_products: collectionProducts,
  education,
  email,
  enquiries,
  health,
  orders,
  products,
  'product-meta': productMeta,
  projects,
  quotations,
  sitemap,
  sitesettings,
  upload,
  'web-design-attachment': webDesignAttachment,
  'web-design-enquiry': webDesignEnquiry,
  'admin-audit': adminAudit,
  'admin-bootstrap': adminBootstrap,
  'admin-check': adminCheck,
  'admin-invitations': adminInvitations,
  'admin-invite': adminInvite,
  'admin-members': adminMembers,
  'admin-revoke-session': adminRevokeSession,
  'admin-staff-accept': adminStaffAccept,
};

const aliases = {
  'sitemap.xml': 'sitemap',
};

export default async function handler(req, res) {
  const segments = req.query?.path;
  let route = Array.isArray(segments) ? segments.join('/') : String(segments || '');

  // Fallback for runtimes that do not populate the catch-all parameter.
  if (!route) {
    try {
      const url = new URL(req.url || '/', `https://${req.headers?.host || 'localhost'}`);
      route = url.pathname.replace(/^\/api\/?/, '');
    } catch {
      route = '';
    }
  }

  route = route.replace(/^\/+|\/+$/g, '');
  route = aliases[route] || route;

  const target = routes[route.replace(/\/+$/, '')];

  if (!target) {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    return await target(req, res);
  } catch (error) {
    console.error(`api/${route} failed`, error);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
}
