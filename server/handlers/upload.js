import supabase from '../lib/db-client.js';
import { applyCors, requireAdmin, logAudit } from '../lib/auth.js';

const ALLOWED_BUCKETS = new Set(['scorptec-media', 'portfolio-images']);
const MAX_BYTES = 10 * 1024 * 1024;
// SVG is deliberately excluded: an uploaded SVG can carry script and runs in
// the public bucket origin.
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf']);

export default async function handler(req, res) {
  applyCors(res, ['POST', 'OPTIONS']);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const session = await requireAdmin(req, res, ['store:write', 'products:write']);
    if (!session) return;

    const { fileName, fileBase64, contentType, bucket } = req.body || {};
    if (!fileName || !fileBase64) return res.status(400).json({ error: 'fileName and fileBase64 required' });

    const targetBucket = ALLOWED_BUCKETS.has(bucket) ? bucket : 'scorptec-media';
    const type = String(contentType || 'application/octet-stream');
    if (!ALLOWED_TYPES.has(type)) return res.status(400).json({ error: 'Unsupported file type' });

    const buffer = Buffer.from(String(fileBase64), 'base64');
    if (buffer.length === 0) return res.status(400).json({ error: 'Empty file' });
    if (buffer.length > MAX_BYTES) return res.status(413).json({ error: 'File too large (max 10MB)' });

    const safeName = String(fileName).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120);
    const path = `${new Date().toISOString().slice(0, 10)}/${Date.now()}_${safeName}`;

    const { error: uploadError } = await supabase
      .storage
      .from(targetBucket)
      .upload(path, buffer, { contentType: type, upsert: false });
    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage.from(targetBucket).getPublicUrl(path);
    await logAudit(session, 'upload_image', 'storage', path, { bucket: targetBucket, fileName: safeName, bytes: buffer.length });

    return res.status(200).json({ url: urlData.publicUrl, path });
  } catch (err) {
    console.error('upload API error', err);
    return res.status(500).json({ error: 'Upload failed' });
  }
}
