import supabase from '../lib/db-client.js';
import { applyCors, methodNotAllowed } from '../lib/auth.js';
export default async function handler(req, res) {
  applyCors(res, ['GET', 'OPTIONS']);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const { data, error } = await supabase.from('categories').select('*').order('sort_order', { ascending: true });
    if (error) throw error;
    return res.status(200).json(data);
  } catch (err) {
    // Fallback to hardcoded if DB fails
    return res.status(200).json([
      { id: 1, name: 'Laptops', slug: 'laptops' },
      { id: 2, name: 'Desktops', slug: 'desktops' },
      { id: 3, name: 'Printers', slug: 'printers' },
      { id: 4, name: 'Photocopiers', slug: 'photocopiers' },
      { id: 5, name: 'Components', slug: 'components' },
      { id: 6, name: 'Accessories', slug: 'accessories' },
      { id: 7, name: 'Networking', slug: 'networking' },
    ]);
  }
}
