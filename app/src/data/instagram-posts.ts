import type { GalleryImage } from '../components/ImageCarousel';

export interface ImportedInstagramPost {
  id: string;
  title: string;
  description: string;
  caption: string;
  category: string;
  status: 'published';
  publishedAt: string;
  instagramUrl: string;
  media: GalleryImage[];
}

const records: Array<[string, string, string]> = [
  ['DhGFYfgFXbJ', 'كل أنواع واكسات بانديدو وصلت 🔥\nبلاستك ومعدن، تثبيت وتصفيف من الخفيف إلى القوي.\nاختار التثبيت اللي يناسبك وسوي ستايلك بإيدك! 💈🖤', '2026-12-18'],
  ['DhEEGgxhCpl', 'بانديدو الإصدار الجديد واكس رقم 6 تصفيف فوق المتوسط مع لمعه قويه', '2026-12-17'],
  ['DhEEOjahtME', 'بانديدو الإصدار الجديد واكس رقم 7 تصفيف قوي مع لمعه قويه', '2026-12-17'],
  ['DhEEQgJBFqu', 'بانديدو الإصدار الجديد واكس رقم 8 تصفيف قوي جدا مع لمعه قويه', '2026-12-17'],
  ['DhED5dbhCEU', 'بانديدو الإصدار الجديد واكس رقم 3 تصفيف فوق الخفيف مع لمعه قويه', '2026-12-17'],
  ['DhED_GohdtQ', 'بانديدو الإصدار الجديد واكس رقم 4 تصفيف متوسط مع لمعه قويه', '2026-12-17'],
  ['DhEEDFehT9K', 'بانديدو الإصدار الجديد واكس رقم 5 تصفيف متوسط مع لمعه قويه', '2026-12-17'],
  ['DhEGBCzh8Ry', 'بانديدو واكس بلاستك رقم 7 تصفيف قوي مع لمعه قويه', '2026-12-17'],
  ['DhEGINaBwXh', 'بانديدو واكس بلاستك رقم 8 تصفيف قوي جدا مع لمعه قويه', '2026-12-17'],
  ['DhEDeHABxBE', 'بانديدو الإصدار الجديد واكس رقم 2 تصفيف خفيف مع لمعه قويه', '2026-12-17'],
  ['DhEF4gbBg6R', 'بانديدو واكس بلاستك رقم 4 تصفيف فوق الخفيف مع لمعه قويه', '2026-12-17'],
  ['DhEF8LXhc1Z', 'بانديدو واكس بلاستك رقم 5 تصفيف متوسط مع لمعه قويه', '2026-12-17'],
  ['DhEF_ZxhptB', 'بانديدو واكس بلاستك رقم 6 تصفيف متوسط قوي مع لمعه قويه', '2026-12-17'],
];

export const instagramPosts: ImportedInstagramPost[] = records.map(([id, caption, date]) => ({
  id,
  title: caption.split('\n')[0].slice(0, 180),
  description: caption,
  caption,
  category: 'منشور Instagram',
  status: 'published',
  publishedAt: date,
  instagramUrl: `https://www.instagram.com/p/${id}/`,
  media: [{
    url: `/Bandido/images/instagram/${id}.jpg`,
    alt: `${caption.split('\n')[0]} — BANDIDO`,
  }],
}));
