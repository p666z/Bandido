import { describe, expect, it } from 'vitest';
import worker, { type Env } from './index';

const origin = 'https://p666z.github.io';
const testKv = {
  get: async () => null,
  getWithMetadata: async () => ({ value: null, metadata: null }),
  list: async () => ({ keys: [], list_complete: true }),
  put: async () => {},
  delete: async () => {},
};
const configured: Env = {
  FIREBASE_API_KEY: 'example-web-client-key',
  FIREBASE_AUTH_DOMAIN: 'bandido-cfaea.firebaseapp.com',
  FIREBASE_PROJECT_ID: 'bandido-cfaea',
  FIREBASE_STORAGE_BUCKET: 'bandido-cfaea.firebasestorage.app',
  FIREBASE_MESSAGING_SENDER_ID: 'example-sender-id',
  FIREBASE_APP_ID: 'example-web-app-id',
  FIREBASE_SERVICE_ACCOUNT_JSON: '',
  BANDIDO_IMAGES: testKv,
  SITE_ORIGIN: origin,
};

async function serviceAccountJson(escapedNewlines = false, rawPrivateKeyNewlines = false, doubleEncoded = false) {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const der = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  const privateKey = `-----BEGIN PRIVATE KEY-----\n${btoa(String.fromCharCode(...der))}\n-----END PRIVATE KEY-----`;
  if (rawPrivateKeyNewlines) return `{"client_email":"worker@bandido-cfaea.iam.gserviceaccount.com","private_key":"${privateKey}","project_id":"bandido-cfaea"}`;
  const value = JSON.stringify({ client_email: 'worker@bandido-cfaea.iam.gserviceaccount.com', private_key: escapedNewlines ? privateKey.replace(/\n/g, '\\n') : privateKey, project_id: 'bandido-cfaea' });
  return doubleEncoded ? JSON.stringify(value) : value;
}

describe('Cloudflare Worker API', () => {
  it('returns web config only to the configured browser origin', async () => {
    const response = await worker.fetch(new Request('https://worker.test/firebase-config', { headers: { Origin: origin } }), configured);
    expect(response.status).toBe(200);
    expect(response.headers.get('access-control-allow-origin')).toBe(origin);
    expect((await response.json()).projectId).toBe('bandido-cfaea');
  });

  it('rejects browser origins that are not configured', async () => {
    const response = await worker.fetch(new Request('https://worker.test/firebase-config', { headers: { Origin: 'https://attacker.test' } }), configured);
    expect(response.status).toBe(200);
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('reports missing runtime configuration without returning partial credentials', async () => {
    const env = { ...configured, FIREBASE_APP_ID: '' };
    const response = await worker.fetch(new Request('https://worker.test/firebase-config'), env);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'firebase_not_configured' });
  });

  it('validates image requests and never fabricates generated images', async () => {
    const bad = await worker.fetch(new Request('https://worker.test/generate-image', {
      method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' },
      body: JSON.stringify({ prompt: 'test', count: 11 }),
    }), configured);
    expect(bad.status).toBe(400);
    const validButUnconfigured = await worker.fetch(new Request('https://worker.test/generate-image', {
      method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' },
      body: JSON.stringify({ prompt: 'real prompt', count: 2 }),
    }), configured);
    expect(validButUnconfigured.status).toBe(503);
    expect(await validButUnconfigured.json()).toEqual({ error: 'image_provider_not_configured', message: 'مزود إنشاء الصور غير مهيأ على Worker.' });
  });

  it('serves binary images from KV with stored media type', async () => {
    const binary = Uint8Array.from([0xff, 0xd8, 0xff, 0x00]).buffer;
    const env = { ...configured, BANDIDO_IMAGES: {
      ...testKv,
      getWithMetadata: async () => ({ value: binary, metadata: { contentType: 'image/jpeg' } }),
    } };
    const response = await worker.fetch(new Request('https://worker.test/images?key=posts/post_1/image_1', { headers: { Origin: origin } }), env);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/jpeg');
    expect(Array.from(new Uint8Array(await response.arrayBuffer()))).toEqual([0xff, 0xd8, 0xff, 0x00]);
  });

  it('requires an admin bearer token for image writes', async () => {
    const response = await worker.fetch(new Request('https://worker.test/images?postId=post_1', {
      method: 'POST', headers: { Origin: origin, 'content-type': 'image/jpeg' }, body: new Uint8Array([0xff, 0xd8, 0xff]),
    }), configured);
    expect(response.status).toBe(401);
  });

  it('returns four independent gallery slots from KV without exposing index records directly', async () => {
    const env = { ...configured, BANDIDO_IMAGES: {
      ...testKv,
      list: async (options?: { prefix?: string }) => options?.prefix === 'gallery/slot-0/'
        ? { keys: [{ name: 'gallery/slot-0/photo_1', metadata: { alt: 'شامبو' } }], list_complete: true }
        : { keys: [], list_complete: true },
    } };
    const response = await worker.fetch(new Request('https://worker.test/gallery', { headers: { Origin: origin } }), env);
    expect(response.status).toBe(200);
    const payload = await response.json() as { slots: Array<Array<{ path: string; url: string }>> };
    expect(payload.slots).toHaveLength(4);
    expect(payload.slots[0][0]).toMatchObject({ path: 'gallery/slot-0/photo_1', url: 'https://worker.test/images?key=gallery%2Fslot-0%2Fphoto_1' });
    expect(payload.slots[1]).toEqual([]);
  });

  it('requires an admin bearer token for gallery KV writes', async () => {
    const response = await worker.fetch(new Request('https://worker.test/gallery?slot=0', {
      method: 'POST', headers: { Origin: origin, 'content-type': 'image/jpeg' }, body: new Uint8Array([0xff, 0xd8, 0xff]),
    }), configured);
    expect(response.status).toBe(401);
  });

  it('stores an authorized new carousel gallery image in KV and returns its public path', async () => {
    const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'unit-test-key' };
    const base64url = (value: Uint8Array) => btoa(String.fromCharCode(...value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    const encodeJson = (value: unknown) => base64url(new TextEncoder().encode(JSON.stringify(value)));
    const unsigned = `${encodeJson({ alg: 'RS256', typ: 'JWT', kid: 'unit-test-key' })}.${encodeJson({ aud: 'bandido-cfaea', iss: 'https://securetoken.google.com/bandido-cfaea', sub: 'ezra-admin', exp: Math.floor(Date.now() / 1000) + 3600, admin: true, username: 'ezra' })}`;
    const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(unsigned)));
    const token = `${unsigned}.${base64url(signature)}`;
    const savedFetch = globalThis.fetch;
    let stored: { key: string; bytes: number[]; metadata?: Record<string, unknown> } | undefined;
    globalThis.fetch = async (input) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.hostname === 'www.googleapis.com' && url.pathname.endsWith('/securetoken@system.gserviceaccount.com')) return Response.json({ keys: [jwk] });
      throw new Error(`Unexpected mocked request: ${url.origin}${url.pathname}`);
    };
    const env: Env = { ...configured, BANDIDO_IMAGES: {
      ...testKv,
      put: async (key, value, options) => {
        if (!(value instanceof ArrayBuffer)) throw new Error('Expected the Worker to write image bytes as an ArrayBuffer.');
        const bytes = new Uint8Array(value);
        stored = { key, bytes: Array.from(bytes), metadata: options?.metadata };
      },
    } };
    try {
      const response = await worker.fetch(new Request('https://worker.test/galleries?id=g-test-gallery-2026&kind=carousel', {
        method: 'POST', headers: { Origin: origin, Authorization: `Bearer ${token}`, 'content-type': 'image/jpeg', 'x-file-name': encodeURIComponent('test-عراقي.jpg') },
        body: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
      }), env);
      expect(response.status).toBe(201);
      const result = await response.json() as { path: string; url: string; alt: string };
      expect(result.path).toMatch(/^galleries\/g-test-gallery-2026\/carousel\//);
      expect(result.url).toContain(encodeURIComponent(result.path));
      expect(result.alt).toBe('test-عراقي.jpg');
      expect(stored?.key).toBe(result.path);
      expect(stored?.bytes).toEqual([0xff, 0xd8, 0xff, 0xe0]);
      expect(stored?.metadata).toMatchObject({ contentType: 'image/jpeg', alt: 'test-عراقي.jpg' });
    } finally { globalThis.fetch = savedFetch; }
  });

  it('does not expose admin setup when the service-account backend is missing', async () => {
    const response = await worker.fetch(new Request('https://worker.test/admin/login', {
      method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify({ username: 'ezra', password: 'a long master password' }),
    }), configured);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'admin_backend_not_configured' });
  });

  it('returns a safe diagnostic stage for backend exceptions without exposing credentials', async () => {
    const env = { ...configured, FIREBASE_SERVICE_ACCOUNT_JSON: 'not-json' };
    const response = await worker.fetch(new Request('https://worker.test/admin/login', {
      method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify({ username: 'ezra', password: 'MockOnlyPass!2026' }),
    }), env);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'admin_auth_unavailable', diagnostic: 'service_account_parse', diagnosticCode: 'invalid_service_account_json' });
  });

  it('reports a safe Google OAuth status and never contacts Firestore after rejection', async () => {
    const savedFetch = globalThis.fetch;
    let firestoreCalls = 0;
    globalThis.fetch = async (input) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.hostname === 'oauth2.googleapis.com') return new Response(null, { status: 400 });
      if (url.hostname === 'firestore.googleapis.com') firestoreCalls++;
      throw new Error('Unexpected mocked request');
    };
    try {
      const env = { ...configured, FIREBASE_SERVICE_ACCOUNT_JSON: await serviceAccountJson() };
      const response = await worker.fetch(new Request('https://worker.test/admin/login', {
        method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify({ username: 'ezra', password: 'MockOnlyPass!2026' }),
      }), env);
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: 'admin_auth_unavailable', diagnostic: 'google_oauth_response', diagnosticCode: 'google_oauth_http_400' });
      expect(firestoreCalls).toBe(0);
    } finally { globalThis.fetch = savedFetch; }
  });

  it('labels a Firestore transport failure separately without exposing the underlying message', async () => {
    const savedFetch = globalThis.fetch;
    globalThis.fetch = async (input) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.hostname === 'oauth2.googleapis.com') return Response.json({ access_token: 'test-service-token' });
      if (url.hostname === 'firestore.googleapis.com') throw new TypeError('fetch failed with sensitive transport details');
      throw new Error('Unexpected mocked request');
    };
    try {
      const env = { ...configured, FIREBASE_SERVICE_ACCOUNT_JSON: await serviceAccountJson() };
      const response = await worker.fetch(new Request('https://worker.test/admin/login', {
        method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify({ username: 'ezra', password: 'MockOnlyPass!2026' }),
      }), env);
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: 'admin_auth_unavailable', diagnostic: 'firestore_read', diagnosticCode: 'unexpected_error' });
    } finally { globalThis.fetch = savedFetch; }
  });

  it('successfully signs in with a service-account key whose newlines were stored as literal backslash-n', async () => {
    const savedFetch = globalThis.fetch;
    let created = false;
    globalThis.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.hostname === 'oauth2.googleapis.com') return Response.json({ access_token: 'test-service-token' });
      if (url.hostname === 'firestore.googleapis.com' && url.pathname.endsWith('/documents/settings/admin')) return new Response(null, { status: 404 });
      if (url.hostname === 'firestore.googleapis.com' && url.pathname.endsWith('/documents/settings') && url.searchParams.get('documentId') === 'admin' && init?.method === 'POST') { created = true; return Response.json({ name: 'settings/admin' }); }
      throw new Error(`Unexpected mocked request: ${url.origin}${url.pathname}`);
    };
    try {
      const env = { ...configured, FIREBASE_SERVICE_ACCOUNT_JSON: await serviceAccountJson(true) };
      const response = await worker.fetch(new Request('https://worker.test/admin/login', {
        method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify({ username: 'ezra', password: 'MockOnlyPass!2026' }),
      }), env);
      expect(response.status).toBe(200);
      expect((await response.json()).firstLogin).toBe(true);
      expect(created).toBe(true);
    } finally { globalThis.fetch = savedFetch; }
  });

  it('repairs raw PEM line breaks and double-encoded service-account JSON without exposing it', async () => {
    const savedFetch = globalThis.fetch;
    let created = false;
    globalThis.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.hostname === 'oauth2.googleapis.com') return Response.json({ access_token: 'test-service-token' });
      if (url.hostname === 'firestore.googleapis.com' && url.pathname.endsWith('/documents/settings/admin')) return new Response(null, { status: 404 });
      if (url.hostname === 'firestore.googleapis.com' && url.pathname.endsWith('/documents/settings') && url.searchParams.get('documentId') === 'admin' && init?.method === 'POST') { created = true; return Response.json({ name: 'settings/admin' }); }
      throw new Error(`Unexpected mocked request: ${url.origin}${url.pathname}`);
    };
    try {
      const malformedMultiline = await serviceAccountJson(false, true);
      const doubleEncoded = await serviceAccountJson(false, false, true);
      const first = await worker.fetch(new Request('https://worker.test/admin/login', {
        method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify({ username: 'ezra', password: 'MockOnlyPass!2026' }),
      }), { ...configured, FIREBASE_SERVICE_ACCOUNT_JSON: malformedMultiline });
      expect(first.status).toBe(200);
      expect((await first.json()).firstLogin).toBe(true);
      const second = await worker.fetch(new Request('https://worker.test/admin/login', {
        method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify({ username: 'ezra', password: 'MockOnlyPass!2026' }),
      }), { ...configured, FIREBASE_SERVICE_ACCOUNT_JSON: doubleEncoded });
      expect(second.status).toBe(200);
      expect((await second.json()).firstLogin).toBe(true);
      expect(created).toBe(true);
    } finally { globalThis.fetch = savedFetch; }
  });

  it('fixes the administrator username to ezra', async () => {
    const response = await worker.fetch(new Request('https://worker.test/admin/login', {
      method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify({ username: 'someone-else', password: 'a long master password' }),
    }), configured);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'invalid_credentials' });
  });

  it('stores the first EZRA password as a salted hash and returns a Firebase custom token', async () => {
    const savedFetch = globalThis.fetch;
    let created: { fields?: Record<string, { stringValue?: string }> } | undefined;
    globalThis.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.hostname === 'oauth2.googleapis.com') return Response.json({ access_token: 'test-service-token' });
      if (url.hostname === 'firestore.googleapis.com' && url.pathname.endsWith('/documents/settings/admin')) return new Response(null, { status: 404 });
      if (url.hostname === 'firestore.googleapis.com' && url.pathname.endsWith('/documents/settings') && url.searchParams.get('documentId') === 'admin' && init?.method === 'POST') {
        created = JSON.parse(String(init.body)) as typeof created;
        return Response.json({ name: 'settings/admin' });
      }
      throw new Error(`Unexpected mocked request: ${url.origin}${url.pathname}`);
    };
    try {
      const password = 'FirstMasterPass!2026';
      const env = { ...configured, FIREBASE_SERVICE_ACCOUNT_JSON: await serviceAccountJson() };
      const response = await worker.fetch(new Request('https://worker.test/admin/login', {
        method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify({ username: 'ezra', password }),
      }), env);
      expect(response.status).toBe(200);
      const result = await response.json() as { customToken: string; firstLogin: boolean };
      expect(result.firstLogin).toBe(true);
      expect(result.customToken.split('.')).toHaveLength(3);
      const payload = JSON.parse(atob(result.customToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { uid: string; claims: { admin?: boolean; username?: string } };
      expect(payload.uid).toBe('ezra-admin');
      expect(payload.claims).toMatchObject({ admin: true, username: 'ezra' });
      expect(created?.fields?.username?.stringValue).toBe('ezra');
      expect(created?.fields?.passwordHash?.stringValue).toBeTruthy();
      expect(created?.fields?.passwordHash?.stringValue).not.toBe(password);
      expect(created?.fields?.salt?.stringValue).toBeTruthy();
      expect(created?.fields?.algorithm?.stringValue).toBe('PBKDF2-SHA256-100000');
    } finally { globalThis.fetch = savedFetch; }
  });
});
