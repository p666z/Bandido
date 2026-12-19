import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { instagramPosts } from './instagram-posts';

describe('verified Instagram archive assets', () => {
  it('includes every currently verified post once with a caption and official source', () => {
    expect(instagramPosts).toHaveLength(13);
    expect(new Set(instagramPosts.map((post) => post.id)).size).toBe(instagramPosts.length);
    for (const post of instagramPosts) {
      expect(post.caption.trim()).not.toBe('');
      expect(post.instagramUrl).toBe(`https://www.instagram.com/p/${post.id}/`);
      expect(post.status).toBe('published');
    }
  });

  it('ships each verified post image as a local public asset', () => {
    for (const post of instagramPosts) {
      expect(post.media).toHaveLength(1);
      const publicPath = post.media[0].url.replace(/^\/Bandido\//, '');
      expect(existsSync(resolve(process.cwd(), 'app/public', publicPath))).toBe(true);
    }
  });
});
