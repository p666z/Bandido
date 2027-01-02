import { addDoc, collection, type Firestore } from 'firebase/firestore';
import type { GalleryImage } from '../components/ImageCarousel';
import type { AdminTabId, ManagedGallery, ManagedGalleryData, Post } from '../types/models';

export const logo = `${import.meta.env.BASE_URL}icons/logo.jpg`;

export const verifiedPost: Post = {
  id: 'DhEEGgxhCpl',
  title: 'واكس بانديدو — الإصدار رقم 6',
  description: 'تصفيف فوق المتوسط مع لمعة قوية.',
  caption: 'بانديدو الإصدار الجديد واكس رقم 6 تصفيف فوق المتوسط مع لمعه قويه',
  status: 'fallback',
  instagramUrl: 'https://www.instagram.com/bandido_iraq2/p/DhEEGgxhCpl/',
};

export const defaultSchedulePriority = (id: string) =>
  id === 'ramadan' ? 20 : id === 'eid-fitr' || id === 'eid-adha' ? 30 : 10;

export const ADMIN_TABS: readonly { id: AdminTabId; label: string; group: 'brand' | 'content' | 'system'; description: string }[] = [
  { id: 'themes', label: 'الثيمات', group: 'brand', description: 'مكتبة المظهر والجدولة الموسمية' },
  { id: 'publishing', label: 'النشر', group: 'content', description: 'المنشورات الظاهرة للزوار' },
  { id: 'galleries', label: 'المعارض والصور', group: 'content', description: 'المربعات والمعارض المتسلسلة' },
  { id: 'drafts', label: 'المسودات', group: 'content', description: 'الإنشاء والاستيراد وسلة المحذوفات' },
  { id: 'activity', label: 'سجل النشاط', group: 'system', description: 'آخر العمليات الإدارية المسجلة' },
];

export function formatDate(value?: Post['publishedAt']) {
  if (!value) return 'التاريخ غير متوفر';
  const date = typeof value === 'string' ? new Date(value) : value.toDate();
  if (Number.isNaN(date.getTime())) return 'التاريخ غير متوفر';
  return new Intl.DateTimeFormat('ar-IQ', { dateStyle: 'medium' }).format(date);
}

export function formatDateTime(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('ar-IQ', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function galleryInteractionId(image: GalleryImage) {
  const source = image.path || image.url;
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash = Math.imul(hash ^ source.charCodeAt(index), 16777619);
  }
  return `gallery_${(hash >>> 0).toString(36)}`;
}

export function postImages(posts: Post[]): GalleryImage[] {
  return posts.flatMap((post) => (post.media || []).map((image) => ({
    ...image,
    title: post.title,
    description: post.description || post.caption || '',
    date: formatDate(post.publishedAt),
  })));
}

export async function logAdmin(db: Firestore, uid: string, action: string, postId?: string) {
  try {
    await addDoc(collection(db, 'admin_activity'), {
      uid,
      action,
      ...(postId ? { postId } : {}),
      createdAt: new Date().toISOString(),
    });
  } catch {
    /* activity audit must not make the primary action fail */
  }
}

export async function loadManagedGallery(workerUrl: string, gallery: ManagedGallery): Promise<ManagedGalleryData> {
  const external = gallery.externalMedia || [];
  if (gallery.kind === 'carousel') {
    const response = await fetch(`${workerUrl}/galleries?id=${encodeURIComponent(gallery.id)}&kind=carousel`, { cache: 'no-store' });
    if (!response.ok) throw new Error('gallery_load_failed');
    const payload = await response.json() as { items?: unknown };
    return { carousel: [...(Array.isArray(payload.items) ? payload.items as GalleryImage[] : []), ...external], slots: [[], [], [], []] };
  }
  const slotCount = gallery.kind === 'bloom' ? 8 : 4;
  const results = await Promise.all(Array.from({ length: slotCount }, async (_, slot) => {
    const response = await fetch(`${workerUrl}/galleries?id=${encodeURIComponent(gallery.id)}&kind=${gallery.kind}&slot=${slot}`, { cache: 'no-store' });
    if (!response.ok) return [];
    const payload = await response.json() as { items?: unknown };
    return Array.isArray(payload.items) ? payload.items as GalleryImage[] : [];
  }));
  return {
    carousel: [],
    slots: results.map((images, slot) => [...images, ...external.filter((image) => image.slot === slot)]),
  };
}
