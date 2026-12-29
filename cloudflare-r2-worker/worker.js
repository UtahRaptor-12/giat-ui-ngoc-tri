// Cloudflare Worker + R2 Photo Storage Backend for Tiệm Giặt Ủi Ngọc Trí
// Deploy: cd cloudflare-r2-worker && npx wrangler deploy
// Set upload token secret: npx wrangler secret put UPLOAD_TOKEN

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type'
};

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    // GET /img/<key> -> serve cached photo from R2
    if (request.method === 'GET' && url.pathname.startsWith('/img/')) {
      const key = decodeURIComponent(url.pathname.slice(5));
      if (!key || key.includes('..')) {
        return new Response('Bad key', { status: 400, headers: CORS_HEADERS });
      }
      const obj = await env.PHOTOS_BUCKET.get(key);
      if (!obj) {
        return new Response('Not found', { status: 404, headers: CORS_HEADERS });
      }
      const headers = new Headers(CORS_HEADERS);
      headers.set('Content-Type', (obj.httpMetadata && obj.httpMetadata.contentType) || 'image/jpeg');
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      return new Response(obj.body, { status: 200, headers });
    }

    // POST / -> upload compressed photo to R2
    if (request.method === 'POST') {
      if (env.UPLOAD_TOKEN) {
        const auth = request.headers.get('Authorization') || '';
        if (auth !== `Bearer ${env.UPLOAD_TOKEN}`) {
          return new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
          });
        }
      }

      const form = await request.formData();
      const file = form.get('file');
      if (!file || typeof file.arrayBuffer !== 'function') {
        return new Response(JSON.stringify({ error: 'Missing file' }), {
          status: 400,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
        });
      }

      const orderId = String(form.get('orderId') || 'misc').replace(/[^a-zA-Z0-9_-]/g, '');
      const tag = String(form.get('tag') || 'photo').replace(/[^a-zA-Z0-9_-]/g, '');
      const now = new Date();
      const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
      const rand = Math.random().toString(36).slice(2, 8);
      const key = `${ym}/${orderId}_${tag}_${Date.now()}_${rand}.jpg`;

      const buf = await file.arrayBuffer();
      if (buf.byteLength > 5 * 1024 * 1024) {
        return new Response(JSON.stringify({ error: 'File too large (max 5MB)' }), {
          status: 413,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
        });
      }

      await env.PHOTOS_BUCKET.put(key, buf, {
        httpMetadata: { contentType: file.type || 'image/jpeg' }
      });

      const publicBase = (env.PUBLIC_BASE_URL || url.origin).replace(/\/+$/, '');
      const photoUrl = `${publicBase}/img/${encodeURIComponent(key)}`;
      return new Response(JSON.stringify({ ok: true, key, url: photoUrl }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ ok: true, service: 'giatui-r2-photos' }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
    });
  }
};
