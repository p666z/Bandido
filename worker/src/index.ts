export interface Env {
  FIREBASE_API_KEY: string;
  FIREBASE_AUTH_DOMAIN: string;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_STORAGE_BUCKET: string;
  FIREBASE_MESSAGING_SENDER_ID: string;
  FIREBASE_APP_ID: string;
  SITE_ORIGIN: string;
}

const json = (body: unknown, status = 200, origin?: string) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store, max-age=0',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
    ...(origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}),
  },
});

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') ?? '';
    const allowedOrigin = origin && origin === env.SITE_ORIGIN ? origin : undefined;

    if (request.method === 'OPTIONS') {
      if (!allowedOrigin) return new Response(null, { status: 403, headers: { vary: 'Origin' } });
      return new Response(null, { status: 204, headers: {
        'access-control-allow-origin': allowedOrigin,
        'access-control-allow-methods': 'GET,POST,OPTIONS',
        'access-control-allow-headers': 'authorization,content-type',
        'access-control-max-age': '600',
        'vary': 'Origin',
      } });
    }

    if (url.pathname === '/health' && request.method === 'GET') {
      return json({ ok: true, firebaseConfigured: Boolean(env.FIREBASE_API_KEY && env.FIREBASE_PROJECT_ID) }, 200, allowedOrigin);
    }
    if (url.pathname === '/firebase-config' && request.method === 'GET') {
      const config = [env.FIREBASE_API_KEY, env.FIREBASE_AUTH_DOMAIN, env.FIREBASE_PROJECT_ID,
        env.FIREBASE_STORAGE_BUCKET, env.FIREBASE_MESSAGING_SENDER_ID, env.FIREBASE_APP_ID];
      if (config.some((value) => !value)) return json({ error: 'firebase_not_configured' }, 503, allowedOrigin);
      // Firebase Web config is public client configuration, not an admin credential. Firestore,
      // RTDB and Storage rules remain the actual access-control boundary.
      return json({
        apiKey: env.FIREBASE_API_KEY,
        authDomain: env.FIREBASE_AUTH_DOMAIN,
        projectId: env.FIREBASE_PROJECT_ID,
        storageBucket: env.FIREBASE_STORAGE_BUCKET,
        messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID,
        appId: env.FIREBASE_APP_ID,
      }, 200, allowedOrigin);
    }
    if (url.pathname === '/generate-image' && request.method === 'POST') {
      if (!allowedOrigin) return json({ error: 'origin_not_allowed' }, 403);
      let body: unknown;
      try { body = await request.json(); } catch { return json({ error: 'invalid_json' }, 400, allowedOrigin); }
      if (!body || typeof body !== 'object') return json({ error: 'invalid_request' }, 400, allowedOrigin);
      const input = body as { prompt?: unknown; count?: unknown };
      if (typeof input.prompt !== 'string' || input.prompt.trim().length < 2 || input.prompt.length > 2000) {
        return json({ error: 'invalid_prompt', message: 'اكتب وصفًا بين حرفين و2000 حرف.' }, 400, allowedOrigin);
      }
      const count = Number(input.count ?? 1);
      if (!Number.isInteger(count) || count < 1 || count > 10) return json({ error: 'invalid_count' }, 400, allowedOrigin);
      // No authorized image provider has been configured. Never return placeholder or synthetic results.
      return json({ error: 'image_provider_not_configured', message: 'مزود إنشاء الصور غير مهيأ على Worker.' }, 503, allowedOrigin);
    }
    return json({ error: 'not_found' }, 404, allowedOrigin);
  },
};
