import { describe, expect, it } from 'vitest';
import { instagramPostId, isOfficialBandidoRecord, isInstagramPostUrl, usableMedia } from './instagram-import';

describe('Instagram import validation', () => {
  it('accepts official HTTPS post, reel and TV URLs only', () => {
    expect(isInstagramPostUrl('https://www.instagram.com/p/DhEEGgxhCpl/')).toBe(true);
    expect(isInstagramPostUrl('https://instagram.com/reel/Abc123/')).toBe(true);
    expect(isInstagramPostUrl('https://www.instagram.com/bandido_iraq2/')).toBe(false);
    expect(isInstagramPostUrl('http://www.instagram.com/p/Abc123/')).toBe(false);
    expect(isInstagramPostUrl('https://instagram.com.attacker.test/p/Abc123/')).toBe(false);
  });

  it('requires the official account identity and derives id from the validated URL', () => {
    const url = 'https://www.instagram.com/p/DhEEGgxhCpl/';
    expect(isOfficialBandidoRecord({ username: '@bandido_iraq2' }, url)).toBe(true);
    expect(isOfficialBandidoRecord({ owner: { username: 'other_account' } }, url)).toBe(false);
    expect(isOfficialBandidoRecord({}, url)).toBe(false);
    expect(instagramPostId('DhEEGgxhCpl', url)).toBe('DhEEGgxhCpl');
    expect(instagramPostId('otherId', url)).toBe('DhEEGgxhCpl');
    expect(instagramPostId('DhEEGgxhCpl', 'https://example.test/p/DhEEGgxhCpl/')).toBe('');
  });

  it('keeps only HTTPS media entries and preserves allowed gallery metadata', () => {
    const media = usableMedia([
      'https://cdn.example.test/photo.jpg',
      { url: 'javascript:alert(1)', alt: 'bad' },
      { url: 'https://cdn.example.test/second.webp', alt: 'product', path: 'posts/p/second.webp' },
      null,
    ]);
    expect(media).toHaveLength(2);
    expect(media[0].alt).toBe('صورة من BANDIDO');
    expect(media[1].path).toBe('posts/p/second.webp');
  });
});
