import supabase from '../lib/db-client.js';
import { applyCors, requireAdmin, logAudit } from '../lib/auth.js';

// Store settings edited in Admin > Store Settings. The shop reads these on
// every visit (see src/lib/storeSettings.tsx), so a save here is live on the
// next page load. Only the keys listed here may be written.
const ALLOWED_KEYS = new Set([
  'store_name',
  'currency',
  'support_email',
  'whatsapp_number',
  'address',
  'site_url',
  'delivery_fee',
  'logo_url',
  'promo_banner',
]);

const FEE_CITIES = ['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret', 'Default'];

function bad(res, message) {
  return res.status(400).json({ error: message });
}

function cleanString(value, max = 300) {
  return String(value ?? '').trim().slice(0, max);
}

/** Validate one setting value and return the JSON to store, or an error string. */
function validateSetting(key, value) {
  const v = value && typeof value === 'object' ? value : {};
  switch (key) {
    case 'store_name': {
      const text = cleanString(v.text || v.name, 80);
      if (!text) return 'Store name is required';
      return { text };
    }
    case 'currency': {
      const code = cleanString(v.code, 3).toUpperCase() || 'KES';
      const symbol = cleanString(v.symbol, 8) || 'KSh';
      return { code, symbol };
    }
    case 'support_email': {
      const email = cleanString(v.email, 160).toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return 'Enter a valid shop email address';
      return { email };
    }
    case 'whatsapp_number': {
      const number = cleanString(v.number || v.whatsapp, 20).replace(/\D/g, '');
      if (!/^\d{9,15}$/.test(number)) return 'Enter the WhatsApp number as digits, for example 254721113717';
      const out = { number };
      const display = cleanString(v.display || v.whatsappDisplay, 40);
      if (display) out.display = display;
      return out;
    }
    case 'address': {
      const text = cleanString(v.text || v.address, 200);
      if (!text) return 'Address is required';
      return { text };
    }
    case 'site_url': {
      const url = cleanString(v.url || v.site_url, 300).replace(/\/+$/, '');
      if (url && !/^https?:\/\//i.test(url)) return 'Site URL must start with https://';
      return { url };
    }
    case 'delivery_fee': {
      const out = {};
      for (const city of FEE_CITIES) {
        const raw = v[city] ?? v[city.toLowerCase()];
        if (raw === undefined) continue;
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0 || n > 1000000) return `Delivery fee for ${city} must be a number from 0 upward`;
        out[city] = Math.round(n);
      }
      if (Object.keys(out).length === 0) return 'Send at least one delivery fee';
      return out;
    }
    case 'logo_url': {
      const url = cleanString(v.url || v.logo_url || v.logo, 600);
      if (url && !/^(https?:\/\/|\/)/i.test(url)) return 'Logo must be an image link or an uploaded file';
      return { url };
    }
    case 'promo_banner': {
      const active = !(v.active === false || v.active === 'false');
      const source = Array.isArray(v.slides)
        ? v.slides
        : [{ title: v.title, subtitle: v.subtitle, badge: v.badge, discount: v.discount, link: v.link, image: v.image, endDate: v.endDate }];
      if (source.length > 6) return 'A holiday banner can have at most 6 deals';
      const slides = [];
      for (const raw of source) {
        const slide = raw && typeof raw === 'object' ? raw : {};
        const image = cleanString(slide.image, 600);
        const link = cleanString(slide.link, 300);
        if (image && !/^(https?:\/\/|\/)/i.test(image)) return 'Each deal image must be a link or an uploaded file';
        if (link && !/^(\/|#|https?:\/\/)/i.test(link)) return 'Each deal link must start with /, # or https://';
        const title = cleanString(slide.title, 80);
        const subtitle = cleanString(slide.subtitle, 160);
        if (!title && !image) continue;
        slides.push({
          title,
          subtitle,
          badge: cleanString(slide.badge, 40),
          discount: cleanString(slide.discount, 40),
          link,
          image,
          endDate: cleanString(slide.endDate, 40),
        });
      }
      return { active, slides };
    }
    default:
      return 'Unknown setting';
  }
}

export default async function handler(req, res) {
  applyCors(res, ['GET', 'PUT', 'OPTIONS']);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
      const { data, error } = await supabase.from('site_settings').select('key,value,updated_at').order('key');
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'PUT') {
      const session = await requireAdmin(req, res, 'store:write');
      if (!session) return;

      const settings = req.body?.settings && typeof req.body.settings === 'object'
        ? req.body.settings
        : (req.body?.key ? { [req.body.key]: req.body.value } : null);
      if (!settings || Object.keys(settings).length === 0) {
        return bad(res, 'Send settings to save');
      }

      const rows = [];
      for (const [key, value] of Object.entries(settings)) {
        if (!ALLOWED_KEYS.has(key)) return bad(res, `Setting ${key} cannot be changed here`);
        const clean = validateSetting(key, value);
        if (typeof clean === 'string') return bad(res, clean);
        rows.push({ key, value: clean, updated_at: new Date().toISOString() });
      }

      const { data, error } = await supabase
        .from('site_settings')
        .upsert(rows, { onConflict: 'key' })
        .select('key,value,updated_at');
      if (error) throw error;

      await logAudit(session, 'store_settings_update', 'site_settings', 'bulk', {
        keys: rows.map((r) => r.key),
      });
      return res.status(200).json(data || []);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('site settings API error', err);
    return res.status(500).json({ error: 'Request failed' });
  }
}
