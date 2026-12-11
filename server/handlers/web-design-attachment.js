import supabase from '../lib/db-client.js';
import crypto from 'crypto';

const ALLOWED = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'text/plain': 'txt',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

const rateMap = new Map();
function rateLimit(ip) {
  const now = Date.now();
  const recent = (rateMap.get(ip) || []).filter((t) => now - t < 3600000);
  if (recent.length >= 20) return false;
  recent.push(now);
  rateMap.set(ip, recent);
  return true;
}

/**
 * Issues a short-lived signed upload URL so the browser can send attachments
 * straight to Supabase Storage. File bytes never pass through the function
 * (Vercel caps request bodies at ~4.5MB).
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0];
  if (!rateLimit(ip)) return res.status(429).json({ error: 'Too many uploads, please try again later' });

  try {
    const { fileName, contentType, size } = req.body || {};
    if (!fileName || !contentType) return res.status(400).json({ error: 'fileName and contentType required' });
    if (!ALLOWED[contentType]) return res.status(400).json({ error: 'Unsupported file type' });
    const bytes = Number(size || 0);
    if (!Number.isFinite(bytes) || bytes <= 0 || bytes > 5 * 1024 * 1024) {
      return res.status(413).json({ error: 'Each file must be under 5MB' });
    }

    const safeName = String(fileName).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
    const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${safeName}`;

    const { data, error } = await supabase.storage
      .from('web-design-attachments')
      .createSignedUploadUrl(path);
    if (error) throw error;

    return res.status(200).json({ path, token: data.token, signedUrl: data.signedUrl });
  } catch (err) {
    console.error('web-design-attachment error', err);
    return res.status(500).json({ error: 'Could not prepare upload' });
  }
}
