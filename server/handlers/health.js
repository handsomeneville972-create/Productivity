import supabase from '../lib/db-client.js';

/**
 * Lightweight readiness probe used by Vercel and uptime checks.
 * Never exposes secrets â€” only booleans and counts.
 */
export default async function handler(req, res) {
  const startedAt = Date.now();
  const checks = {
    env: {
      supabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL),
      anonKey: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY),
      serviceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    },
    database: false,
    catalogue: null,
  };

  try {
    const { count, error } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true });
    if (error) throw error;
    checks.database = true;
    checks.catalogue = count;
  } catch (error) {
    console.error('health check failed', error);
  }

  const ok = checks.database && checks.env.supabaseUrl && checks.env.serviceRole;

  res.setHeader('Cache-Control', 'no-store');
  return res.status(ok ? 200 : 503).json({
    ok,
    service: 'scorptec-api',
    checks,
    latencyMs: Date.now() - startedAt,
    timestamp: new Date().toISOString(),
  });
}
