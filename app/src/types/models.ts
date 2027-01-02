import type { GalleryImage } from '../components/ImageCarousel';

export interface Post {
  id: string;
  title: string;
  description?: string;
  caption?: string;
  category?: string;
  status?: 'draft' | 'published' | 'trash' | string;
  media?: GalleryImage[];
  instagramUrl?: string;
  firebasePost?: boolean;
  publishedAt?: string | { toDate: () => Date };
  deletedAt?: string;
}

export interface Activity {
  id: string;
  action?: string;
  postId?: string;
  createdAt?: string;
}

export type ManagedGalleryKind = 'mosaic' | 'carousel' | 'bloom';
export type BloomDisplaySize = 'compact' | 'medium' | 'large';
export type BloomPosition = 'after-gallery' | 'before-posts';

export interface BloomSection {
  id: string;
  title: string;
  category: string;
  on: boolean;
}

export interface ManagedGallery {
  id: string;
  title: string;
  kind: ManagedGalleryKind;
  slotTitles?: string[];
  sections?: BloomSection[];
  displaySize?: BloomDisplaySize;
  position?: BloomPosition;
  createdAt?: string;
  externalMedia?: Array<GalleryImage & { slot?: number; storage?: 'catbox' }>;
}

export interface ManagedGalleryData {
  carousel: GalleryImage[];
  slots: GalleryImage[][];
}

export type ThemeScheduleInput = {
  start: string;
  end: string;
  priority: number;
  calendar: 'hijri' | 'gregorian';
};

export type AdminTabId = 'themes' | 'publishing' | 'galleries' | 'drafts' | 'activity';
