export interface KVNamespace {
  get(key: string, options?: { type?: 'text' | 'json' | 'arrayBuffer' | 'stream' }): Promise<ArrayBuffer | string | ReadableStream | null>;
  getWithMetadata(key: string, options?: { type?: 'text' | 'json' | 'arrayBuffer' | 'stream' }): Promise<{ value: ArrayBuffer | string | ReadableStream | null; metadata: Record<string, unknown> | null }>;
  list(options?: { prefix?: string; cursor?: string; limit?: number }): Promise<{ keys: Array<{ name: string; metadata?: Record<string, unknown> }>; list_complete: boolean; cursor?: string }>;
  put(key: string, value: ArrayBuffer | ArrayBufferView | string, options?: { metadata?: Record<string, unknown> }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface Env {
  FIREBASE_API_KEY: string;
  FIREBASE_AUTH_DOMAIN: string;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_STORAGE_BUCKET: string;
  FIREBASE_MESSAGING_SENDER_ID: string;
  FIREBASE_APP_ID: string;
  FIREBASE_SERVICE_ACCOUNT_JSON: string;
  SITE_ORIGIN: string;
  BANDIDO_IMAGES: KVNamespace;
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

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
const utf8 = (value: string) => new TextEncoder().encode(value);
const decodeB64 = (value: string) => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));
const encodeB64 = (value: Uint8Array) => btoa(String.fromCharCode(...value));
const tokenPart = (value: unknown) => b64url(utf8(JSON.stringify(value)));
const MAX_IMAGE_SIZE = 15 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const GALLERY_SLOT_COUNT = 4;
type GalleryRecord = { path: string; alt: string };
type GalleryKind = 'mosaic' | 'carousel' | 'bloom';

function matchesImageType(bytes: Uint8Array, type: string) {
  if (type === 'image/jpeg') return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === 'image/png') return bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, i) => bytes[i] === byte);
  if (type === 'image/webp') return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
  if (type === 'image/avif') return bytes.length >= 12 && String.fromCharCode(...bytes.slice(4, 8)) === 'ftyp' && /^(avif|avis)$/.test(String.fromCharCode(...bytes.slice(8, 12)));
  return false;
}

function gallerySlot(value: string | null, max = 3) {
  if (!value || !/^\d+$/.test(value)) return null;
  const slot = Number(value);
  return slot >= 0 && slot <= max ? slot : null;
}
function isGalleryKey(key: string) { return /^gallery\/slot-[0-3]\/[A-Za-z0-9_-]{1,100}$/.test(key); }
function galleryId(value: string | null) { return value && /^[A-Za-z0-9_-]{8,80}$/.test(value) ? value : null; }
function galleryKind(value: string | null): GalleryKind | null { return value === 'mosaic' || value === 'carousel' || value === 'bloom' ? value : null; }
function isCollectionGalleryKey(key: string) { return /^galleries\/[A-Za-z0-9_-]{8,80}\/(?:mosaic-slot-[0-3]|bloom-section-[0-7]|carousel)\/[A-Za-z0-9_-]{1,120}$/.test(key); }
function isImageKey(key: string) { return /^posts\/[A-Za-z0-9_-]{1,120}\/[A-Za-z0-9_-]{1,100}$/.test(key) || isGalleryKey(key) || isCollectionGalleryKey(key); }
type GalleryIndexEntry = GalleryRecord & { kind: GalleryKind; slot?: number; createdAt?: string };
function galleryIndexKey(id: string) { return `galleries/${id}/_index.json`; }
async function readGalleryIndex(env: Env, id: string): Promise<GalleryIndexEntry[]> {
  const value = await env.BANDIDO_IMAGES.get(galleryIndexKey(id), { type: 'json' });
  return Array.isArray(value) ? value as GalleryIndexEntry[] : [];
}
async function writeGalleryIndex(env: Env, id: string, entries: GalleryIndexEntry[]) {
  await env.BANDIDO_IMAGES.put(galleryIndexKey(id), utf8(JSON.stringify(entries)).buffer, { metadata: { contentType: 'application/json' } });
}
async function readGallery(env: Env, slot: number) {
  const records: GalleryRecord[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.BANDIDO_IMAGES.list({ prefix: `gallery/slot-${slot}/`, ...(cursor ? { cursor } : {}), limit: 1000 });
    for (const item of page.keys) {
      if (!isGalleryKey(item.name) || item.name.endsWith('/index.json')) continue;
      const alt = typeof item.metadata?.alt === 'string' ? item.metadata.alt : `صورة المربع ${slot + 1}`;
      records.push({ path: item.name, alt });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return records;
}
async function readCollectionGallery(env: Env, id: string, kind: GalleryKind, slot?: number) {
  const prefix = kind === 'carousel' ? `galleries/${id}/carousel/` : kind === 'bloom' ? `galleries/${id}/bloom-section-${slot ?? 0}/` : `galleries/${id}/mosaic-slot-${slot ?? 0}/`;
  const indexed = await readGalleryIndex(env, id);
  if (indexed.length) {
    return indexed.filter((item) => item.kind === kind && (kind === 'carousel' || item.slot === slot)).map(({ path, alt, createdAt }) => ({ path, alt, ...(createdAt ? { createdAt } : {}) }));
  }
  const records: Array<GalleryRecord & { createdAt?: string }> = [];
  const indexPrefix = `galleries/${id}/`;
  let cursor: string | undefined;
  do {
    const page = await env.BANDIDO_IMAGES.list({ prefix: indexPrefix, ...(cursor ? { cursor } : {}), limit: 1000 });
    for (const item of page.keys) {
      if (!isCollectionGalleryKey(item.name)) continue;
      const alt = typeof item.metadata?.alt === 'string' ? item.metadata.alt : 'صورة المعرض';
      const createdAt = typeof item.metadata?.createdAt === 'string' ? item.metadata.createdAt : undefined;
      records.push({ path: item.name, alt, ...(createdAt ? { createdAt } : {}) });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  records.sort((a, b) => String(a.createdAt || a.path).localeCompare(String(b.createdAt || b.path)));
  const completeIndex = records.map((item) => {
    const match = item.path.match(/^galleries\/[^/]+\/(carousel|mosaic-slot-([0-3])|bloom-section-([0-7]))\//);
    const folder = match?.[1] || '';
    const itemKind: GalleryKind = folder === 'carousel' ? 'carousel' : folder.startsWith('bloom-') ? 'bloom' : 'mosaic';
    const itemSlot = itemKind === 'carousel' ? undefined : Number(folder.match(/(\d+)$/)?.[1] || 0);
    return { ...item, kind: itemKind, ...(itemSlot === undefined ? {} : { slot: itemSlot }) };
  });
  await writeGalleryIndex(env, id, completeIndex);
  return completeIndex.filter((item) => item.kind === kind && (kind === 'carousel' || item.slot === slot));
}

function escapeRawJsonStringControls(source: string) {
  let result = '';
  let inString = false;
  let escaped = false;
  for (const char of source) {
    if (inString) {
      if (escaped) { result += char; escaped = false; continue; }
      if (char === '\\') { result += char; escaped = true; continue; }
      if (char === '"') { result += char; inString = false; continue; }
      const code = char.charCodeAt(0);
      if (code === 10) { result += '\\n'; continue; }
      if (code === 13) { result += '\\r'; continue; }
      if (code === 9) { result += '\\t'; continue; }
      if (code < 32) { result += `\\u${code.toString(16).padStart(4, '0')}`; continue; }
      result += char;
    } else {
      if (char === '"') inString = true;
      result += char;
    }
  }
  return result;
}

function getServiceAccount(env: Env) {
  let parsed: unknown;
  try { parsed = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON); }
  catch {
    try { parsed = JSON.parse(escapeRawJsonStringControls(env.FIREBASE_SERVICE_ACCOUNT_JSON)); }
    catch { throw new Error('invalid_service_account_json'); }
  }
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed); }
    catch { throw new Error('invalid_service_account'); }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid_service_account');
  const serviceAccount = parsed as { client_email?: string; private_key?: string; project_id?: string };
  if (!serviceAccount.client_email || !serviceAccount.private_key || serviceAccount.project_id !== env.FIREBASE_PROJECT_ID) throw new Error('invalid_service_account');
  return serviceAccount as { client_email: string; private_key: string; project_id: string };
}

async function signJwt(payload: Record<string, unknown>, env: Env, onStage?: (stage: string) => void) {
  onStage?.('service_account_parse');
  const sa = getServiceAccount(env);
  onStage?.('private_key_import');
  const pkcs8 = sa.private_key.replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n').replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, '');
  const key = await crypto.subtle.importKey('pkcs8', decodeB64(pkcs8), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const unsigned = `${tokenPart({ alg: 'RS256', typ: 'JWT' })}.${tokenPart(payload)}`;
  onStage?.('jwt_sign');
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, utf8(unsigned)));
  return `${unsigned}.${b64url(signature)}`;
}

async function serviceAccessToken(env: Env, onStage?: (stage: string) => void) {
  onStage?.('service_account_parse');
  const sa = getServiceAccount(env);
  const now = Math.floor(Date.now() / 1000);
  const assertion = await signJwt({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }, env, onStage);
  onStage?.('google_oauth_request');
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  onStage?.('google_oauth_response');
  if (!response.ok) throw new Error(`google_oauth_http_${response.status}`);
  const data = await response.json() as { access_token?: string };
  if (!data.access_token) throw new Error('google_oauth_access_token_missing');
  return data.access_token;
}

async function firestore(env: Env, path: string, init: RequestInit = {}, onStage?: (stage: string) => void) {
  const accessToken = await serviceAccessToken(env, onStage);
  onStage?.('firestore_read');
  const response = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`, {
    ...init, headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json', ...(init.headers || {}) },
  });
  return response;
}

function firestoreString(value: string) { return { stringValue: value }; }
const PBKDF2_ITERATIONS = 100_000;
function adminFields(salt: string, passwordHash: string) {
  return { username: firestoreString('ezra'), salt: firestoreString(salt), passwordHash: firestoreString(passwordHash), algorithm: firestoreString(`PBKDF2-SHA256-${PBKDF2_ITERATIONS}`), updatedAt: { timestampValue: new Date().toISOString() } };
}

async function passwordHash(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', utf8(password), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new Uint8Array(salt).buffer as ArrayBuffer, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' }, key, 256);
  return b64url(new Uint8Array(bits));
}

async function issueFirebaseCustomToken(env: Env) {
  const now = Math.floor(Date.now() / 1000);
  const customToken = await signJwt({ iss: getServiceAccount(env).client_email, sub: getServiceAccount(env).client_email,
    aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600,
    uid: 'ezra-admin', claims: { admin: true, username: 'ezra' } }, env);
  return customToken;
}

async function verifyAdminIdToken(token: string, projectId: string) {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  let header: { kid?: string; alg?: string };
  let claims: Record<string, unknown>;
  try { header = JSON.parse(new TextDecoder().decode(decodeB64(parts[0]))); claims = JSON.parse(new TextDecoder().decode(decodeB64(parts[1]))); }
  catch { return false; }
  if (header.alg !== 'RS256' || !header.kid || claims.aud !== projectId || claims.iss !== `https://securetoken.google.com/${projectId}` || claims.admin !== true || claims.username !== 'ezra' || typeof claims.sub !== 'string' || !claims.sub || Number(claims.exp) <= Date.now() / 1000) return false;
  const jwksResponse = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  if (!jwksResponse.ok) return false;
  const jwks = await jwksResponse.json() as { keys: Array<JsonWebKey & { kid?: string }> };
  const jwk = jwks.keys.find((key) => key.kid === header.kid);
  if (!jwk) return false;
  try {
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, decodeB64(parts[2]), utf8(`${parts[0]}.${parts[1]}`));
  } catch { return false; }
}

function docPath(collection: string, id: string) { return `projects/${collection}/${id}`; }
function firestorePath(collection: string, ...parts: string[]) { return `${collection}/${parts.map(encodeURIComponent).join('/')}`; }

// These records are bundled from the verified public Instagram import. They do
// not need a posts/{id} document for interactions, but remain allowlisted so
// arbitrary IDs cannot create counters or likes.
const STATIC_INSTAGRAM_POST_IDS = new Set([
  'DhGFYfgFXbJ', 'DhEEGgxhCpl', 'DhEEOjahtME', 'DhEEQgJBFqu', 'DhED5dbhCEU',
  'DhED_GohdtQ', 'DhEEDFehT9K', 'DhEGBCzh8Ry', 'DhEGINaBwXh', 'DhEDeHABxBE',
  'DhEF4gbBg6R', 'DhEF8LXhc1Z', 'DhEF_ZxhptB',
]);

async function addInteraction(env: Env, kind: 'like' | 'view', postId: string, uid: string) {
  const bucket = kind === 'like' ? 'likes' : 'views';
  const userPath = `${bucket}/${encodeURIComponent(postId)}/users/${encodeURIComponent(uid)}`;
  const counterPath = `post_interactions/${encodeURIComponent(postId)}`;
  const current = await firestore(env, userPath);
  if (kind === 'view' && current.ok) return { alreadyCounted: true };
  const exists = current.ok;
  if (kind === 'like' && exists) {
    const accessToken = await serviceAccessToken(env);
    const transactionResponse = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents:beginTransaction`, {
      method: 'POST', headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ options: { readWrite: {} } }),
    });
    if (!transactionResponse.ok) throw new Error('firestore_transaction_failed');
    const { transaction } = await transactionResponse.json() as { transaction: string };
    const reread = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${userPath}?transaction=${encodeURIComponent(transaction)}`, { headers: { authorization: `Bearer ${accessToken}` } });
    const writes: unknown[] = reread.ok ? [{ delete: `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${userPath}` }] : [];
    if (reread.ok) writes.push({ transform: { document: `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${counterPath}`, fieldTransforms: [{ fieldPath: 'likes', increment: { integerValue: '-1' } }] } });
    const commit = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents:commit`, {
      method: 'POST', headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ transaction, writes }),
    });
    if (!commit.ok) throw new Error('firestore_commit_failed');
    return { liked: false, changed: true };
  }
  if (kind === 'like') {
    if (STATIC_INSTAGRAM_POST_IDS.has(postId) || postId.startsWith('gallery_')) {
      // Verified static Instagram records are published by the source import.
    } else {
    const post = await firestore(env, `posts/${encodeURIComponent(postId)}`);
    if (!post.ok) return { error: 'post_not_found' };
    const p = await post.json() as { fields?: { status?: { stringValue?: string } } };
    if (p.fields?.status?.stringValue !== 'published') return { error: 'post_not_published' };
    }
  }
  const accessToken = await serviceAccessToken(env);
  const begin = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents:beginTransaction`, { method: 'POST', headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ options: { readWrite: {} } }) });
  if (!begin.ok) throw new Error('firestore_transaction_failed');
  const { transaction } = await begin.json() as { transaction: string };
  const reread = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${userPath}?transaction=${encodeURIComponent(transaction)}`, { headers: { authorization: `Bearer ${accessToken}` } });
  if (reread.ok) {
    await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents:commit`, { method: 'POST', headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ transaction, writes: [] }) });
    return kind === 'view' ? { alreadyCounted: true } : { liked: true, changed: false };
  }
  const now = new Date().toISOString();
  const base = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/`;
  const writes: unknown[] = [
    { update: { name: `${base}${userPath}`, fields: { uid: firestoreString(uid), createdAt: { timestampValue: now } } }, currentDocument: { exists: false } },
    { transform: { document: `${base}${counterPath}`, fieldTransforms: [{ fieldPath: kind === 'like' ? 'likes' : 'views', increment: { integerValue: '1' } }] } },
  ];
  const commit = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents:commit`, { method: 'POST', headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ transaction, writes }) });
  if (!commit.ok) throw new Error('firestore_commit_failed');
  return kind === 'like' ? { liked: true, changed: true } : { counted: true };
}

async function adminRequest(request: Request, env: Env) {
  const token = request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token || !(await verifyAdminIdToken(token, env.FIREBASE_PROJECT_ID))) return false;
  return true;
}

async function uploadToCatbox(bytes: ArrayBuffer, type: string, name: string) {
  const form = new FormData();
  form.append('reqtype', 'fileupload');
  form.append('fileToUpload', new Blob([bytes], { type }), name || 'bandido-image');
  const response = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form });
  const url = (await response.text()).trim();
  if (!response.ok || !url.startsWith('https://')) throw new Error('catbox_upload_failed');
  return url;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') ?? '';
    const allowedOrigin = origin && origin === env.SITE_ORIGIN ? origin : undefined;

    if (request.method === 'OPTIONS') {
      if (!allowedOrigin) return new Response(null, { status: 403, headers: { vary: 'Origin' } });
      return new Response(null, { status: 204, headers: {
        'access-control-allow-origin': allowedOrigin,
        'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'access-control-allow-headers': 'authorization,content-type,x-file-name',
        'access-control-max-age': '600', vary: 'Origin',
      } });
    }

    if (url.pathname === '/health' && request.method === 'GET') return json({ ok: true, firebaseConfigured: Boolean(env.FIREBASE_API_KEY && env.FIREBASE_PROJECT_ID), imagesConfigured: !!env.BANDIDO_IMAGES, adminCredentialsConfigured: !!env.FIREBASE_SERVICE_ACCOUNT_JSON }, 200, allowedOrigin);
    if (url.pathname === '/firebase-config' && request.method === 'GET') {
      const config = [env.FIREBASE_API_KEY, env.FIREBASE_AUTH_DOMAIN, env.FIREBASE_PROJECT_ID, env.FIREBASE_STORAGE_BUCKET, env.FIREBASE_MESSAGING_SENDER_ID, env.FIREBASE_APP_ID];
      if (config.some((value) => !value)) return json({ error: 'firebase_not_configured' }, 503, allowedOrigin);
      return json({ apiKey: env.FIREBASE_API_KEY, authDomain: env.FIREBASE_AUTH_DOMAIN, projectId: env.FIREBASE_PROJECT_ID, storageBucket: env.FIREBASE_STORAGE_BUCKET, messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID, appId: env.FIREBASE_APP_ID }, 200, allowedOrigin);
    }

    if (url.pathname === '/gallery' && request.method === 'GET') {
      const selected = gallerySlot(url.searchParams.get('slot'));
      const slots = await Promise.all(Array.from({ length: GALLERY_SLOT_COUNT }, (_, index) => readGallery(env, selected === null ? index : selected)));
      const records = selected === null ? slots : slots.slice(0, 1);
      return json({ slots: records.map((items) => items.map((item) => ({ ...item, url: `${url.origin}/images?key=${encodeURIComponent(item.path)}` }))) }, 200, allowedOrigin);
    }

    if (url.pathname === '/galleries' && request.method === 'GET') {
      const id = galleryId(url.searchParams.get('id'));
      const kind = galleryKind(url.searchParams.get('kind'));
      const selectedSlot = gallerySlot(url.searchParams.get('slot'), kind === 'bloom' ? 7 : 3);
      if (!id || !kind || (kind !== 'carousel' && selectedSlot === null)) return json({ error: 'invalid_gallery' }, 400, allowedOrigin);
      const items = await readCollectionGallery(env, id, kind, selectedSlot ?? undefined);
      return json({ items: items.map((item) => ({ ...item, url: `${url.origin}/images?key=${encodeURIComponent(item.path)}` })) }, 200, allowedOrigin);
    }

    if (url.pathname === '/admin/login' && request.method === 'POST') {
      if (!allowedOrigin) return json({ error: 'origin_not_allowed' }, 403);
      let input: { username?: unknown; password?: unknown };
      try { input = await request.json() as typeof input; } catch { return json({ error: 'invalid_json' }, 400, allowedOrigin); }
      if (input.username !== 'ezra' || typeof input.password !== 'string' || input.password.length < 12 || input.password.length > 256) return json({ error: 'invalid_credentials' }, 401, allowedOrigin);
      if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return json({ error: 'admin_backend_not_configured' }, 503, allowedOrigin);
      let diagnostic = 'service_account_parse';
      try {
        const existing = await firestore(env, 'settings/admin', {}, (stage) => { diagnostic = stage; });
        if (existing.status === 404) {
          diagnostic = 'password_hash';
          const salt = crypto.getRandomValues(new Uint8Array(16));
          const digest = await passwordHash(input.password, salt);
          diagnostic = 'create_admin_record';
          const created = await firestore(env, 'settings?documentId=admin', { method: 'POST', body: JSON.stringify({ fields: adminFields(b64url(salt), digest) }) });
          if (!created.ok) return json({ error: 'admin_setup_conflict' }, 409, allowedOrigin);
          diagnostic = 'sign_custom_token';
          const customToken = await issueFirebaseCustomToken(env);
          return json({ customToken, firstLogin: true }, 200, allowedOrigin);
        }
        if (!existing.ok) return json({ error: 'admin_store_unavailable' }, 503, allowedOrigin);
        const data = await existing.json() as { fields?: Record<string, { stringValue?: string }> };
        const fields = data.fields || {};
        const salt = fields.salt?.stringValue;
        const saved = fields.passwordHash?.stringValue;
        if (!salt || !saved || fields.username?.stringValue !== 'ezra') return json({ error: 'invalid_credentials' }, 401, allowedOrigin);
        diagnostic = 'password_hash';
        const actual = await passwordHash(input.password, decodeB64(salt));
        const a = utf8(actual), b = utf8(saved); let diff = a.length ^ b.length;
        for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] || 0) ^ (b[i] || 0);
        if (diff !== 0) return json({ error: 'invalid_credentials' }, 401, allowedOrigin);
        diagnostic = 'sign_custom_token';
        return json({ customToken: await issueFirebaseCustomToken(env) }, 200, allowedOrigin);
      } catch (caught) {
        const rawCode = caught instanceof Error ? caught.message : '';
        const diagnosticCode = /^[a-z][a-z0-9_-]{0,79}$/.test(rawCode) ? rawCode : 'unexpected_error';
        return json({ error: 'admin_auth_unavailable', diagnostic, diagnosticCode }, 503, allowedOrigin);
      }
    }

    if (url.pathname === '/images' && request.method === 'GET') {
      const key = url.searchParams.get('key') || '';
      if (!isImageKey(key)) return json({ error: 'invalid_key' }, 400, allowedOrigin);
      const result = await env.BANDIDO_IMAGES.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!(result.value instanceof ArrayBuffer)) return json({ error: 'image_not_found' }, 404, allowedOrigin);
      const type = typeof result.metadata?.contentType === 'string' && ALLOWED_IMAGE_TYPES.has(result.metadata.contentType) ? result.metadata.contentType : 'application/octet-stream';
      const response = new Response(result.value, { headers: { 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', ...(allowedOrigin ? { 'access-control-allow-origin': allowedOrigin } : {}) } });
      return response;
    }

    if (url.pathname === '/gallery' && ['POST', 'DELETE'].includes(request.method)) {
      if (!allowedOrigin) return json({ error: 'origin_not_allowed' }, 403);
      if (!(await adminRequest(request, env))) return json({ error: 'unauthorized' }, 401, allowedOrigin);
      const selected = gallerySlot(url.searchParams.get('slot'));
      if (request.method === 'POST') {
        if (selected === null) return json({ error: 'invalid_gallery_slot' }, 400, allowedOrigin);
        const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() || '';
        const size = Number(request.headers.get('content-length') || 0);
        if (!ALLOWED_IMAGE_TYPES.has(type) || size > MAX_IMAGE_SIZE) return json({ error: 'invalid_image' }, 400, allowedOrigin);
        const bytes = await request.arrayBuffer();
        if (!bytes.byteLength || bytes.byteLength > MAX_IMAGE_SIZE) return json({ error: 'invalid_image_size' }, 400, allowedOrigin);
        if (!matchesImageType(new Uint8Array(bytes), type)) return json({ error: 'image_type_mismatch' }, 415, allowedOrigin);
        const key = `gallery/slot-${selected}/${crypto.randomUUID()}`;
        const altHeader = request.headers.get('x-file-name') || '';
        const alt = altHeader ? decodeURIComponent(altHeader).slice(0, 180) : `صورة المربع ${selected + 1}`;
        await env.BANDIDO_IMAGES.put(key, bytes, { metadata: { contentType: type, alt } });
        return json({ path: key, url: `${url.origin}/images?key=${encodeURIComponent(key)}`, alt }, 201, allowedOrigin);
      }
      const key = url.searchParams.get('key') || '';
      const match = key.match(/^gallery\/slot-([0-3])\//);
      if (!match || !isGalleryKey(key)) return json({ error: 'invalid_key' }, 400, allowedOrigin);
      await env.BANDIDO_IMAGES.delete(key);
      return json({ ok: true }, 200, allowedOrigin);
    }

    if (url.pathname === '/galleries' && ['POST', 'DELETE'].includes(request.method)) {
      if (!allowedOrigin) return json({ error: 'origin_not_allowed' }, 403);
      if (!(await adminRequest(request, env))) return json({ error: 'unauthorized' }, 401, allowedOrigin);
      const id = galleryId(url.searchParams.get('id'));
      const kind = galleryKind(url.searchParams.get('kind'));
      const selectedSlot = gallerySlot(url.searchParams.get('slot'), kind === 'bloom' ? 7 : 3);
      if (request.method === 'DELETE' && url.searchParams.get('all') === '1') {
        if (!id || !kind) return json({ error: 'invalid_gallery' }, 400, allowedOrigin);
        if (!/^g-[0-9]{8,}-[A-Za-z0-9_-]{8,80}$/.test(id)) return json({ error: 'managed_gallery_only' }, 403, allowedOrigin);
        let cursor: string | undefined;
        let deleted = 0;
        do {
          const listed = await env.BANDIDO_IMAGES.list({ prefix: `galleries/${id}/`, cursor });
          await Promise.all(listed.keys.map((item) => env.BANDIDO_IMAGES.delete(item.name)));
          deleted += listed.keys.length;
          cursor = listed.list_complete ? undefined : listed.cursor;
        } while (cursor);
        return json({ ok: true, deleted }, 200, allowedOrigin);
      }
      if (!id || !kind || (kind !== 'carousel' && selectedSlot === null)) return json({ error: 'invalid_gallery' }, 400, allowedOrigin);
      if (request.method === 'POST') {
        const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() || '';
        const size = Number(request.headers.get('content-length') || 0);
        if (!ALLOWED_IMAGE_TYPES.has(type) || size > MAX_IMAGE_SIZE) return json({ error: 'invalid_image' }, 400, allowedOrigin);
        const bytes = await request.arrayBuffer();
        if (!bytes.byteLength || bytes.byteLength > MAX_IMAGE_SIZE) return json({ error: 'invalid_image_size' }, 400, allowedOrigin);
        if (!matchesImageType(new Uint8Array(bytes), type)) return json({ error: 'image_type_mismatch' }, 415, allowedOrigin);
        const folder = kind === 'carousel' ? 'carousel' : kind === 'bloom' ? `bloom-section-${selectedSlot}` : `mosaic-slot-${selectedSlot}`;
        const createdAt = new Date().toISOString();
        const key = `galleries/${id}/${folder}/${Date.now()}-${crypto.randomUUID()}`;
        const altHeader = request.headers.get('x-file-name') || '';
        const alt = altHeader ? decodeURIComponent(altHeader).slice(0, 180) : 'صورة المعرض';
        const index = await readGalleryIndex(env, id);
        index.push({ path: key, alt, kind, ...(kind === 'carousel' ? {} : { slot: selectedSlot ?? 0 }), createdAt });
        try {
          await writeGalleryIndex(env, id, index);
          await env.BANDIDO_IMAGES.put(key, bytes, { metadata: { contentType: type, alt, createdAt } });
          return json({ path: key, url: `${url.origin}/images?key=${encodeURIComponent(key)}`, alt, storage: 'kv' }, 201, allowedOrigin);
        } catch {
          const externalUrl = await uploadToCatbox(bytes, type, alt);
          return json({ path: externalUrl, url: externalUrl, alt, storage: 'catbox' }, 201, allowedOrigin);
        }
      }
      const key = url.searchParams.get('key') || '';
      if (!isCollectionGalleryKey(key) || !key.startsWith(`galleries/${id}/`)) return json({ error: 'invalid_key' }, 400, allowedOrigin);
      await env.BANDIDO_IMAGES.delete(key);
      const index = await readGalleryIndex(env, id);
      await writeGalleryIndex(env, id, index.filter((item) => item.path !== key));
      return json({ ok: true }, 200, allowedOrigin);
    }

    if ((url.pathname === '/images' && ['POST', 'DELETE'].includes(request.method))) {
      if (!allowedOrigin) return json({ error: 'origin_not_allowed' }, 403);
      if (!(await adminRequest(request, env))) return json({ error: 'unauthorized' }, 401, allowedOrigin);
      if (request.method === 'POST') {
        const postId = url.searchParams.get('postId') || '';
        if (!/^[A-Za-z0-9_-]{1,120}$/.test(postId)) return json({ error: 'invalid_post_id' }, 400, allowedOrigin);
        const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() || '';
        const size = Number(request.headers.get('content-length') || 0);
        if (!ALLOWED_IMAGE_TYPES.has(type) || size > MAX_IMAGE_SIZE) return json({ error: 'invalid_image' }, 400, allowedOrigin);
        const bytes = await request.arrayBuffer();
        if (!bytes.byteLength || bytes.byteLength > MAX_IMAGE_SIZE) return json({ error: 'invalid_image_size' }, 400, allowedOrigin);
        if (!matchesImageType(new Uint8Array(bytes), type)) return json({ error: 'image_type_mismatch' }, 415, allowedOrigin);
        const key = `posts/${postId}/${crypto.randomUUID()}`;
        await env.BANDIDO_IMAGES.put(key, bytes, { metadata: { contentType: type } });
        return json({ key, url: `${url.origin}/images?key=${encodeURIComponent(key)}` }, 201, allowedOrigin);
      }
      const key = url.searchParams.get('key') || '';
      if (!/^posts\/[A-Za-z0-9_-]{1,120}\/[A-Za-z0-9_-]{1,100}$/.test(key)) return json({ error: 'invalid_key' }, 400, allowedOrigin);
      await env.BANDIDO_IMAGES.delete(key);
      return json({ ok: true }, 200, allowedOrigin);
    }

    const interaction = url.pathname.match(/^\/interactions\/(likes|views)\/([A-Za-z0-9_-]{1,120})$/);
    if (interaction && request.method === 'POST') {
      if (!allowedOrigin) return json({ error: 'origin_not_allowed' }, 403);
      const idToken = request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
      if (!idToken) return json({ error: 'unauthorized' }, 401, allowedOrigin);
      try {
        const claims = await verifyAnyIdToken(idToken, env.FIREBASE_PROJECT_ID);
        if (!claims || typeof claims.sub !== 'string') return json({ error: 'unauthorized' }, 401, allowedOrigin);
        const result = await addInteraction(env, interaction[1] === 'likes' ? 'like' : 'view', interaction[2], claims.sub);
        if ('error' in result) return json(result, 404, allowedOrigin);
        return json(result, 200, allowedOrigin);
      } catch { return json({ error: 'interaction_unavailable' }, 503, allowedOrigin); }
    }

    if (url.pathname === '/generate-image' && request.method === 'POST') {
      if (!allowedOrigin) return json({ error: 'origin_not_allowed' }, 403);
      let body: unknown;
      try { body = await request.json(); } catch { return json({ error: 'invalid_json' }, 400, allowedOrigin); }
      if (!body || typeof body !== 'object') return json({ error: 'invalid_request' }, 400, allowedOrigin);
      const input = body as { prompt?: unknown; count?: unknown };
      if (typeof input.prompt !== 'string' || input.prompt.trim().length < 2 || input.prompt.length > 2000) return json({ error: 'invalid_prompt', message: 'اكتب وصفًا بين حرفين و2000 حرف.' }, 400, allowedOrigin);
      const count = Number(input.count ?? 1);
      if (!Number.isInteger(count) || count < 1 || count > 10) return json({ error: 'invalid_count' }, 400, allowedOrigin);
      return json({ error: 'image_provider_not_configured', message: 'مزود إنشاء الصور غير مهيأ على Worker.' }, 503, allowedOrigin);
    }
    return json({ error: 'not_found' }, 404, allowedOrigin);
  },
};

async function verifyAnyIdToken(token: string, projectId: string) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(decodeB64(parts[0]))) as { kid?: string; alg?: string };
    const claims = JSON.parse(new TextDecoder().decode(decodeB64(parts[1]))) as Record<string, unknown>;
    if (header.alg !== 'RS256' || !header.kid || claims.aud !== projectId || claims.iss !== `https://securetoken.google.com/${projectId}` || typeof claims.sub !== 'string' || !claims.sub || Number(claims.exp) <= Date.now() / 1000) return null;
    const response = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
    if (!response.ok) return null;
    const keys = (await response.json() as { keys: Array<JsonWebKey & { kid?: string }> }).keys;
    const jwk = keys.find((item) => item.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, decodeB64(parts[2]), utf8(`${parts[0]}.${parts[1]}`)))) return null;
    return claims;
  } catch { return null; }
}
