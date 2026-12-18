import { describe, expect, it } from 'vitest';
import worker, { type Env } from './index';

const origin = 'https://p666z.github.io';
const configured: Env = {
  FIREBASE_API_KEY: 'example-web-client-key',
  FIREBASE_AUTH_DOMAIN: 'bandido-cfaea.firebaseapp.com',
  FIREBASE_PROJECT_ID: 'bandido-cfaea',
  FIREBASE_STORAGE_BUCKET: 'bandido-cfaea.firebasestorage.app',
  FIREBASE_MESSAGING_SENDER_ID: 'example-sender-id',
  FIREBASE_APP_ID: 'example-web-app-id',
  SITE_ORIGIN: origin,
};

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
});
