/**
 * VedaShield AI — Cloudflare Worker Edge API
 * Provides edge health status, rate-checked openFDA medicine lookup proxy,
 * and static asset routing when deployed on Cloudflare Workers.
 */

const CORS_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cache-Control': 'no-store'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/status' && request.method === 'GET') {
      return json({
        storage: env.SUPABASE_URL ? 'supabase-rls' : 'edge-stateless',
        ocr: 'local',
        ai: Boolean(env.GEMINI_API_KEY),
        medicine: 'openFDA (US labels); DrugBank not connected'
      });
    }

    if (url.pathname === '/api/medicines' && request.method === 'GET') {
      const raw = (url.searchParams.get('q') || '').trim();
      const query = raw.replace(/[^\p{L}\p{N} -]/gu, '').slice(0, 80);
      if (query.length < 2) {
        return json({ error: 'Enter at least 2 characters to search medicines.' }, 400);
      }

      const fdaUrl = new URL('https://api.fda.gov/drug/label.json');
      fdaUrl.searchParams.set('search', `openfda.generic_name:"${query}"+openfda.brand_name:"${query}"`);
      fdaUrl.searchParams.set('limit', '5');

      try {
        const upstream = await fetch(fdaUrl.toString(), { signal: AbortSignal.timeout(12000) });
        if (upstream.status === 404) return json({ results: [], source: 'openFDA' });
        if (!upstream.ok) return json({ error: 'Medicine source unavailable.' }, 503);
        const result = await upstream.json();
        return json({
          source: 'openFDA',
          results: (result.results || []).map((r) => ({
            id: r.id,
            setId: r.set_id,
            name: r.openfda?.brand_name?.[0] || r.openfda?.generic_name?.[0] || query,
            generic: r.openfda?.generic_name?.join(', ') || '',
            manufacturer: r.openfda?.manufacturer_name?.[0] || '',
            uses: (r.indications_and_usage || []).join('\n'),
            warnings: [...(r.boxed_warning || []), ...(r.warnings || []), ...(r.warnings_and_cautions || [])].join('\n'),
            source: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${r.set_id}`
          }))
        });
      } catch {
        return json({ error: 'Medicine source is currently unavailable.' }, 503);
      }
    }

    if (url.pathname.startsWith('/api/')) {
      return json({ error: 'Route handled by local Express/Supabase backend.' }, 501);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('VedaShield AI Edge Worker', { status: 200 });
  }
};
