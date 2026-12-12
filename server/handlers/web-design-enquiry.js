import supabase from '../lib/db-client.js';
import { requireAdmin } from '../lib/auth.js';
import crypto from 'crypto';

function normalizeKEPhone(input) {
  let p = String(input || '').replace(/[\s\-()]/g, '');
  if (p.startsWith('0')) p = '+254' + p.slice(1);
  else if (p.startsWith('254')) p = '+' + p;
  else if (!p.startsWith('+254') && /^[17]\d{8}$/.test(p)) p = '+254' + p;
  return /^\+254[17]\d{8}$/.test(p) ? p : null;
}

const rateMap = new Map();
function rateLimit(ip) {
  const now = Date.now();
  const recent = (rateMap.get(ip) || []).filter((t) => now - t < 3600000);
  if (recent.length >= 5) return false;
  recent.push(now);
  rateMap.set(ip, recent);
  return true;
}

function nextRef() {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 6);
  return `SC-WD-${year}-${rand}`;
}

function parseList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || ''));
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  // Admin list: the dashboard reads the enquiries created by the public form.
  if (req.method === 'GET') {
    const session = await requireAdmin(req, res, 'store:read');
    if (!session) return;
    try {
      const { data, error } = await supabase
        .from('web_design_enquiries')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return res.status(200).json(data || []);
    } catch (err) {
      console.error('web-design-enquiry list error', err);
      return res.status(500).json({ error: 'Could not load enquiries' });
    }
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0];
  if (!rateLimit(ip)) return res.status(429).json({ error: 'Too many requests' });

  try {
    const data = req.body || {};

    if (data.honeypot && String(data.honeypot).trim() !== '') {
      return res.status(200).json({ ok: true, reference: `SC-WD-${new Date().getFullYear()}-XXXXXX` });
    }

    const required = ['fullName', 'email', 'phone', 'businessName', 'industry', 'businessDescription', 'targetAudience', 'projectType'];
    for (const key of required) {
      if (!data[key] || String(data[key]).trim() === '') {
        return res.status(422).json({ error: `${key} required` });
      }
    }
    if (!isValidEmail(data.email)) return res.status(422).json({ error: 'Invalid email' });

    const phone = normalizeKEPhone(data.phone);
    if (!phone) return res.status(422).json({ error: 'Invalid Kenyan phone' });

    if (data.existingWebsiteUrl && String(data.existingWebsiteUrl).trim() && !/^https?:\/\/.+/.test(data.existingWebsiteUrl)) {
      return res.status(422).json({ error: 'Invalid URL' });
    }
    const consent = data.consent === true || data.consent === 'true';
    if (!consent) return res.status(422).json({ error: 'Consent required' });

    const idempotencyKey = data.idempotencyKey || crypto.randomUUID();
    const { data: existing } = await supabase
      .from('web_design_enquiries')
      .select('reference')
      .eq('idempotency_key', String(idempotencyKey))
      .maybeSingle();
    if (existing) return res.status(200).json({ ok: true, reference: existing.reference });

    const attachmentPaths = Array.isArray(data.attachmentPaths)
      ? data.attachmentPaths
          .filter((p) => typeof p === 'string' && /^\d{4}-\d{2}-\d{2}\/[A-Za-z0-9._-]+$/.test(p))
          .slice(0, 3)
      : [];

    const reference = nextRef();
    const row = {
      reference,
      idempotency_key: String(idempotencyKey),
      full_name: String(data.fullName).trim().slice(0, 120),
      email: String(data.email).toLowerCase().trim(),
      phone,
      preferred_contact_method: data.preferredContactMethod ? String(data.preferredContactMethod).slice(0, 40) : null,
      business_name: String(data.businessName).trim().slice(0, 160),
      industry: String(data.industry).trim().slice(0, 120),
      business_description: String(data.businessDescription).trim().slice(0, 4000),
      target_audience: String(data.targetAudience).trim().slice(0, 1000),
      project_type: String(data.projectType).slice(0, 120),
      project_type_notes: data.projectTypeNotes ? String(data.projectTypeNotes).slice(0, 1000) : null,
      existing_website_url: data.existingWebsiteUrl ? String(data.existingWebsiteUrl).slice(0, 300) : null,
      project_objectives: parseList(data.objectives),
      required_features: parseList(data.features),
      additional_requirements: data.additionalRequirements ? String(data.additionalRequirements).slice(0, 4000) : null,
      budget_description: data.budgetDescription ? String(data.budgetDescription).slice(0, 1000) : null,
      timeline_preference: data.timelinePreference ? String(data.timelinePreference).slice(0, 120) : null,
      reference_urls: parseList(data.referenceUrls),
      reference_notes: data.referenceNotes ? String(data.referenceNotes).slice(0, 2000) : null,
      additional_comments: data.additionalComments ? String(data.additionalComments).slice(0, 4000) : null,
      attachment_paths: attachmentPaths,
      consent_at: new Date().toISOString(),
      status: 'new',
      notification_status: {},
    };

    const { error } = await supabase.from('web_design_enquiries').insert(row);
    if (error) throw error;

    try {
      await supabase
        .from('web_design_enquiries')
        .update({ notification_status: { internal: 'logged', customer: 'logged', attemptedAt: new Date().toISOString() } })
        .eq('reference', reference);
    } catch (notifyError) {
      console.error('notify failed', notifyError);
    }

    return res.status(200).json({ ok: true, reference });
  } catch (err) {
    console.error('web-design-enquiry error', err);
    return res.status(500).json({ error: 'Submission failed' });
  }
}
