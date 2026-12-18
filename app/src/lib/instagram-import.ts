import type { GalleryImage } from '../components/ImageCarousel';

export function isInstagramPostUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && ['instagram.com', 'www.instagram.com'].includes(url.hostname)
      && /^\/(?:p|reel|tv)\/[^/]+/.test(url.pathname);
  } catch { return false; }
}

export function isOfficialBandidoRecord(item: Record<string, unknown>, url: string) {
  if (!isInstagramPostUrl(url)) return false;
  const owner = item.username ?? item.ownerUsername ?? item.account
    ?? (item.owner && typeof item.owner === 'object' ? (item.owner as Record<string, unknown>).username : '');
  return String(owner ?? '').replace(/^@/, '').trim().toLowerCase() === 'bandido_iraq2';
}

export function instagramPostId(value: unknown, url: string) {
  if (!isInstagramPostUrl(url)) return '';
  const pathId = new URL(url).pathname.match(/^\/(?:p|reel|tv)\/([\w-]+)/)?.[1] ?? '';
  const explicit = String(value ?? '').trim();
  return /^[\w-]{5,40}$/.test(explicit) && explicit === pathId ? explicit : pathId;
}

export function usableMedia(input: unknown): GalleryImage[] {
  if (!Array.isArray(input)) return [];
  return input.flatMap((value) => {
    if (typeof value === 'string') return /^https:\/\//i.test(value) ? [{ url: value, alt: 'صورة من BANDIDO' }] : [];
    if (!value || typeof value !== 'object' || !('url' in value)) return [];
    const item = value as Record<string, unknown>;
    const url = String(item.url ?? '');
    if (!/^https:\/\//i.test(url)) return [];
    return [{
      url,
      alt: String(item.alt ?? 'صورة من BANDIDO'),
      ...(item.prompt ? { prompt: String(item.prompt) } : {}),
      ...(item.path ? { path: String(item.path) } : {}),
    }];
  });
}
