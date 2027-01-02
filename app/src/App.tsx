import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type CSSProperties } from 'react';
import { Link, Route, Routes, useParams, useLocation } from 'react-router-dom';
import {
  addDoc, arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, getDocs,
  limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
  type Firestore,
} from 'firebase/firestore';
import {
  getIdToken, getIdTokenResult, onAuthStateChanged, signInAnonymously,
  signInWithCustomToken, signOut, type Auth, type User,
} from 'firebase/auth';
import {
  ArrowLeft, Heart, Instagram, Menu, ShieldCheck, X, LogOut,
  Upload, Trash2, RotateCcw, Pencil, Check, ChevronDown, ChevronUp,
} from 'lucide-react';
import { getFirebaseRuntime, getWorkerUrl, type FirebaseRuntime } from './lib/firebase';
import { ImageCarousel, type GalleryImage } from './components/ImageCarousel';
import { instagramPostId, isOfficialBandidoRecord, isInstagramPostUrl, usableMedia } from './lib/instagram-import';
import { instagramPosts } from './data/instagram-posts';
import { ALL_THEMES, BASE_THEMES, SEASONAL_THEMES, activeScheduledTheme, automaticSeasonalTheme, isValidTheme, resolveTheme, seasonalById, shouldApplyPublishedTheme, themeCssVariables, type SeasonalTheme, type ThemeSchedule } from './lib/theme-system';

interface Post {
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
interface Activity { id: string; action?: string; postId?: string; createdAt?: string; }
type ManagedGalleryKind = 'mosaic' | 'carousel' | 'bloom';
type BloomDisplaySize = 'compact' | 'medium' | 'large';
type BloomPosition = 'after-gallery' | 'before-posts';
interface BloomSection { id: string; title: string; category: string; on: boolean; }
interface ManagedGallery { id: string; title: string; kind: ManagedGalleryKind; slotTitles?: string[]; sections?: BloomSection[]; displaySize?: BloomDisplaySize; position?: BloomPosition; createdAt?: string; externalMedia?: Array<GalleryImage & { slot?: number; storage?: 'catbox' }> }
interface ManagedGalleryData { carousel: GalleryImage[]; slots: GalleryImage[][]; }
type ThemeScheduleInput = { start: string; end: string; priority: number; calendar: 'hijri' | 'gregorian' };
const defaultSchedulePriority = (id: string) => id === 'ramadan' ? 20 : id === 'eid-fitr' || id === 'eid-adha' ? 30 : 10;
const themes = BASE_THEMES;
const seasonalThemes = SEASONAL_THEMES;
type AdminTabId = 'themes' | 'publishing' | 'galleries' | 'drafts' | 'activity';
const ADMIN_TABS: readonly { id: AdminTabId; label: string }[] = [
  { id: 'themes', label: 'الثيمات' }, { id: 'publishing', label: 'النشر' },
  { id: 'galleries', label: 'المعارض والصور' }, { id: 'drafts', label: 'المسودات' },
  { id: 'activity', label: 'سجل النشاط' },
];
function ThemeHeart({ variant }: { variant: number }) {
  const paths = [
    <><path d="M12 20.7 3.9 12.8C-.8 8.2 2.2 1.8 7.1 2.1c2.1.1 3.8 1.3 4.9 3.1 1.1-1.8 2.8-3 4.9-3.1 4.9-.3 7.9 6.1 3.2 10.7Z"/><path className="heart-gleam" d="m7.2 7.3.7-1.4m-2.3 3.2.9.2"/></>,
    <><path d="M12 20.8 3.7 12.6C-.5 8.5 2.3 2 7.2 2.2c2 .1 3.7 1.1 4.8 3 1.1-1.9 2.8-2.9 4.8-3 4.9-.2 7.7 6.3 3.5 10.4Z"/><path className="heart-inner" d="M12 17.2 6.2 11.5c-2.1-2.1-.7-5.2 1.5-5.1 2 .1 3.2 1.6 4.3 3.1 1.1-1.5 2.3-3 4.3-3.1 2.2-.1 3.6 3 1.5 5.1Z"/></>,
    <><path d="m12 21-2.3-5.3-5.5-2.2 5.5-2.3L12 6l2.3 5.2 5.5 2.3-5.5 2.2Z"/><path className="heart-inner" d="M12 17.2 8.3 13.5 12 9.8l3.7 3.7Z"/></>,
    <><path d="M12 21c-1.5-3.7-7.8-5.2-8.4-10.5C3.1 6.2 6.2 3 9.6 4.2c1.1.4 1.9 1.2 2.4 2.3.5-1.1 1.3-1.9 2.4-2.3 3.4-1.2 6.5 2 6 6.3C19.8 15.8 13.5 17.3 12 21Z"/><path className="heart-inner" d="M12 16.5c-1.1-2.1-4.2-3.4-4.4-6.1-.2-2.1 2.2-3.1 3.4-1.4l1 1.5 1-1.5c1.2-1.7 3.6-.7 3.4 1.4-.2 2.7-3.3 4-4.4 6.1Z"/></>,
  ];
  return <svg className={`theme-heart theme-heart-${variant % 4}`} viewBox="0 0 24 24" aria-hidden="true">{paths[variant % 4]}</svg>;
}
function SantaHat() {
  return <svg className="christmas-santa-hat" viewBox="0 0 180 120" aria-hidden="true" focusable="false">
    <path className="santa-hat-red" d="M28 86C43 48 73 18 120 8c-4 19 4 37 28 52l-9 26Z" />
    <path className="santa-hat-white" d="M21 82c25-5 65 0 121 1 12 0 20 6 18 15-2 10-15 13-27 9-38-12-76-14-112-6-9 2-15-4-14-10 1-5 5-8 14-9Z" />
    <circle className="santa-hat-pom" cx="125" cy="10" r="14" />
  </svg>;
}
function ThemeDecor({ themeId, compact = false }: { themeId: string; compact?: boolean }) {
  const theme = seasonalById[themeId];
  if (!theme) return null;
  return <div className={`theme-decor theme-decor-${theme.visual} theme-decor-${theme.id}${compact ? ' compact' : ''}`} aria-hidden="true"><img className="theme-decor-art" src={`${import.meta.env.BASE_URL}themes/${theme.id}/ornament.svg`} alt="" draggable="false" onError={(event) => { event.currentTarget.hidden = true; }}/><div className="theme-decor-fallback" aria-hidden="true">{theme.motifs.join(' ')}</div></div>;
}
const logo = `${import.meta.env.BASE_URL}icons/logo.jpg`;
const verifiedPost: Post = {
  id: 'DhEEGgxhCpl',
  title: 'واكس بانديدو — الإصدار رقم 6',
  description: 'تصفيف فوق المتوسط مع لمعة قوية.',
  caption: 'بانديدو الإصدار الجديد واكس رقم 6 تصفيف فوق المتوسط مع لمعه قويه',
  status: 'fallback',
  instagramUrl: 'https://www.instagram.com/bandido_iraq2/p/DhEEGgxhCpl/',
};

function formatDate(value?: Post['publishedAt']) {
  if (!value) return 'التاريخ غير متوفر';
  const date = typeof value === 'string' ? new Date(value) : value.toDate();
  if (Number.isNaN(date.getTime())) return 'التاريخ غير متوفر';
  return new Intl.DateTimeFormat('ar-IQ', { dateStyle: 'medium' }).format(date);
}
function galleryInteractionId(image: GalleryImage) {
  const source = image.path || image.url;
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) hash = Math.imul(hash ^ source.charCodeAt(index), 16777619);
  return `gallery_${(hash >>> 0).toString(36)}`;
}
function postImages(posts: Post[]): GalleryImage[] {
  return posts.flatMap((post) => (post.media || []).map((image) => ({
    ...image,
    title: post.title,
    description: post.description || post.caption || '',
    date: formatDate(post.publishedAt),
  })));
}
async function logAdmin(db: Firestore, uid: string, action: string, postId?: string) {
  try {
    await addDoc(collection(db, 'admin_activity'), {
      uid, action, ...(postId ? { postId } : {}), createdAt: new Date().toISOString(),
    });
  } catch { /* activity audit must not make the primary action fail */ }
}
async function loadManagedGallery(workerUrl: string, gallery: ManagedGallery): Promise<ManagedGalleryData> {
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
  return { carousel: [], slots: results.map((images, slot) => [...images, ...external.filter((image) => image.slot === slot)]) };
}

function App() {
  const location = useLocation();
  const [posts, setPosts] = useState<Post[]>([]);
  const [globalTheme, setGlobalTheme] = useState('signature');
  const [autoThemeMode, setAutoThemeMode] = useState(false);
  const [themeSchedules, setThemeSchedules] = useState<ThemeSchedule[]>([]);
  const previousGlobalTheme = useRef<string | null>(null);
  const previousThemeUpdate = useRef('');
  const [theme, setTheme] = useState(localStorage.getItem('bandido-theme') || 'signature');
  const [drawer, setDrawer] = useState(false);
  const [runtime, setRuntime] = useState<FirebaseRuntime | null>(null);
  const [connection, setConnection] = useState('جارٍ الاتصال بإعدادات الموقع…');
  const [mosaicSlots, setMosaicSlots] = useState<string[]>(['واكس', 'شامبو', 'عناية رجالية', 'غير مصنف']);
  const [mosaicImages, setMosaicImages] = useState<GalleryImage[][]>([[], [], [], []]);
  const [managedGalleries, setManagedGalleries] = useState<ManagedGallery[]>([]);
  const [managedGalleryData, setManagedGalleryData] = useState<Record<string, ManagedGalleryData>>({});

  useEffect(() => {
    let stopPosts = () => {};
    let stopSettings = () => {};
    let active = true;
    getFirebaseRuntime().then((services) => {
      if (!active) return;
      setRuntime(services);
      setConnection('متصل بـFirebase عبر Worker');
      void fetch(`${getWorkerUrl()}/gallery`, { cache: 'no-store' }).then(async (response) => {
        if (!response.ok) return;
        const payload = await response.json() as { slots?: unknown };
        if (!Array.isArray(payload.slots) || payload.slots.length !== 4) return;
        const slots = payload.slots.map((slot) => Array.isArray(slot) ? slot.filter((item): item is GalleryImage => Boolean(item && typeof item === 'object' && typeof (item as GalleryImage).url === 'string' && typeof (item as GalleryImage).alt === 'string')) : []);
        setMosaicImages(slots);
      }).catch(() => {});
      stopPosts = onSnapshot(
        query(collection(services.db, 'posts'), where('status', '==', 'published')),
        (snapshot) => setPosts(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Post)).sort((left, right) => {
          const timestamp = (value: Post['publishedAt']) => !value ? 0 : typeof value === 'string' ? Date.parse(value) : value.toDate().getTime();
          return timestamp(right.publishedAt) - timestamp(left.publishedAt);
        })),
        () => setConnection('تعذر تحميل المنشورات — راجع قواعد Firebase والفهرس.'),
      );
      stopSettings = onSnapshot(doc(services.db, 'settings', 'public'), (snapshot) => {
        const settings = snapshot.data() || {};
        const selected = settings.globalTheme;
        const control = settings.themeControl as { themeId?: unknown; mode?: unknown; officialTheme?: unknown; schedules?: unknown } | undefined;
        const mode = control?.mode === 'manual' || control?.mode === 'auto' ? control.mode : (isValidTheme(selected) ? 'manual' : 'auto');
        const schedules = control && Array.isArray(control.schedules) ? control.schedules.filter((item): item is ThemeSchedule => Boolean(item && typeof item === 'object' && seasonalById[String((item as ThemeSchedule).themeId)] && typeof (item as ThemeSchedule).start === 'string' && typeof (item as ThemeSchedule).end === 'string')) : [];
        setThemeSchedules(schedules);
        const configuredOfficial = typeof settings.officialTheme === 'string' && seasonalById[settings.officialTheme]
          ? settings.officialTheme
          : typeof control?.officialTheme === 'string' && seasonalById[control.officialTheme] ? control.officialTheme : undefined;
        const configuredTheme = isValidTheme(control?.themeId) ? control.themeId : selected;
        const resolved = resolveTheme({ globalTheme: configuredTheme, officialTheme: configuredOfficial, mode, schedules });
        setAutoThemeMode(mode === 'auto');
        const updateKey = typeof settings.themeUpdatedAt === 'string' ? settings.themeUpdatedAt : '';
        const shouldApply = shouldApplyPublishedTheme(previousGlobalTheme.current, previousThemeUpdate.current, resolved, updateKey);
        previousGlobalTheme.current = resolved;
        previousThemeUpdate.current = updateKey;
        setGlobalTheme(resolved);
        if (shouldApply) { setTheme(resolved); localStorage.setItem('bandido-theme', resolved); }
        if (Array.isArray(settings.mosaicSlots) && settings.mosaicSlots.length === 4 && settings.mosaicSlots.every((value: unknown) => typeof value === 'string')) {
          setMosaicSlots(settings.mosaicSlots as string[]);
        }
        const nextGalleries = Array.isArray(settings.galleries) ? settings.galleries.filter((item: unknown): item is ManagedGallery => Boolean(item && typeof item === 'object' && typeof (item as ManagedGallery).id === 'string' && typeof (item as ManagedGallery).title === 'string' && ((item as ManagedGallery).kind === 'mosaic' || (item as ManagedGallery).kind === 'carousel' || (item as ManagedGallery).kind === 'bloom'))) : [];
        setManagedGalleries(nextGalleries);
        void Promise.all(nextGalleries.map(async (gallery) => [gallery.id, await loadManagedGallery(getWorkerUrl() || '', gallery)] as const)).then((loaded) => setManagedGalleryData(Object.fromEntries(loaded))).catch(() => {});
      }, () => setConnection('تعذر مزامنة إعدادات الثيم.'));
    }).catch(() => setConnection('الإعداد غير مربوط: أضف عنوان Cloudflare Worker بعد نشره.'));
    return () => { active = false; stopPosts(); stopSettings(); };
  }, []);
  useEffect(() => {
    if (!autoThemeMode) return;
    const refresh = () => {
      const active = activeScheduledTheme(themeSchedules) || automaticSeasonalTheme();
      if (active !== globalTheme) {
        setGlobalTheme(active); setTheme(active); localStorage.setItem('bandido-theme', active);
      }
    };
    refresh(); const timer = window.setInterval(refresh, 60_000); return () => window.clearInterval(timer);
  }, [autoThemeMode, themeSchedules, globalTheme]);
  useEffect(() => {
    if (runtime && location.pathname !== '/EZRA' && !runtime.auth.currentUser) {
      void signInAnonymously(runtime.auth).catch(() => {});
    }
  }, [runtime, location.pathname]);
  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>('.reveal');
    if (!('IntersectionObserver' in window)) { targets.forEach((item) => item.classList.add('is-visible')); return; }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { observer.unobserve(entry.target); entry.target.classList.add('is-visible'); }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -36px 0px' });
    targets.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [location.pathname, posts.length]);
  const changeTheme = (name: string) => {
    if (!BASE_THEMES.some(([id]) => id === name) && name !== globalTheme) return;
    setTheme(name);
    localStorage.setItem('bandido-theme', name);
  };
  const mergedPosts = new Map<string, Post>(instagramPosts.map((post) => [post.id, post]));
  posts.forEach((post) => {
    const local = mergedPosts.get(post.id);
    mergedPosts.set(post.id, { ...local, ...post, firebasePost: true, media: post.media?.length ? post.media : local?.media });
  });
  const visiblePosts = [...mergedPosts.values()]
    .filter((post) => post.status !== 'trash')
    .sort((left, right) => {
      const timestamp = (value: Post['publishedAt']) => !value ? 0 : typeof value === 'string' ? Date.parse(value) : value.toDate().getTime();
      return timestamp(right.publishedAt) - timestamp(left.publishedAt);
    });

  const themeOptions: readonly (readonly [string, string])[] = [...themes, ...(seasonalById[globalTheme] ? [[globalTheme, seasonalById[globalTheme].label] as const] : [])];
  return <div className={`app ${theme} theme-${theme}`} data-theme={theme} style={themeCssVariables(theme)} dir="rtl">
    <ThemeDecor themeId={theme}/>
    <header>
      <button className="icon" onClick={() => setDrawer(!drawer)} aria-label={drawer ? 'إغلاق القائمة' : 'فتح القائمة'}>{drawer ? <X/> : <Menu/>}</button>
      <Link className="wordmark" to="/" aria-label="BANDIDO Iraq — الرئيسية"><span className="wordmark-emblem" aria-hidden="true">{seasonalById[theme]?.mark}</span>BANDIDO<span>IRAQ</span></Link>
      <a className="icon" href="https://www.instagram.com/bandido_iraq2/" aria-label="Instagram" target="_blank" rel="noreferrer"><Instagram/></a>
    </header>
    {drawer && <nav className="drawer" aria-label="القائمة الرئيسية">
      <button onClick={() => setDrawer(false)} className="close" aria-label="إغلاق">×</button>
      <Link onClick={() => setDrawer(false)} to="/">الرئيسية</Link>
      <Link onClick={() => setDrawer(false)} to="/posts">المنشورات</Link>
      <Link onClick={() => setDrawer(false)} to="/gallery">معرض الصور</Link>
      <h3>اختر مظهرك</h3>
      <div className="themes">{themeOptions.map(([id, label]) => <button key={id} className={`theme-sample ${id}`} aria-pressed={theme === id} onClick={() => changeTheme(id)}>{label}</button>)}</div>
      {globalTheme && <small>الثيم العام: {ALL_THEMES.find((item) => item.id === globalTheme)?.label || globalTheme} · {autoThemeMode ? 'تلقائي' : 'يدوي'}</small>}
    </nav>}
    <Routes>
      <Route path="/" element={<>
        <main className="home-main">
          <section className="profile reveal">
            <div className="avatar-ring"><img className="avatar" src={logo} alt="شعار BANDIDO" width={512} height={512}/>{theme === 'christmas' && <SantaHat/>}</div>
            <h1 className="brand-name">BANDIDO</h1>{seasonalById[theme] && <span className="brand-seasonal-mark" aria-hidden="true">{seasonalById[theme].mark}</span>}<p className="brand-sub">عناية رجالية • بغداد</p>
            <ul className="chips" aria-label="التخصصات"><li>عناية رجالية</li><li>واكس</li><li>تصفيف</li><li>بغداد</li></ul>
            <p className="bio">التفاصيل تصنع الفرق.<br/>أسلوبك… على طريقتك.</p><div className="tricolor-line" aria-hidden="true"/>
          </section>
          <section className="reveal" aria-label="الروابط"><h2 className="section-label">الروابط</h2><div className="links">
            <a className="link-card" href="https://www.instagram.com/bandido_iraq2/" target="_blank" rel="noreferrer"><span className="link-icon"><Instagram/></span><span className="link-text"><b>Instagram</b><small dir="ltr">@bandido_iraq2</small></span><ArrowLeft size={18}/></a>
          </div></section>
          <section className="reveal public-gallery" aria-label="معرض الصور"><h2 className="section-label">معرض الصور</h2><ImageCarousel images={postImages(visiblePosts)}/><PostMosaic posts={visiblePosts} slots={mosaicSlots} galleryImages={mosaicImages}/>{managedGalleries.filter((gallery) => gallery.position !== 'before-posts').map((gallery) => <ManagedGalleryView key={gallery.id} gallery={gallery} data={managedGalleryData[gallery.id]} posts={visiblePosts} themeId={theme}/>)}</section>
          <section className="home-post-feed" aria-label="المنشورات">{managedGalleries.filter((gallery) => gallery.position === 'before-posts').map((gallery) => <ManagedGalleryView key={gallery.id} gallery={gallery} data={managedGalleryData[gallery.id]} posts={visiblePosts} themeId={theme}/>)}
            <div className="home-feed-heading"><h2 className="section-label">المنشورات</h2><Link to="/posts">كل المنشورات <ArrowLeft size={16}/></Link></div>
            <div className="post-feed-grid">{visiblePosts.map((post) => <PostCard key={post.id} post={post} themeId={theme} enabled={!!runtime && post.status !== 'fallback'}/>)}</div>
          </section>
          <p className="sr-only" role="status">{connection}</p>
        </main><Footer/>
      </>}/>
      <Route path="/posts" element={<main className="page"><span className="eyebrow">محتوى الحساب الرسمي</span><h1>المنشورات</h1><p>{visiblePosts.length} منشورًا وصورة أمكن التحقق منها من الحساب العام. لم تتوفر قائمة كاملة بجميع منشورات الحساب.</p><div className="instagram-showcase"><ImageCarousel images={postImages(visiblePosts)}/></div><div className="post-feed-grid">{visiblePosts.map((post) => <PostCard key={post.id} post={post} themeId={theme} enabled={!!runtime && post.status !== 'fallback'}/>)}</div></main>}/>
      <Route path="/posts/:postId" element={<PostDetail posts={visiblePosts} themeId={theme} enabled={!!runtime}/>}/>
      <Route path="/gallery" element={<main className="page"><span className="eyebrow">BANDIDO · الصور</span><h1>معرض الصور</h1><section className="posts-gallery" aria-labelledby="official-post-gallery"><h2 id="official-post-gallery">صور المنشورات</h2><ImageCarousel images={postImages(visiblePosts)}/><PostMosaic posts={visiblePosts} slots={mosaicSlots} galleryImages={mosaicImages}/>{managedGalleries.filter((gallery) => gallery.position !== 'before-posts').map((gallery) => <ManagedGalleryView key={gallery.id} gallery={gallery} data={managedGalleryData[gallery.id]} posts={visiblePosts} themeId={theme}/>)}</section></main>}/>
      <Route path="/EZRA" element={<AdminGate/>}/>
      <Route path="*" element={<main className="page"><h1>الصفحة غير موجودة</h1><Link to="/">العودة للرئيسية</Link></main>}/>
    </Routes>
  </div>;
}

function PostMosaic({ posts, slots, galleryImages }: { posts: Post[]; slots: string[]; galleryImages: GalleryImage[][] }) {
  if (!posts.length) return null;
  return <div className="post-mosaic" aria-label="معرض مختار للمنشورات">
    {Array.from({ length: 4 }, (_, slot) => <PostMosaicTile key={slot} posts={posts} slot={slot} category={slots[slot]} customImages={galleryImages[slot] || []}/>) }
  </div>;
}

function BloomGallery({ gallery, data, posts, themeId }: { gallery: ManagedGallery; data: ManagedGalleryData; posts: Post[]; themeId: string }) {
  const sections = (gallery.sections || []).filter((section) => section.on).slice(0, 8);
  const [open, setOpen] = useState<string | null>(null);
  const [petalIndices, setPetalIndices] = useState<number[]>([]);
  const count = Math.max(1, sections.length);
  const selected = sections.find((section) => section.id === open);
  const selectedIndex = selected ? sections.indexOf(selected) : -1;
  const size = gallery.displaySize || 'medium';
  if (!sections.length) return null;
  const sectionPosts = selected ? posts.filter((post) => selected.category === 'الكل' || (post.category || 'غير مصنف') === selected.category) : [];
  const customImages = selectedIndex >= 0 ? (data.slots[selectedIndex] || []) : [];
  useEffect(() => {
    setPetalIndices(sections.map((_, index) => index));
    if (!sections.some((_, index) => (data.slots[index] || []).length > 1)) return;
    const timer = window.setInterval(() => setPetalIndices((current) => sections.map((_, index) => {
      const length = data.slots[index]?.length || 1;
      return ((current[index] ?? index) + 1) % length;
    })), 9000);
    return () => window.clearInterval(timer);
  }, [gallery.id, sections.length, data.slots.map((slot) => slot.length).join(',')]);
  return <section className={`bloom-gallery bloom-size-${size}`} aria-label={gallery.title}>
    <div className="bloom-heading"><span className="eyebrow">BANDIDO · BLOOM</span><h3>{gallery.title}</h3></div>
    <div className="bloom-stage" role="group" aria-label={`وردة ${gallery.title}`}>
      <div className="bloom-halo bloom-halo-one"/><div className="bloom-halo bloom-halo-two"/>
      <svg className="bloom-svg" viewBox="-220 -220 440 440" role="img" aria-label={`اختر قسماً من وردة ${gallery.title}`}>
        <defs>{sections.map((section) => <clipPath id={`bloom-clip-${gallery.id}-${section.id}`} key={section.id}><path d="M0 0 C-42-34 -87-82 -76-132 C-66-177 -25-184 0-157 C25-184 66-177 76-132 C87-82 42-34 0 0Z"/></clipPath>)}</defs>
        <g className="bloom-rotor">{sections.map((section, index) => { const angle = index * (360 / count) - 90; const active = section.id === open; const images = data.slots[index] || []; const image = images.length ? images[petalIndices[index] % images.length] : undefined; const clip = `bloom-clip-${gallery.id}-${section.id}`; return <g key={section.id} transform={`rotate(${angle})`} className={`bloom-petal${active ? ' is-selected' : ''}`} role="button" tabIndex={0} aria-label={`تصفح ${section.title}`} onClick={() => setOpen(section.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setOpen(section.id); } }}><path d="M0 0 C-42-34 -87-82 -76-132 C-66-177 -25-184 0-157 C25-184 66-177 76-132 C87-82 42-34 0 0Z" className="bloom-petal-placeholder" clipPath={`url(#${clip})`}/>{image && <image key={`${image.url}-${petalIndices[index]}`} href={image.url} x="-90" y="-185" width="180" height="190" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clip})`} className="bloom-image bloom-image-crossfade"/>}<path d="M0 0 C-42-34 -87-82 -76-132 C-66-177 -25-184 0-157 C25-184 66-177 76-132 C87-82 42-34 0 0Z" className="bloom-petal-edge"/><text x="0" y="-113" transform={`rotate(${-angle} 0 -113)`}>{section.title}</text></g>; })}<g className="bloom-center" role="button" tabIndex={0} aria-label="إغلاق قسم Bloom" onClick={() => setOpen(null)}><circle r="35"/><g className="bloom-center-mark"><circle r="8" fill="#b77e7e"/>{[0, 1, 2, 3, 4].map((petal) => <ellipse key={petal} cx="0" cy="-12" rx="5" ry="10" fill="#d9aa9f" transform={`rotate(${petal * 72})`}/>)}</g></g></g>
      </svg>
    </div>
    {selected && <div className="bloom-detail" role="dialog" aria-modal="true" aria-label={selected.title}><button className="bloom-detail-close" type="button" onClick={() => setOpen(null)} aria-label="إغلاق">×</button><div className="bloom-detail-head"><span className="eyebrow">قسم الوردة</span><h4>{selected.title}</h4></div><div className="bloom-detail-content">{customImages.map((image) => <GalleryImageCard key={image.path || image.url} image={image} themeId={themeId}/>) }{sectionPosts.map((post) => <PostCard key={post.id} post={post} themeId={themeId} enabled compact/>) }{!customImages.length && !sectionPosts.length && <p className="admin-empty">ماكو منتجات أو صور بهذا القسم حالياً.</p>}</div></div>}
  </section>;
}

function ManagedGalleryView({ gallery, data, posts, themeId = 'signature' }: { gallery: ManagedGallery; data?: ManagedGalleryData; posts: Post[]; themeId?: string }) {
  if (!data) return null;
  if (gallery.kind === 'carousel') return data.carousel.length ? <section className="managed-gallery"><h3>{gallery.title}</h3><ImageCarousel images={data.carousel}/></section> : null;
  if (gallery.kind === 'bloom') return <BloomGallery gallery={gallery} data={data} posts={posts} themeId={themeId}/>;
  if (!data.slots.some((slot) => slot.length)) return null;
  return <section className="managed-gallery"><h3>{gallery.title}</h3><PostMosaic posts={posts} slots={['', '', '', '']} galleryImages={data.slots}/></section>;
}

function PostMosaicTile({ posts, slot, category, customImages }: { posts: Post[]; slot: number; category?: string; customImages: GalleryImage[] }) {
  const [customIndex, setCustomIndex] = useState(slot % Math.max(1, customImages.length));
  useEffect(() => {
    if (customImages.length < 2) return;
    const timer = window.setInterval(() => setCustomIndex((current) => (current + 1) % customImages.length), 5000 + slot * 500);
    return () => window.clearInterval(timer);
  }, [customImages.length, slot]);
  const matches = category && category !== 'الكل' ? posts.filter((post) => (post.category || 'غير مصنف') === category) : posts;
  const source = matches.length ? matches : posts;
  const [index, setIndex] = useState(slot % source.length);
  const timerRef = useRef(0);
  useEffect(() => {
    if (source.length < 2) return;
    const rotate = () => {
      setIndex((current) => (current + 1 + slot) % source.length);
      timerRef.current = window.setTimeout(rotate, 4200 + slot * 500);
    };
    timerRef.current = window.setTimeout(rotate, 4200 + slot * 500);
    return () => window.clearTimeout(timerRef.current);
  }, [source.length, slot]);
  if (customImages.length) {
    const image = customImages[customIndex % customImages.length];
    return <a className="post-mosaic-tile" href={image.url} target="_blank" rel="noreferrer" aria-label={`${category || 'المعرض'}: صورة`}><img key={image.url} src={image.url} alt={image.alt} loading="lazy"/><span>{category || 'صورة من المعرض'}</span></a>;
  }
  const post = source[index % source.length];
  const image = post.media?.[0];
  return <Link className="post-mosaic-tile" to={`/posts/${post.id}`} onPointerDown={() => window.clearTimeout(timerRef.current)} aria-label={`${category || 'المعرض'}: ${post.title}`}>
    {image ? <img key={image.url} src={image.url} alt={image.alt} loading="lazy"/> : <img className="mosaic-logo" src={logo} alt="BANDIDO"/>}
    <span>{post.title}</span>
  </Link>;
}

function PostCard({ post, themeId, enabled, compact = false }: { post: Post; themeId: string; enabled: boolean; compact?: boolean }) {
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);
  const [views, setViews] = useState(0);
  const [busy, setBusy] = useState(false);
  const [heartParticles, setHeartParticles] = useState<Array<{ left: number; delay: number; size: number; variant: number; drift: number }>>([]);
  const heartTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => { if (heartTimer.current !== undefined) window.clearTimeout(heartTimer.current); }, []);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  useEffect(() => {
    if (!enabled || post.status === 'fallback') return;
    let stopAuth = () => {};
    let stopLike = () => {};
    let stopCounts = () => {};
    getFirebaseRuntime().then(({ auth, db }) => {
      stopCounts = onSnapshot(doc(db, 'post_interactions', post.id), (snapshot) => {
        setLikes(Number(snapshot.data()?.likes || 0));
        setViews(Number(snapshot.data()?.views || 0));
      }, () => { setLikes(0); setViews(0); });
      stopAuth = onAuthStateChanged(auth, (user) => {
        stopLike();
        if (!user) { setLiked(false); return; }
        stopLike = onSnapshot(doc(db, 'likes', post.id, 'users', user.uid), (snapshot) => setLiked(snapshot.exists()), () => setLiked(false));
        void getIdToken(user).then((token) => fetch(`${getWorkerUrl()}/interactions/views/${encodeURIComponent(post.id)}`, {
          method: 'POST', headers: { Authorization: `Bearer ${token}` },
        })).catch(() => {});
      });
    }).catch(() => setLiked(false));
    return () => { stopAuth(); stopLike(); stopCounts(); };
  }, [post.id, enabled]);
  const toggleLike = async () => {
    if (!enabled || post.status === 'fallback' || busy) return;
    const nextLiked = !liked;
    const previousLiked = liked;
    const previousLikes = likes;
    setLiked(nextLiked);
    setLikes((current) => Math.max(0, current + (nextLiked ? 1 : -1)));
    if (nextLiked) {
      const count = 8 + Math.floor(Math.random() * 5);
      setHeartParticles(Array.from({ length: count }, (_, index) => ({
        left: 8 + Math.random() * 84,
        delay: index * 42 + Math.random() * 120,
        size: 22 + Math.random() * 13,
        variant: index % 4,
        drift: -58 + Math.random() * 116,
      })));
      if (heartTimer.current !== undefined) window.clearTimeout(heartTimer.current);
      heartTimer.current = window.setTimeout(() => setHeartParticles([]), 3300);
    }
    setBusy(true);
    try {
      const { auth, db } = await getFirebaseRuntime();
      const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
      const token = await getIdToken(user);
      const response = await fetch(`${getWorkerUrl()}/interactions/likes/${encodeURIComponent(post.id)}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error('تعذّر تحديث الإعجاب');
    } catch {
      setLiked(previousLiked);
      setLikes(previousLikes);
      if (heartTimer.current !== undefined) window.clearTimeout(heartTimer.current);
      setHeartParticles([]);
    }
    finally { setBusy(false); }
  };
  return <article className={`card${compact ? ' post-detail-card' : ''}`}>
    <div className="photo post-photo">{post.media?.length ? <div className="post-media-grid">{post.media.map((image, index) => <a key={`${image.url}-${index}`} href={image.url} target="_blank" rel="noreferrer"><img src={image.url} alt={image.alt} loading={index < 4 ? 'eager' : 'lazy'}/></a>)}</div> : <><img className="photo-logo" src={logo} alt=""/><span>صورة المنشور الأصلية غير متاحة ضمن المواد المستوردة</span><b>BANDIDO</b></>}</div>
      <div className="card-body"><small>{formatDate(post.publishedAt)}</small><h3>{post.title}</h3>{post.description && <><p className={descriptionExpanded ? 'description-expanded' : 'description-clamped'}>{post.description}</p>{post.description.length > 72 && <button type="button" className="read-more" onClick={() => setDescriptionExpanded((value) => !value)}>{descriptionExpanded ? 'إخفاء' : 'عرض المزيد…'}</button>}</>}{post.caption && post.caption !== post.description && <blockquote>{post.caption}</blockquote>}
      <div className="actions"><span className="like-wrap"><button aria-label={`${liked ? 'إزالة الإعجاب' : 'إعجاب'}، ${likes}`} aria-pressed={liked} onClick={toggleLike} disabled={!enabled || post.status === 'fallback' || busy}><Heart fill={liked ? 'currentColor' : 'none'}/><span>{likes}</span></button>{heartParticles.map((particle, index) => <span key={`${index}-${particle.delay}`} className={`like-particle like-tone-${index % 2} like-flight-${index % 4} theme-${themeId}`} aria-hidden="true" style={{ left: `${particle.left}%`, animationDelay: `${particle.delay}ms`, fontSize: `${particle.size}px`, '--like-drift': `${particle.drift}px` } as CSSProperties}><ThemeHeart variant={particle.variant}/></span>)}</span><span className="post-views" aria-label={`${views} مشاهدة`}>مشاهدة {views}</span><Link to={`/posts/${post.id}`} aria-label="تفاصيل المنشور">التفاصيل <ArrowLeft size={16}/></Link></div>
    </div>
  </article>;
}

function GalleryImageCard({ image, themeId }: { image: GalleryImage; themeId: string }) {
  const interactionId = galleryInteractionId(image);
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);
  const [views, setViews] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let stopAuth = () => {};
    let stopLike = () => {};
    let stopCounts = () => {};
    getFirebaseRuntime().then(({ auth, db }) => {
      stopCounts = onSnapshot(doc(db, 'post_interactions', interactionId), (snapshot) => {
        setLikes(Number(snapshot.data()?.likes || 0));
        setViews(Number(snapshot.data()?.views || 0));
      }, () => {});
      stopAuth = onAuthStateChanged(auth, (user) => {
        stopLike();
        if (!user) { setLiked(false); return; }
        stopLike = onSnapshot(doc(db, 'likes', interactionId, 'users', user.uid), (snapshot) => setLiked(snapshot.exists()), () => setLiked(false));
        void getIdToken(user).then((token) => fetch(`${getWorkerUrl()}/interactions/views/${encodeURIComponent(interactionId)}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } })).catch(() => {});
      });
    }).catch(() => {});
    return () => { stopAuth(); stopLike(); stopCounts(); };
  }, [interactionId]);
  const toggleLike = async () => {
    if (busy) return;
    const previous = { liked, likes };
    const next = !liked;
    setLiked(next); setLikes((value) => Math.max(0, value + (next ? 1 : -1))); setBusy(true);
    try {
      const { auth } = await getFirebaseRuntime();
      const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
      const token = await getIdToken(user);
      const response = await fetch(`${getWorkerUrl()}/interactions/likes/${encodeURIComponent(interactionId)}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error('gallery_like_failed');
    } catch { setLiked(previous.liked); setLikes(previous.likes); } finally { setBusy(false); }
  };
  return <div className="bloom-media-card gallery-image-card"><a href={image.url} target="_blank" rel="noreferrer"><img src={image.url} alt={image.alt}/></a><div className="gallery-image-actions"><button type="button" onClick={() => void toggleLike()} aria-pressed={liked} aria-label={`${liked ? 'إزالة الإعجاب' : 'إعجاب'}، ${likes}`} disabled={busy}><Heart size={16} fill={liked ? 'currentColor' : 'none'}/><span>{likes}</span></button><span aria-label={`${views} مشاهدة`}>مشاهدة {views}</span></div></div>;
}

function PostDetail({ posts, themeId, enabled }: { posts: Post[]; themeId: string; enabled: boolean }) {
  const { postId } = useParams();
  const post = posts.find((item) => item.id === postId) || (postId === verifiedPost.id ? verifiedPost : null);
  if (!post) return <main className="page"><h1>المنشور غير متاح</h1><Link to="/posts">رجوع للمنشورات</Link></main>;
  return <main className="page post-detail-page"><span className="eyebrow">تفاصيل المنشور</span><PostCard post={post} themeId={themeId} enabled={enabled && post.status !== 'fallback'} compact/><Link to="/posts">رجوع للمنشورات</Link></main>;
}

function ThemeMiniPreview({ themeId }: { themeId: string }) {
  const item = seasonalById[themeId];
  const choice = ALL_THEMES.find((themeOption) => themeOption.id === themeId);
  if (!choice) return null;
  const mark = item?.mark || (themeId === 'signature' ? '✦' : themeId === 'minimal' ? '○' : '▰');
  const motifs = item?.motifs || [mark, '⌒', '◌', '✦'];
  return <div className={`theme-mini-site app theme-${themeId}`} style={themeCssVariables(themeId)} dir="rtl">
    <ThemeDecor themeId={themeId} compact/>
    <div className="theme-mini-window">
      <header className="theme-mini-header"><span className="theme-mini-wordmark"><i aria-hidden="true">{mark}</i> BANDIDO <small>IRAQ</small></span><span className="theme-mini-menu" aria-hidden="true">☰</span></header>
      <div className="theme-mini-profile"><div className="theme-mini-avatar"><img src={logo} alt=""/><span aria-hidden="true">{mark}</span></div><strong>BANDIDO</strong><small>عناية رجالية · بغداد</small></div>
      <button className="cta theme-mini-cta" type="button">اكتشف المجموعة</button>
      <div className="theme-mini-cards"><article className="theme-mini-card"><span aria-hidden="true">{motifs[1]}</span><b>التفاصيل تصنع الفرق</b><small>أسلوبك… على طريقتك</small></article><article className="theme-mini-card theme-mini-secondary"><span aria-hidden="true">{motifs[2]}</span><b>{item ? 'منشور الموسم' : choice.label}</b><small>{item ? 'هوية مناسبة متكاملة' : choice.description}</small></article></div>
    </div>
  </div>;
}

function AdminGate() {
  const [runtime, setRuntime] = useState<FirebaseRuntime | null>(null);
  const [admin, setAdmin] = useState<User | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    let stop = () => {};
    let live = true;
    getFirebaseRuntime().then((services) => {
      if (!live) return;
      setRuntime(services);
      stop = onAuthStateChanged(services.auth, async (user) => {
        if (!user) { setAdmin(null); setChecking(false); return; }
        try {
          const token = await getIdTokenResult(user, true);
          if (token.claims.admin === true && token.claims.username === 'ezra') setAdmin(user);
          else {
            setAdmin(null);
            await signOut(services.auth);
            if (!user.isAnonymous) setError('هذا الحساب لا يحمل صلاحية المدير.');
          }
        } catch { setAdmin(null); setError('تعذر التحقق من صلاحيات الحساب.'); }
        finally { setChecking(false); }
      });
    }).catch(() => { setError('Worker وإعداد Firebase غير مهيأين بعد.'); setChecking(false); });
    return () => { live = false; stop(); };
  }, []);
  const login = async (event: FormEvent) => {
    event.preventDefault();
    if (!runtime) return;
    setBusy(true); setError('');
    try {
      const response = await fetch(`${getWorkerUrl()}/admin/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: 'ezra', password }),
      });
      const result = await response.json() as { customToken?: string; error?: string; diagnostic?: string; diagnosticCode?: string; firstLogin?: boolean };
      if (!response.ok || !result.customToken) {
        const messages: Record<string, string> = {
          invalid_credentials: 'بيانات الدخول غير مطابقة. تأكد من إدخال كلمة المرور التي اخترتها أول مرة، مع لغة لوحة المفاتيح والمسافات، من دون إرسالها هنا.',
          admin_setup_conflict: 'اكتمل الإعداد الأولي؛ استخدم كلمة المرور التي حُفظت أولًا.',
          admin_backend_not_configured: 'اعتماد Firebase الإداري غير مضبوط على Worker.',
          admin_store_unavailable: 'تعذر على Worker الوصول إلى سجل EZRA في Firestore؛ هذه مشكلة خدمة وليست دليلًا على أن كلمة المرور خاطئة.',
          admin_auth_unavailable: 'تعذرت خدمة المصادقة بين Worker وFirebase (503)؛ هذا لا يثبت أن كلمة المرور خاطئة. إذا كانت هذه أول محاولة، استخدم كلمة المرور نفسها التي اخترتها أول مرة ولا تنشئ بديلة.',
          origin_not_allowed: 'عنوان الموقع غير مسموح به في إعداد Worker؛ تحقق من إعداد SITE_ORIGIN.',
        };
        const diagnostics: Record<string, string> = {
          service_account_parse: 'قراءة إعداد حساب الخدمة والتحقق من المشروع',
          private_key_import: 'تحويل المفتاح الخاص إلى مفتاح توقيع صالح',
          jwt_sign: 'توقيع رمز حساب الخدمة محليًا',
          google_oauth_request: 'إرسال طلب اعتماد إلى Google',
          google_oauth_response: 'استجابة Google لطلب اعتماد الخدمة',
          firestore_read: 'إرسال طلب قراءة سجل المدير إلى Firestore',
          password_hash: 'حساب تحقق كلمة المرور داخل Worker',
          create_admin_record: 'حفظ سجل المدير الأولي في Firestore',
          sign_custom_token: 'توقيع رمز جلسة Firebase',
        };
        const message = messages[result.error || ''] || `تعذر إكمال طلب تسجيل الدخول (HTTP ${response.status}).`;
        const diagnostic = diagnostics[result.diagnostic || ''];
        const diagnosticCode = result.diagnosticCode ? ` رمز التشخيص: ${result.diagnosticCode}.` : '';
        throw new Error(result.error === 'admin_auth_unavailable' && diagnostic ? `${message} المرحلة المتعثرة: ${diagnostic}.${diagnosticCode}` : message);
      }
      let credential;
      try { credential = await signInWithCustomToken(runtime.auth, result.customToken); }
      catch { throw new Error('استجاب Worker لكن Firebase لم يُنشئ جلسة EZRA. هذه مشكلة ربط أو مصادقة خدمة، وليست تأكيدًا على خطأ كلمة المرور.'); }
      const claims = await getIdTokenResult(credential.user, true);
      if (claims.claims.admin !== true || claims.claims.username !== 'ezra') { await signOut(runtime.auth); throw new Error('تعذر إثبات صلاحية EZRA.'); }
      setAdmin(credential.user);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'تعذر تسجيل الدخول.'); }
    finally { setBusy(false); }
  };
  if (admin && runtime) return <AdminPanel db={runtime.db} workerUrl={getWorkerUrl() || ''} user={admin} onSignOut={() => signOut(runtime.auth)}/>;
  return <main className="page admin-login"><ShieldCheck/><span className="eyebrow">مساحة الإدارة المحمية</span><h1>دخول EZRA</h1><p>اسم المستخدم ثابت: <code>ezra</code>. عند أول تسجيل دخول تُحفظ كلمة المرور التي تختارها ككلمة المرور الأساسية. استخدم كلمة مرور لا تقل عن 12 محرفًا.</p>{checking && <p>جارٍ التحقق من الجلسة…</p>}{!getWorkerUrl() && <p className="alert">Worker Cloudflare غير مضبوط.</p>}<form onSubmit={login}><label>اسم المستخدم<input value="ezra" readOnly aria-readonly="true"/></label><label>كلمة المرور الرئيسية<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} required/></label><button className="cta" disabled={busy || !runtime || checking}>{busy ? 'جارٍ التحقق…' : 'دخول EZRA'}</button></form>{error && <p role="alert" className="alert">{error}</p>}</main>;
}

function ThemeControlCenter({ db, user }: { db: Firestore; user: User }) {
  const [selectedTheme, setSelectedTheme] = useState('signature');
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [eventSchedules, setEventSchedules] = useState<Record<string, ThemeScheduleInput>>(() => Object.fromEntries(SEASONAL_THEMES.map((item) => [item.id, {
    start: item.id === 'ramadan' ? '2027-02-08' : item.id === 'eid-fitr' ? '2027-03-10' : item.id === 'eid-adha' ? '2027-05-17' : '',
    end: item.id === 'ramadan' ? '2027-03-09' : item.id === 'eid-fitr' ? '2027-03-12' : item.id === 'eid-adha' ? '2027-05-20' : '',
    priority: defaultSchedulePriority(item.id),
    calendar: ['ramadan', 'eid-fitr', 'eid-adha'].includes(item.id) ? 'hijri' : 'gregorian',
  }])));
  const [preview, setPreview] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    const stop = onSnapshot(doc(db, 'settings', 'public'), (snapshot) => {
      const data = snapshot.data() || {};
      const control = data.themeControl as { themeId?: unknown; officialTheme?: unknown; mode?: unknown; schedules?: unknown } | undefined;
      const nextMode: 'manual' | 'auto' = control?.mode === 'manual' || control?.mode === 'auto'
        ? control.mode
        : isValidTheme(data.globalTheme) ? 'manual' : 'auto';
      setMode(nextMode);
      if (Array.isArray(control?.schedules)) {
        setEventSchedules((current) => {
          const next = { ...current };
          for (const item of control.schedules as unknown[]) {
            if (!item || typeof item !== 'object') continue;
            const schedule = item as ThemeSchedule;
            if (!seasonalById[schedule.themeId] || typeof schedule.start !== 'string' || typeof schedule.end !== 'string') continue;
            const start = schedule.start.slice(0, 10); const end = schedule.end.slice(0, 10);
            next[schedule.themeId] = { start, end, priority: Number.isInteger(schedule.priority) ? Math.max(0, Math.min(100, schedule.priority)) : defaultSchedulePriority(schedule.themeId), calendar: schedule.calendar === 'hijri' ? 'hijri' : 'gregorian' };
          }
          return next;
        });
      }
      const active = activeScheduledTheme(Array.isArray(control?.schedules) ? control.schedules as ThemeSchedule[] : []) || automaticSeasonalTheme();
      const savedTheme = isValidTheme(data.globalTheme) ? data.globalTheme : isValidTheme(control?.themeId) ? control.themeId : control?.officialTheme;
      setSelectedTheme(nextMode === 'manual' ? (isValidTheme(savedTheme) ? savedTheme : 'signature') : active);
    }, () => setMessage('تعذر قراءة إعدادات الثيم من Firestore.'));
    return stop;
  }, [db]);
  const schedulesFromDates = () => {
    return seasonalThemes.flatMap((item) => {
      const value = eventSchedules[item.id];
      if (!value?.start || !value.end || value.start > value.end) return [];
      const priority = value.priority;
      return [{ id: `${item.id}-${value.start}-${value.end}`, themeId: item.id, start: `${value.start}T00:00:00+03:00`, end: `${value.end}T23:59:59+03:00`, priority, calendar: value.calendar, confirmedByAdmin: value.calendar === 'hijri' } satisfies ThemeSchedule];
    });
  };
  const save = async (nextTheme: string, nextMode: 'auto' | 'manual' = mode) => {
    if (nextMode === 'manual' && !isValidTheme(nextTheme)) { setMessage('اختَر ثيمًا معروفًا من المكتبة.'); return; }
    const invalidSchedule = seasonalThemes.find((item) => {
      const value = eventSchedules[item.id];
      return Boolean(value?.start || value?.end) && (!value?.start || !value?.end || value.start > value.end || !Number.isInteger(value.priority) || value.priority < 0 || value.priority > 100);
    });
    if (invalidSchedule) { setMessage(`تحقق من جدولة «${invalidSchedule.label}»: أدخل تاريخي البداية والنهاية بترتيب صحيح، واجعل الأولوية عددًا صحيحًا بين 0 و100، أو امسح تاريخي المناسبة.`); return; }
    try {
      const schedules = schedulesFromDates();
      const active = nextMode === 'manual' ? nextTheme : activeScheduledTheme(schedules) || automaticSeasonalTheme();
      const themeUpdatedAt = new Date().toISOString();
      await setDoc(doc(db, 'settings', 'public'), { globalTheme: active, themeUpdatedAt, officialTheme: seasonalById[active] ? active : null, themeControl: { themeId: active, officialTheme: seasonalById[active] ? active : null, mode: nextMode, schedules, updatedAt: themeUpdatedAt }, updatedAt: themeUpdatedAt, updatedBy: user.uid }, { merge: true });
      setSelectedTheme(active); setMode(nextMode); setMessage(`تم تفعيل «${ALL_THEMES.find((item) => item.id === active)?.label || active}» للجميع عبر Firestore.`);
    } catch { setMessage('تعذر حفظ إعداد الثيم.'); }
  };
  const autoNow = activeScheduledTheme(schedulesFromDates()) || automaticSeasonalTheme();
  const todayBaghdad = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baghdad', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const scheduleStatus = (id: string) => {
    const value = eventSchedules[id];
    if ((mode === 'manual' && selectedTheme === id) || (mode === 'auto' && autoNow === id)) return { label: 'Active · نشط', state: 'active' };
    if (!value?.start && !value?.end) return { label: 'Disabled · تلقائي', state: 'disabled' };
    if (!value?.start || !value?.end || value.start > value.end) return { label: 'موعد غير مكتمل', state: 'invalid' };
    if (value.end < todayBaghdad) return { label: 'Expired · منتهي', state: 'expired' };
    if (value.start > todayBaghdad) {
      const daysUntil = (Date.parse(`${value.start}T00:00:00`) - Date.parse(`${todayBaghdad}T00:00:00`)) / 86_400_000;
      return daysUntil <= 30 ? { label: 'Scheduled · مجدول', state: 'scheduled' } : { label: 'Upcoming · قادم', state: 'upcoming' };
    }
    return { label: 'Scheduled · مجدول', state: 'scheduled' };
  };
  return <section className="admin-section theme-control-center">
    <div className="theme-control-heading"><div><span className="eyebrow">Theme Control Center</span><h2>مكتبة الثيمات الـ18</h2></div><span className={`theme-mode-badge ${mode}`}>{mode === 'auto' ? 'تلقائي' : 'يدوي'}</span></div>
    <p>كل الثيمات الأساسية وثيمات المناسبات في مكتبة واحدة. الثيم المحدد هنا هو نفسه الذي يظهر للزوار؛ اختر «تفعيل للجميع» لنشره عبر Firestore.</p>
    <div className="theme-library">{ALL_THEMES.map((item) => {
      const active = selectedTheme === item.id;
      const seasonal = seasonalById[item.id];
      return <article className={`theme-library-card theme-${item.id}${active ? ' is-active-theme' : ''}`} key={item.id}><ThemeMiniPreview themeId={item.id}/><span className={`theme-kind-badge ${item.category}`}>{item.category === 'basic' ? 'أساسي' : 'مناسبة'}</span>{active && <span className="theme-current-badge">{mode === 'auto' ? 'المفعّل حاليًا' : 'مفعّل للجميع'}</span>}<h3>{item.label} <small lang="en">{item.english}</small></h3><p>{item.description}</p><div className="theme-card-actions">{seasonal && <button type="button" className="secondary" onClick={() => setPreview(item.id)}>معاينة</button>}<button type="button" className="cta" onClick={() => void save(item.id, 'manual')} disabled={active && mode === 'manual'}>{active && mode === 'manual' ? 'مفعّل للجميع' : 'تفعيل للجميع'}</button></div></article>;
    })}</div>
    <div className="schedule-editor"><h3>جدولة المناسبات الـ15 — توقيت بغداد</h3><p>اختَر بداية ونهاية وأولوية من 0 إلى 100 لكل مناسبة. تواريخ رمضان والعيدين تقديرية هجرية قابلة للتحديث اليدوي بعد إعلان الرؤية؛ المناسبات الميلادية لها تقويم تلقائي سنوي. «Disabled» يعني عدم وجود تخصيص يدوي، وقد يظل الثيم ضمن التلقائي الموسمي.</p>
      <div className="schedule-grid">{seasonalThemes.map((item) => {
        const value = eventSchedules[item.id] || { start: '', end: '', priority: defaultSchedulePriority(item.id), calendar: 'gregorian' as const };
        const status = scheduleStatus(item.id);
        const update = (patch: Partial<ThemeScheduleInput>) => setEventSchedules((current) => ({ ...current, [item.id]: { ...value, ...patch } }));
        return <fieldset key={item.id}><legend>{item.label} <span className={`schedule-status ${status.state}`}>{status.label}</span></legend>
          <label>البداية<input type="date" value={value.start} onChange={(event) => update({ start: event.target.value })}/></label>
          <label>النهاية<input type="date" value={value.end} onChange={(event) => update({ end: event.target.value })}/></label>
          <label>الأولوية (0–100)<input type="number" min="0" max="100" step="1" value={value.priority} onChange={(event) => update({ priority: Number(event.target.value) })}/></label>
          <label>مصدر التاريخ<select value={value.calendar} onChange={(event) => update({ calendar: event.target.value as ThemeScheduleInput['calendar'] })}><option value="gregorian">ميلادي</option><option value="hijri">هجري · تأكيد يدوي</option></select></label>
        </fieldset>;
      })}</div>
      <button type="button" className="cta" onClick={() => void save(selectedTheme, mode)}>حفظ ونشر الجدولة</button>
    </div>
    <div className="theme-control-actions"><button type="button" className="secondary" onClick={() => void save(autoNow, 'auto')}>تفعيل الوضع التلقائي · {seasonalById[autoNow]?.label || 'Signature'}</button><small>تُحسب المناسبات الميلادية حسب Asia/Baghdad؛ وعند تداخل المواعيد تكون الأولوية للحدث الأعلى أولوية في الجدول.</small></div>
    {preview && <div className={`theme-preview-panel theme-${preview}`} style={themeCssVariables(preview)} role="dialog" aria-modal="true" aria-label={`معاينة ${ALL_THEMES.find((item) => item.id === preview)?.label}`}><button type="button" className="lightbox-close" onClick={() => setPreview(null)} aria-label="إغلاق المعاينة"><X/></button><div className="theme-preview-copy"><span className="eyebrow">معاينة مباشرة · لا تغيّر الثيم العام</span><h2>{ALL_THEMES.find((item) => item.id === preview)?.label}</h2><p>{ALL_THEMES.find((item) => item.id === preview)?.description}</p></div><ThemeMiniPreview themeId={preview}/></div>}
    {message && <p role="status">{message}</p>}
  </section>;
}

function AdminPanel({ db, workerUrl, user, onSignOut }: { db: Firestore; workerUrl: string; user: User; onSignOut: () => Promise<void> }) {
  const [items, setItems] = useState<Post[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [mosaicSlots, setMosaicSlots] = useState<string[]>(['واكس', 'شامبو', 'عناية رجالية', 'غير مصنف']);
  const [mosaicImages, setMosaicImages] = useState<GalleryImage[][]>([[], [], [], []]);
  const [pendingMosaicImages, setPendingMosaicImages] = useState<GalleryImage[][]>([[], [], [], []]);
  const [managedGalleries, setManagedGalleries] = useState<ManagedGallery[]>([]);
  const [managedGalleryData, setManagedGalleryData] = useState<Record<string, ManagedGalleryData>>({});
  const [pendingManagedImages, setPendingManagedImages] = useState<Record<string, Record<string, GalleryImage[]>>>({});
  const [newGalleryTitle, setNewGalleryTitle] = useState('');
  const [newGalleryKind, setNewGalleryKind] = useState<ManagedGalleryKind>('carousel');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('غير مصنف');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [editing, setEditing] = useState<Post | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const createGalleryLock = useRef(false);
  const [activeAdminTab, setActiveAdminTab] = useState<AdminTabId>('themes');
  const activateAdminTab = (id: AdminTabId) => {
    setActiveAdminTab(id);
    window.requestAnimationFrame(() => document.getElementById(`admin-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  useEffect(() => {
    const stopPosts = onSnapshot(collection(db, 'posts'), (snapshot) => setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Post))), () => setMessage('قواعد Firestore منعت قراءة الإدارة.'));
    const stopSettings = onSnapshot(doc(db, 'settings', 'public'), (snapshot) => {
      const settings = snapshot.data() || {};
      if (Array.isArray(settings.mosaicSlots) && settings.mosaicSlots.length === 4 && settings.mosaicSlots.every((item: unknown) => typeof item === 'string')) setMosaicSlots(settings.mosaicSlots as string[]);
      const rawGalleries = Array.isArray(settings.galleries) ? settings.galleries.filter((item: unknown): item is ManagedGallery => Boolean(item && typeof item === 'object' && typeof (item as ManagedGallery).id === 'string' && typeof (item as ManagedGallery).title === 'string' && ((item as ManagedGallery).kind === 'mosaic' || (item as ManagedGallery).kind === 'carousel' || (item as ManagedGallery).kind === 'bloom'))) : [];
      const nextGalleries = [...new Map(rawGalleries.map((item) => [item.id, item])).values()];
      setManagedGalleries(nextGalleries);
      void Promise.all(nextGalleries.map(async (gallery) => [gallery.id, await loadManagedGallery(workerUrl, gallery)] as const)).then((loaded) => setManagedGalleryData(Object.fromEntries(loaded))).catch(() => setMessage('تعذر تحميل صور المعارض الجديدة من KV.'));
    });
    const stopActivity = onSnapshot(query(collection(db, 'admin_activity'), orderBy('createdAt', 'desc')), (snapshot) => setActivity(snapshot.docs.slice(0, 8).map((item) => ({ id: item.id, ...item.data() } as Activity))));
    void fetch(`${workerUrl}/gallery`, { cache: 'no-store' }).then(async (response) => {
      if (!response.ok) return;
      const payload = await response.json() as { slots?: unknown };
      if (!Array.isArray(payload.slots) || payload.slots.length !== 4) return;
      setMosaicImages(payload.slots.map((slot) => Array.isArray(slot) ? slot as GalleryImage[] : []));
    }).catch(() => setMessage('تعذر تحميل صور مربعات المعرض من KV.'));
    return () => { stopPosts(); stopSettings(); stopActivity(); };
  }, [db, workerUrl]);
  useEffect(() => {
    ADMIN_TABS.forEach((tab) => {
      const panel = document.getElementById(`admin-${tab.id}`);
      panel?.setAttribute('role', 'tabpanel');
      panel?.setAttribute('aria-labelledby', `admin-tab-${tab.id}`);
      panel?.setAttribute('tabindex', '0');
    });
  }, []);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setMessage('');
    try {
      if (instagramUrl.trim() && !isInstagramPostUrl(instagramUrl.trim())) throw new Error('يجب إدخال رابط منشور Instagram رسمي صحيح.');
      const record = await addDoc(collection(db, 'posts'), {
        title: title.trim(), description: description.trim(), caption: caption.trim(), category: category.trim() || 'غير مصنف',
        instagramUrl: instagramUrl.trim(), status: 'draft', media: [], slug: title.trim().toLowerCase().replace(/\s+/g, '-'),
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      });
      await logAdmin(db, user.uid, 'create-draft', record.id);
      setTitle(''); setDescription(''); setCaption(''); setInstagramUrl(''); setMessage('حُفظ المنشور كمسودة.');
    } catch { setMessage('تعذر إنشاء المسودة؛ راجع صلاحيات Firestore.'); }
    finally { setBusy(false); }
  };
  const importJson = async (file?: File) => {
    if (!file) return;
    setBusy(true); setMessage('');
    let imported = 0, duplicate = 0, invalid = 0, missingMedia = 0;
    try {
      const records: unknown = JSON.parse(await file.text());
      if (!Array.isArray(records)) throw new Error('يجب أن يكون ملف JSON مصفوفة منشورات.');
      for (const raw of records) {
        if (!raw || typeof raw !== 'object') { invalid++; continue; }
        const item = raw as Record<string, unknown>;
        const url = String(item.instagramUrl || item.url || '');
        const id = instagramPostId(item.id || item.shortcode, url);
        if (!id || !isOfficialBandidoRecord(item, url)) { invalid++; continue; }
        const media = usableMedia(item.media || item.images);
        if (!media.length) missingMedia++;
        const postRef = doc(db, 'posts', id);
        if ((await getDoc(postRef)).exists()) { duplicate++; continue; }
        const originalCaption = String(item.caption || '');
        await setDoc(postRef, {
          title: String(item.title || originalCaption.slice(0, 90) || `منشور ${id}`).slice(0, 180),
          description: String(item.description || '').slice(0, 2000), caption: originalCaption.slice(0, 5000),
          category: String(item.category || 'يحتاج مراجعة').slice(0, 120), status: 'draft', instagramUrl: url,
          media, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        });
        imported++;
      }
      await logAdmin(db, user.uid, 'instagram-import', undefined);
      setMessage(`تقرير الاستيراد — أضيف ${imported} كمسودة، مكرر ${duplicate}، غير صالح ${invalid}، بلا صور ${missingMedia}.`);
    } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'تعذر قراءة الملف.'); }
    finally { setBusy(false); }
  };
  const saveEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      if (editing.instagramUrl && !isInstagramPostUrl(editing.instagramUrl)) throw new Error('يجب إدخال رابط منشور Instagram رسمي صحيح.');
      await updateDoc(doc(db, 'posts', editing.id), {
        title: editing.title.trim(), description: editing.description || '', caption: editing.caption || '',
        category: editing.category || 'غير مصنف', instagramUrl: editing.instagramUrl || '', updatedAt: new Date().toISOString(),
      });
      await logAdmin(db, user.uid, 'edit-post', editing.id);
      setEditing(null); setMessage('تم حفظ التعديلات.');
    } catch { setMessage('تعذر حفظ التعديلات.'); }
    finally { setBusy(false); }
  };
  const changeStatus = async (post: Post, status: string) => {
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        status, updatedAt: new Date().toISOString(),
        ...(status === 'published' ? { publishedAt: new Date().toISOString(), deletedAt: deleteField() } : {}),
        ...(status === 'trash' ? { deletedAt: new Date().toISOString() } : {}),
        ...(post.status === 'trash' && status === 'draft' ? { deletedAt: deleteField() } : {}),
      });
      await logAdmin(db, user.uid, status === 'trash' ? 'move-to-trash' : status === 'published' ? 'publish-post' : 'restore-post', post.id);
      setMessage(status === 'trash' ? 'نُقل المنشور إلى سلة المحذوفات.' : status === 'published' ? 'نُشر المنشور.' : 'استُعيد كمسودة.');
    } catch { setMessage('تعذر تغيير حالة المنشور.'); }
  };
  const uploadMedia = async (post: Post, files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const created: GalleryImage[] = [];
    try {
      for (const file of Array.from(files)) {
        if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 15 * 1024 * 1024) throw new Error('الصيغ المدعومة JPEG/PNG/WebP/AVIF وبحجم أقصى 15MB لكل صورة.');
        const token = await getIdToken(user);
        const response = await fetch(`${workerUrl}/images?postId=${encodeURIComponent(post.id)}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'content-type': file.type }, body: file });
        const result = await response.json() as { key?: string; url?: string; error?: string };
        if (!response.ok || !result.key || !result.url) throw new Error(result.error || 'تعذر رفع الصورة إلى KV.');
        created.push({ url: result.url, alt: file.name, path: result.key });
      }
      await updateDoc(doc(db, 'posts', post.id), { media: arrayUnion(...created), updatedAt: new Date().toISOString() });
      await logAdmin(db, user.uid, 'upload-media', post.id);
      setMessage(`تم رفع ${created.length} صورة.`);
    } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'تعذر الرفع إلى Cloudflare KV.'); }
    finally { setBusy(false); }
  };
  const removeMedia = async (post: Post, image: GalleryImage) => {
    if (!window.confirm('إزالة هذه الصورة من المنشور؟')) return;
    try {
      if (image.path?.startsWith(`posts/${post.id}/`)) {
        const token = await getIdToken(user);
        const response = await fetch(`${workerUrl}/images?key=${encodeURIComponent(image.path)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error('تعذر حذف الصورة من KV.');
      }
      await updateDoc(doc(db, 'posts', post.id), { media: arrayRemove(image), updatedAt: new Date().toISOString() });
      await logAdmin(db, user.uid, 'remove-media', post.id);
      setMessage('أزيلت الصورة.');
    } catch { setMessage('تعذرت إزالة الصورة أو الملف.'); }
  };
  const replaceMedia = async (post: Post, index: number, file?: File) => {
    if (!file || !post.media?.[index]) return;
    setBusy(true);
    try {
      if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 15 * 1024 * 1024) throw new Error('الصيغ المدعومة JPEG/PNG/WebP/AVIF وبحجم أقصى 15MB لكل صورة.');
      const token = await getIdToken(user);
      const response = await fetch(`${workerUrl}/images?postId=${encodeURIComponent(post.id)}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'content-type': file.type }, body: file });
      const result = await response.json() as { key?: string; url?: string; error?: string };
      if (!response.ok || !result.key || !result.url) throw new Error(result.error || 'تعذر رفع الصورة البديلة.');
      const oldImage = post.media[index];
      const media = [...post.media];
      media[index] = { url: result.url, alt: file.name, path: result.key };
      await updateDoc(doc(db, 'posts', post.id), { media, updatedAt: new Date().toISOString() });
      if (oldImage.path?.startsWith(`posts/${post.id}/`)) {
        await fetch(`${workerUrl}/images?key=${encodeURIComponent(oldImage.path)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      }
      await logAdmin(db, user.uid, 'replace-media', post.id);
      setMessage('تم استبدال الصورة مع الحفاظ على مكانها.');
    } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'تعذر استبدال الصورة.'); }
    finally { setBusy(false); }
  };
  const reorderMedia = async (post: Post, index: number, direction: -1 | 1) => {
    if (!post.media?.length) return;
    const next = index + direction;
    if (next < 0 || next >= post.media.length) return;
    const media = [...post.media];
    [media[index], media[next]] = [media[next], media[index]];
    try {
      await updateDoc(doc(db, 'posts', post.id), { media, updatedAt: new Date().toISOString() });
      await logAdmin(db, user.uid, 'reorder-media', post.id);
      setMessage('تم تغيير ترتيب الصور.');
    } catch { setMessage('تعذر تغيير ترتيب الصور.'); }
  };
  const permanentlyDelete = async (post: Post) => {
    if (!window.confirm(`حذف «${post.title}» نهائيًا؟ لا يمكن التراجع.`)) return;
    setBusy(true);
    try {
      for (const image of post.media || []) if (image.path?.startsWith(`posts/${post.id}/`)) {
        const token = await getIdToken(user);
        const response = await fetch(`${workerUrl}/images?key=${encodeURIComponent(image.path)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok && response.status !== 404) throw new Error('تعذر حذف الصورة من KV.');
      }
      await deleteDoc(doc(db, 'posts', post.id));
      await logAdmin(db, user.uid, 'permanent-delete', post.id);
      setMessage('حُذف المنشور ووسائطه نهائيًا.');
    } catch { setMessage('تعذر الحذف النهائي؛ تحقق من صلاحيات التخزين أو أعد المحاولة.'); }
    finally { setBusy(false); }
  };
  const publishMosaicSlots = async (slots: string[]) => {
    const normalized = slots.map((value) => value.trim().slice(0, 80));
    setBusy(true); setMessage('');
    try {
      await setDoc(doc(db, 'settings', 'public'), { mosaicSlots: normalized, updatedAt: new Date().toISOString(), updatedBy: user.uid }, { merge: true });
      setMosaicSlots(normalized);
      const response = await fetch(`${workerUrl}/gallery`, { cache: 'no-store' });
      if (response.ok) {
        const payload = await response.json() as { slots?: unknown };
        if (Array.isArray(payload.slots) && payload.slots.length === 4) setMosaicImages(payload.slots.map((slot) => Array.isArray(slot) ? slot as GalleryImage[] : []));
      }
      await logAdmin(db, user.uid, 'mosaic-slots', undefined);
      setMessage('تم حفظ ونشر تقسيمات المعرض الرباعي للزوار.');
    } catch { setMessage('تعذر حفظ تقسيمات المعرض.'); }
    finally { setBusy(false); }
  };
  const uploadGalleryImages = async (slot: number, files: FileList | null) => {
    if (!files?.length) return;
    const selectedFiles = Array.from(files);
    setBusy(true); setMessage('');
    const selected = selectedFiles.map((file, index) => ({ path: `pending-${slot}-${Date.now()}-${index}`, url: URL.createObjectURL(file), alt: file.name }));
    setPendingMosaicImages((old) => old.map((images, index) => index === slot ? selected : images));
    const created: GalleryImage[] = [];
    try {
      const token = await getIdToken(user);
      for (const file of selectedFiles) {
        if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 15 * 1024 * 1024) throw new Error('الصيغ المدعومة JPEG/PNG/WebP/AVIF وبحجم أقصى 15MB لكل صورة.');
        const response = await fetch(`${workerUrl}/gallery?slot=${slot}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'content-type': file.type, 'x-file-name': encodeURIComponent(file.name) }, body: file });
        const result = await response.json() as { path?: string; url?: string; alt?: string; error?: string };
        if (!response.ok || !result.path || !result.url) throw new Error(result.error || 'تعذر رفع الصورة إلى KV.');
        created.push({ path: result.path, url: result.url, alt: result.alt || file.name });
      }
      selected.forEach((image) => URL.revokeObjectURL(image.url));
      setPendingMosaicImages((old) => old.map((images, index) => index === slot ? [] : images));
      setMosaicImages((old) => old.map((images, index) => index === slot ? [...images, ...created] : images));
      await logAdmin(db, user.uid, 'upload-mosaic-media', `mosaic-${slot + 1}`);
      setMessage(`تم رفع ${created.length} صورة إلى المربع ${slot + 1}.`);
    } catch (caught) {
      if (created.length) {
        selected.slice(0, created.length).forEach((image) => URL.revokeObjectURL(image.url));
        setPendingMosaicImages((old) => old.map((images, index) => index === slot ? images.slice(created.length) : images));
        setMosaicImages((old) => old.map((images, index) => index === slot ? [...images, ...created] : images));
        await logAdmin(db, user.uid, 'upload-mosaic-media-partial', `mosaic-${slot + 1}`);
      }
      setMessage(`${created.length ? `تم رفع ${created.length} صورة، ` : ''}${caught instanceof Error ? caught.message : 'تعذر رفع صور المربع إلى KV.'} المعاينات المتبقية محلية، أعد المحاولة.`);
    }
    finally { setBusy(false); }
  };
  const removeGalleryImage = async (slot: number, image: GalleryImage) => {
    if (!image.path || !window.confirm('إزالة هذه الصورة من مربع المعرض؟')) return;
    setBusy(true);
    try {
      const token = await getIdToken(user);
      const response = await fetch(`${workerUrl}/gallery?key=${encodeURIComponent(image.path)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error('تعذر حذف الصورة من KV.');
      setMosaicImages((old) => old.map((images, index) => index === slot ? images.filter((item) => item.path !== image.path) : images));
      await logAdmin(db, user.uid, 'remove-mosaic-media', `mosaic-${slot + 1}`);
      setMessage('أزيلت الصورة من KV.');
    } catch { setMessage('تعذرت إزالة صورة المربع.'); }
    finally { setBusy(false); }
  };
  const createManagedGallery = async () => {
    if (createGalleryLock.current) return;
    createGalleryLock.current = true;
    const titleValue = newGalleryTitle.trim().slice(0, 100);
    if (!titleValue) { createGalleryLock.current = false; setMessage('اكتب اسم المعرض أولاً.'); return; }
    setBusy(true); setMessage('');
    try {
      const entry: ManagedGallery = { id: `g-${Date.now()}-${crypto.randomUUID().slice(0, 12)}`, title: titleValue, kind: newGalleryKind, ...(newGalleryKind === 'mosaic' ? { slotTitles: ['القسم الأول', 'القسم الثاني', 'القسم الثالث', 'القسم الرابع'] } : {}), ...(newGalleryKind === 'bloom' ? { displaySize: 'medium', position: 'after-gallery', sections: ['واكس', 'شامبو', 'عطور', 'العناية', 'إكسسوارات'].map((category, index) => ({ id: `b${index + 1}`, title: category, category, on: true })) } : {}), createdAt: new Date().toISOString() };
      await setDoc(doc(db, 'settings', 'public'), { galleries: arrayUnion(entry), updatedAt: new Date().toISOString(), updatedBy: user.uid }, { merge: true });
      setManagedGalleries((old) => old.some((item) => item.id === entry.id) ? old : [...old, entry]);
      setManagedGalleryData((old) => ({ ...old, [entry.id]: { carousel: [], slots: Array.from({ length: entry.kind === 'bloom' ? 8 : 4 }, () => []) } }));
      setNewGalleryTitle('');
      await logAdmin(db, user.uid, 'create-gallery', entry.id);
      setMessage(`تم إنشاء «${titleValue}». ارفع الصور الآن وسيظهر بالتسلسل للزوار.`);
    } catch { setMessage('تعذر إنشاء المعرض؛ راجع قواعد Firestore.'); }
    finally { setBusy(false); createGalleryLock.current = false; }
  };
  const updateManagedGallery = async (gallery: ManagedGallery, patch: Partial<ManagedGallery>) => {
    const next = { ...gallery, ...patch };
    setBusy(true); setMessage('');
    try {
      const galleries = managedGalleries.map((item) => item.id === gallery.id ? next : item);
      await setDoc(doc(db, 'settings', 'public'), { galleries, updatedAt: new Date().toISOString(), updatedBy: user.uid }, { merge: true });
      setManagedGalleries(galleries);
      await logAdmin(db, user.uid, 'edit-gallery', gallery.id);
      setMessage(`تم حفظ إعدادات «${next.title}».`);
    } catch { setMessage('تعذر حفظ اسم المعرض أو أقسامه.'); }
    finally { setBusy(false); }
  };
  const deleteManagedGallery = async (gallery: ManagedGallery) => {
    if (!window.confirm(`حذف معرض «${gallery.title}» بالكامل؟ سيتم حذف إعداداته وكل صوره من KV ولا يمكن التراجع.`)) return;
    setBusy(true); setMessage('');
    try {
      const token = await getIdToken(user);
      const galleryData = managedGalleryData[gallery.id] || { carousel: [], slots: [] };
      const images = gallery.kind === 'carousel' ? galleryData.carousel.map((image) => ({ image, slot: null })) : galleryData.slots.flatMap((slotImages, slot) => slotImages.map((image) => ({ image, slot })));
      for (const { image, slot } of images) {
        if (!image.path || image.path.startsWith('https://')) continue;
        const response = await fetch(`${workerUrl}/galleries?id=${encodeURIComponent(gallery.id)}&kind=${gallery.kind}${slot === null ? '' : `&slot=${slot}`}&key=${encodeURIComponent(image.path)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
        const result = await response.json().catch(() => ({})) as { error?: string };
        if (!response.ok) throw new Error(result.error || 'تعذر حذف صورة من KV.');
      }
      const galleries = managedGalleries.filter((item) => item.id !== gallery.id);
      await setDoc(doc(db, 'settings', 'public'), { galleries, updatedAt: new Date().toISOString(), updatedBy: user.uid }, { merge: true });
      setManagedGalleries(galleries);
      setManagedGalleryData((old) => { const next = { ...old }; delete next[gallery.id]; return next; });
      await logAdmin(db, user.uid, 'delete-gallery', gallery.id);
      setMessage(`تم حذف «${gallery.title}» بالكامل وحذف ${images.length} صورة من KV.`);
    } catch (caught) { setMessage(caught instanceof Error ? `تعذر حذف المعرض: ${caught.message}` : 'تعذر حذف المعرض بالكامل.'); }
    finally { setBusy(false); }
  };
  const uploadManagedGalleryImages = async (gallery: ManagedGallery, slot: number | null, files: FileList | null) => {
    if (!files?.length) return;
    const selectedFiles = Array.from(files);
    const invalidFile = selectedFiles.find((file) => !/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 15 * 1024 * 1024);
    if (invalidFile) { setMessage('الصيغ المدعومة JPEG/PNG/WebP/AVIF وبحجم أقصى 15MB لكل صورة.'); return; }
    setBusy(true); setMessage('');
    const pendingKey = slot === null ? 'carousel' : `slot-${slot}`;
    const previews = selectedFiles.map((file, index) => ({ path: `pending-${gallery.id}-${pendingKey}-${Date.now()}-${index}`, url: URL.createObjectURL(file), alt: file.name }));
    setPendingManagedImages((old) => ({ ...old, [gallery.id]: { ...(old[gallery.id] || {}), [pendingKey]: previews } }));
    const created: GalleryImage[] = [];
    const externalCreated: Array<GalleryImage & { slot?: number; storage: 'catbox' }> = [];
    const appendCreated = () => setManagedGalleryData((old) => {
      const current = old[gallery.id] || { carousel: [], slots: Array.from({ length: gallery.kind === 'bloom' ? 8 : 4 }, () => []) };
      return { ...old, [gallery.id]: gallery.kind === 'carousel' ? { ...current, carousel: [...current.carousel, ...created] } : { ...current, slots: current.slots.map((images, index) => index === (slot ?? 0) ? [...images, ...created] : images) } };
    });
    try {
      const token = await getIdToken(user);
      for (const file of selectedFiles) {
        const query = `id=${encodeURIComponent(gallery.id)}&kind=${gallery.kind}${(gallery.kind === 'mosaic' || gallery.kind === 'bloom') ? `&slot=${slot ?? 0}` : ''}`;
        let response: Response | undefined;
        let lastError: unknown;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            response = await fetch(`${workerUrl}/galleries?${query}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'content-type': file.type, 'x-file-name': encodeURIComponent(file.name) }, body: file });
            break;
          } catch (caught) {
            lastError = caught;
            if (attempt < 2) await new Promise((resolve) => window.setTimeout(resolve, 700 * (attempt + 1)));
          }
        }
        if (!response) throw new Error(lastError instanceof TypeError ? 'تعذر الاتصال بخدمة رفع الصور. تحقق من الاتصال ثم أعد المحاولة.' : 'تعذر الاتصال بخدمة رفع الصور.');
        const result = await response.json().catch(() => ({})) as { path?: string; url?: string; alt?: string; storage?: 'kv' | 'catbox'; error?: string };
        if (!response.ok || !result.path || !result.url) throw new Error(result.error || `تعذر رفع الصورة إلى KV (HTTP ${response.status}).`);
        created.push({ path: result.path, url: result.url, alt: result.alt || file.name });
        if (result.storage === 'catbox') externalCreated.push({ path: result.path, url: result.url, alt: result.alt || file.name, ...(slot === null ? {} : { slot }), storage: 'catbox' });
      }
      if (created.length !== selectedFiles.length) throw new Error('اكتمل الطلب دون استلام نتيجة لكل الصور.');
      if (externalCreated.length) {
        const galleries = managedGalleries.map((item) => item.id === gallery.id ? { ...item, externalMedia: [...(item.externalMedia || []), ...externalCreated] } : item);
        await setDoc(doc(db, 'settings', 'public'), { galleries, updatedAt: new Date().toISOString(), updatedBy: user.uid }, { merge: true });
        setManagedGalleries(galleries);
      }
      appendCreated();
      previews.forEach((image) => URL.revokeObjectURL(image.url));
      setPendingManagedImages((old) => ({ ...old, [gallery.id]: { ...(old[gallery.id] || {}), [pendingKey]: [] } }));
      let auditSaved = true;
      try { await logAdmin(db, user.uid, 'upload-gallery-media', gallery.id); } catch { auditSaved = false; }
      setMessage(`تم رفع ${created.length} صورة إلى «${gallery.title}» (${externalCreated.length ? `${externalCreated.length} عبر Catbox احتياط` : 'KV'}).${auditSaved ? '' : ' لكن تعذر تسجيل العملية في سجل الإدارة.'}`);
    } catch (caught) {
      if (created.length) {
        appendCreated();
        try { await logAdmin(db, user.uid, 'upload-gallery-media-partial', gallery.id); } catch { /* keep the KV result visible even if audit logging fails */ }
      }
      previews.forEach((image) => URL.revokeObjectURL(image.url));
      setPendingManagedImages((old) => ({ ...old, [gallery.id]: { ...(old[gallery.id] || {}), [pendingKey]: [] } }));
      const detail = caught instanceof Error ? caught.message : 'تعذر رفع صور المعرض.';
      setMessage(`${created.length ? `تم رفع ${created.length} من ${selectedFiles.length} صور. ` : `لم تُرفع أي صورة (0 من ${selectedFiles.length}). `}${detail} أعد اختيار الصور التي لم تُرفع.`);
    }
    finally { setBusy(false); }
  };
  const removeManagedGalleryImage = async (gallery: ManagedGallery, image: GalleryImage, slot: number | null) => {
    if (!image.path || !window.confirm('إزالة هذه الصورة من المعرض؟')) return;
    setBusy(true);
    try {
      if (!image.path.startsWith('https://')) {
        const token = await getIdToken(user);
        const response = await fetch(`${workerUrl}/galleries?id=${encodeURIComponent(gallery.id)}&kind=${gallery.kind}${(gallery.kind === 'mosaic' || gallery.kind === 'bloom') ? `&slot=${slot ?? 0}` : ''}&key=${encodeURIComponent(image.path)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error('تعذر حذف الصورة من KV.');
      }
      if (image.path.startsWith('https://')) {
        const galleries = managedGalleries.map((item) => item.id === gallery.id ? { ...item, externalMedia: (item.externalMedia || []).filter((media) => media.url !== image.url) } : item);
        await setDoc(doc(db, 'settings', 'public'), { galleries, updatedAt: new Date().toISOString(), updatedBy: user.uid }, { merge: true });
        setManagedGalleries(galleries);
      }
      setManagedGalleryData((old) => {
        const current = old[gallery.id] || { carousel: [], slots: Array.from({ length: gallery.kind === 'bloom' ? 8 : 4 }, () => []) };
        return { ...old, [gallery.id]: gallery.kind === 'carousel' ? { ...current, carousel: current.carousel.filter((item) => item.path !== image.path) } : { ...current, slots: current.slots.map((images, index) => index === (slot ?? 0) ? images.filter((item) => item.path !== image.path) : images) } };
      });
      await logAdmin(db, user.uid, 'remove-gallery-media', gallery.id);
      setMessage('أزيلت الصورة من المعرض ومن KV.');
    } catch { setMessage('تعذرت إزالة صورة المعرض.'); }
    finally { setBusy(false); }
  };
  const publishedCount = items.filter((item) => item.status === 'published').length;
  const draftCount = items.filter((item) => item.status === 'draft').length;
  const trash = items.filter((item) => item.status === 'trash');
  const publishedItems = items.filter((item) => item.status === 'published');
  const draftItems = items.filter((item) => item.status === 'draft');
  return <main className="page admin-panel" data-active-admin-tab={activeAdminTab}>
    <div className="admin-head"><div><span className="eyebrow">إدارة المحتوى</span><h1>لوحة BANDIDO</h1><small>{user.email}</small></div><button onClick={() => void onSignOut()} className="secondary"><LogOut/> خروج</button></div>
    <section className="admin-overview"><div><b>{items.length}</b><span>كل المنشورات</span></div><div><b>{publishedCount}</b><span>منشور</span></div><div><b>{draftCount}</b><span>مسودة</span></div><div><b>{trash.length}</b><span>في السلة</span></div></section>
    <nav className="admin-section-nav" role="tablist" aria-label="أقسام لوحة الإدارة">{ADMIN_TABS.map((tab, index) => <button key={tab.id} type="button" id={`admin-tab-${tab.id}`} role="tab" aria-controls={`admin-${tab.id}`} aria-selected={activeAdminTab === tab.id} tabIndex={activeAdminTab === tab.id ? 0 : -1} onClick={() => activateAdminTab(tab.id)} onKeyDown={(event: ReactKeyboardEvent<HTMLButtonElement>) => { let next = index; if (event.key === 'ArrowLeft') next = (index + 1) % ADMIN_TABS.length; else if (event.key === 'ArrowRight') next = (index - 1 + ADMIN_TABS.length) % ADMIN_TABS.length; else if (event.key === 'Home') next = 0; else if (event.key === 'End') next = ADMIN_TABS.length - 1; else return; event.preventDefault(); const nextId = ADMIN_TABS[next].id; activateAdminTab(nextId); window.requestAnimationFrame(() => document.getElementById(`admin-tab-${nextId}`)?.focus()); }}>{tab.label}</button>)}</nav>
    <section id="admin-themes" className="admin-area"><div className="admin-area-heading"><span>01</span><div><h2>الثيمات والهوية</h2><p>اختر الثيم العام من مكتبة واحدة؛ الثيم الأساسي وثيم المناسبة يُفعّلان بالطريقة نفسها.</p></div></div><ThemeControlCenter db={db} user={user}/></section>
    <section id="admin-publishing" className="admin-area"><div className="admin-area-heading"><span>02</span><div><h2>النشر</h2><p>إدارة المنشورات الظاهرة للزوار.</p></div></div><section className="admin-section"><h3>المنشورات المنشورة ({publishedItems.length})</h3>{publishedItems.length ? publishedItems.map((post) => <article className="admin-row-wrap" key={post.id}><div className="admin-row"><span>{post.title} <small>منشور · {post.category || 'غير مصنف'}</small></span><button onClick={() => setEditing({ ...post })} aria-label="تعديل المنشور"><Pencil/></button><label className="file-button compact"><Upload/><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={busy} onChange={(event) => { void uploadMedia(post, event.target.files); event.currentTarget.value = ''; }}/></label><button onClick={() => void changeStatus(post, 'draft')}>إلغاء النشر</button><button onClick={() => void changeStatus(post, 'trash')} aria-label="نقل للسلة"><Trash2/></button></div>{post.media?.map((image, index) => <div className="media-row" key={`${image.url}-${index}`}><img src={image.url} alt={image.alt} loading="lazy"/><span>{image.alt}</span><button onClick={() => void reorderMedia(post, index, -1)} disabled={index === 0 || busy} aria-label="تحريك الصورة للأعلى"><ChevronUp/></button><button onClick={() => void reorderMedia(post, index, 1)} disabled={index === post.media!.length - 1 || busy} aria-label="تحريك الصورة للأسفل"><ChevronDown/></button><label className="file-button compact">استبدال<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={(event) => { void replaceMedia(post, index, event.target.files?.[0]); event.currentTarget.value = ''; }}/></label><button onClick={() => void removeMedia(post, image)} aria-label="إزالة الصورة">إزالة</button></div>)}{editing?.id === post.id && <form className="edit-form" onSubmit={saveEdit}><label>العنوان<input value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} required maxLength={180}/></label><label>الوصف<textarea value={editing.description || ''} onChange={(event) => setEditing({ ...editing, description: event.target.value })}/></label><label>التصنيف<input value={editing.category || ''} onChange={(event) => setEditing({ ...editing, category: event.target.value })}/></label><label>النص الأصلي<textarea value={editing.caption || ''} onChange={(event) => setEditing({ ...editing, caption: event.target.value })}/></label><label>رابط Instagram<input value={editing.instagramUrl || ''} onChange={(event) => setEditing({ ...editing, instagramUrl: event.target.value })}/></label><button className="secondary" disabled={busy}><Check/> حفظ</button><button type="button" className="secondary" onClick={() => setEditing(null)}>إلغاء</button></form>}</article>) : <p className="admin-empty">ماكو منشورات منشورة حاليًا.</p>}</section></section>
    <section id="admin-galleries" className="admin-area"><div className="admin-area-heading"><span>03</span><div><h2>المعارض والصور</h2><p>إدارة صور المربعات والمعارض المتسلسلة في Cloudflare KV.</p></div></div><section className="admin-section"><h3>تقسيمات المعرض الرباعي</h3><p>كل مربع له تصنيف مستقل وصور خاصة به. الصور غير محدودة العدد وتُحفظ في Cloudflare KV، ولا تستبدل منشوراتك الحالية.</p><div className="mosaic-settings">{mosaicSlots.map((slot, index) => <div className="mosaic-admin-slot" key={index}><label>المربع {index + 1} · التصنيف<input value={slot} onChange={(event) => setMosaicSlots((old) => old.map((value, item) => item === index ? event.target.value : value))} placeholder="مثال: شامبو"/></label><label className="file-button"><Upload/> رفع صور للمربع {index + 1}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={busy} onChange={(event) => { void uploadGalleryImages(index, event.target.files); event.currentTarget.value = ''; }}/></label><div className="mosaic-admin-images">{mosaicImages[index]?.map((image) => <div key={image.path || image.url}><img src={image.url} alt={image.alt}/><button type="button" onClick={() => void removeGalleryImage(index, image)} disabled={busy}>إزالة</button></div>)}{pendingMosaicImages[index]?.length > 0 && <div className="mosaic-pending"><small>معاينة مختارة (محلية)</small>{pendingMosaicImages[index].map((image) => <div key={image.path}><img src={image.url} alt={image.alt}/><small>{image.alt}</small></div>)}</div>}</div></div>)}</div><button className="cta" disabled={busy} onClick={() => void publishMosaicSlots(mosaicSlots)}>حفظ ونشر التصنيفات الأربعة</button></section>
      <section className="admin-section managed-gallery-admin"><h3>المعارض الجديدة المتسلسلة</h3><p>أنشئ معرضاً متحركاً أو معرضاً رباعياً أو وردة Bloom جديدة. كل معرض له مساحة مستقلة في Cloudflare KV ولا يستبدل المعارض القديمة.</p><div className="gallery-create-row"><input value={newGalleryTitle} onChange={(event) => setNewGalleryTitle(event.target.value)} placeholder="اسم المعرض الجديد" maxLength={100}/><select value={newGalleryKind} onChange={(event) => setNewGalleryKind(event.target.value as ManagedGalleryKind)}><option value="carousel">معرض متحرك</option><option value="mosaic">معرض رباعي</option><option value="bloom">Bloom Gallery · معرض الوردة</option></select><button className="cta" type="button" disabled={busy} onClick={() => void createManagedGallery()}>إنشاء معرض</button></div>{managedGalleries.map((gallery) => { const data = managedGalleryData[gallery.id] || { carousel: [], slots: [[], [], [], []] }; return <article className="managed-gallery-admin-card" key={gallery.id}><div className="managed-gallery-admin-title"><h3>{gallery.title} <small>{gallery.kind === 'carousel' ? 'متحرك' : gallery.kind === 'bloom' ? 'Bloom Gallery · وردة' : 'رباعي'}</small></h3><button type="button" className="danger-icon-button" title="حذف المعرض بالكامل" aria-label="حذف المعرض بالكامل" disabled={busy} onClick={() => void deleteManagedGallery(gallery)}><Trash2 aria-hidden="true" /></button></div>{gallery.kind === 'carousel' ? <><label className="file-button"><Upload/> رفع صور للمعرض المتحرك<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={busy} onChange={(event) => { void uploadManagedGalleryImages(gallery, null, event.target.files); event.currentTarget.value = ''; }}/></label><div className="mosaic-admin-images">{data.carousel.map((image) => <div key={image.path || image.url}><img src={image.url} alt={image.alt}/><button type="button" onClick={() => void removeManagedGalleryImage(gallery, image, null)} disabled={busy}>إزالة</button></div>)}{(pendingManagedImages[gallery.id]?.carousel || []).length > 0 && <div className="mosaic-pending"><small>صور مختارة — جارِ الرفع</small>{(pendingManagedImages[gallery.id]?.carousel || []).map((image) => <div key={image.path}><img src={image.url} alt={image.alt}/><small>{image.alt}</small></div>)}</div>}</div></> : gallery.kind === 'bloom' ? <div className="mosaic-settings bloom-admin-settings"><label>حجم الوردة<select value={gallery.displaySize || 'medium'} onChange={(event) => void updateManagedGallery(gallery, { displaySize: event.target.value as BloomDisplaySize })}><option value="compact">صغير</option><option value="medium">متوسط</option><option value="large">كبير</option></select></label><label>مكان الظهور<select value={gallery.position || 'after-gallery'} onChange={(event) => void updateManagedGallery(gallery, { position: event.target.value as BloomPosition })}><option value="after-gallery">بعد المعارض</option><option value="before-posts">قبل المنشورات</option></select></label>{(gallery.sections || []).map((section, slot) => <div className="mosaic-admin-slot" key={section.id}><label>بتلة {slot + 1} · اسم القسم<input value={section.title} onChange={(event) => setManagedGalleries((old) => old.map((item) => item.id === gallery.id ? { ...item, sections: (item.sections || []).map((value, index) => index === slot ? { ...value, title: event.target.value, category: event.target.value } : value) } : item))} onBlur={() => void updateManagedGallery(gallery, { sections: gallery.sections })} maxLength={80}/></label><label className="file-button"><Upload/> رفع صور للقسم<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={busy} onChange={(event) => { void uploadManagedGalleryImages(gallery, slot, event.target.files); event.currentTarget.value = ''; }}/></label><div className="mosaic-admin-images">{(data.slots[slot] || []).map((image) => <div key={image.path || image.url}><img src={image.url} alt={image.alt}/><button type="button" onClick={() => void removeManagedGalleryImage(gallery, image, slot)} disabled={busy}>إزالة</button></div>)}{(pendingManagedImages[gallery.id]?.[`slot-${slot}`] || []).length > 0 && <div className="mosaic-pending"><small>صور مختارة — جارِ الرفع</small>{(pendingManagedImages[gallery.id]?.[`slot-${slot}`] || []).map((image) => <div key={image.path}><img src={image.url} alt={image.alt}/><small>{image.alt}</small></div>)}</div>}</div></div>)}</div> : <div className="mosaic-settings">{data.slots.map((images, slot) => <div className="mosaic-admin-slot" key={slot}><label>اسم القسم {slot + 1}<input value={(gallery.slotTitles || ['القسم الأول', 'القسم الثاني', 'القسم الثالث', 'القسم الرابع'])[slot] || ''} onChange={(event) => setManagedGalleries((old) => old.map((item) => item.id === gallery.id ? { ...item, slotTitles: (item.slotTitles || ['القسم الأول', 'القسم الثاني', 'القسم الثالث', 'القسم الرابع']).map((value, index) => index === slot ? event.target.value : value) } : item))} onBlur={(event) => { const titles = [...(gallery.slotTitles || ['القسم الأول', 'القسم الثاني', 'القسم الثالث', 'القسم الرابع'])]; titles[slot] = event.currentTarget.value; void updateManagedGallery(gallery, { slotTitles: titles }); }} maxLength={80}/><span className="file-button"><Upload/> رفع صور<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={busy} onChange={(event) => { void uploadManagedGalleryImages(gallery, slot, event.target.files); event.currentTarget.value = ''; }}/></span></label><div className="mosaic-admin-images">{images.map((image) => <div key={image.path || image.url}><img src={image.url} alt={image.alt}/><button type="button" onClick={() => void removeManagedGalleryImage(gallery, image, slot)} disabled={busy}>إزالة</button></div>)}</div></div>)}</div>}</article>; })}</section></section>
    <section id="admin-drafts" className="admin-area"><div className="admin-area-heading"><span>04</span><div><h2>المسودات</h2><p>إنشاء المسودات ومراجعتها واستيراد محتوى مصرح به.</p></div></div><section className="admin-section"><h3>إنشاء مسودة جديدة</h3><form onSubmit={create}><label>العنوان<input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={180}/></label><label>الوصف<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000}/></label><label>التصنيف<input value={category} onChange={(event) => setCategory(event.target.value)} maxLength={120}/></label><label>النص الأصلي<input value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={5000}/></label><label>رابط Instagram<input type="url" value={instagramUrl} onChange={(event) => setInstagramUrl(event.target.value)} placeholder="https://www.instagram.com/..."/></label><button className="cta" disabled={busy}>حفظ كمسودة</button></form></section><section className="admin-section"><h3>استيراد Instagram مصرح به</h3><p>ارفع ملف JSON من تصدير تملكه أو بيانات مصرح بها. يمنع التكرار ويستورد العناصر كمسودات للمراجعة.</p><label className="file-button"><Upload/> اختر ملف JSON<input type="file" accept="application/json,.json" disabled={busy} onChange={(event) => { void importJson(event.target.files?.[0]); event.currentTarget.value = ''; }}/></label></section><section className="admin-section"><h3>قائمة المسودات ({draftItems.length})</h3>{draftItems.length ? draftItems.map((post) => <article className="admin-row-wrap" key={post.id}><div className="admin-row"><span>{post.title} <small>مسودة · {post.category || 'غير مصنف'}</small></span><button onClick={() => setEditing({ ...post })} aria-label="تعديل المنشور"><Pencil/></button><label className="file-button compact"><Upload/><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={busy} onChange={(event) => { void uploadMedia(post, event.target.files); event.currentTarget.value = ''; }}/></label><button onClick={() => void changeStatus(post, 'published')}>نشر</button><button onClick={() => void changeStatus(post, 'trash')} aria-label="نقل للسلة"><Trash2/></button></div>{post.media?.map((image, index) => <div className="media-row" key={`${image.url}-${index}`}><img src={image.url} alt={image.alt} loading="lazy"/><span>{image.alt}</span><button onClick={() => void reorderMedia(post, index, -1)} disabled={index === 0 || busy} aria-label="تحريك الصورة للأعلى"><ChevronUp/></button><button onClick={() => void reorderMedia(post, index, 1)} disabled={index === post.media!.length - 1 || busy} aria-label="تحريك الصورة للأسفل"><ChevronDown/></button><label className="file-button compact">استبدال<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={(event) => { void replaceMedia(post, index, event.target.files?.[0]); event.currentTarget.value = ''; }}/></label><button onClick={() => void removeMedia(post, image)} aria-label="إزالة الصورة">إزالة</button></div>)}{editing?.id === post.id && <form className="edit-form" onSubmit={saveEdit}><label>العنوان<input value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} required maxLength={180}/></label><label>الوصف<textarea value={editing.description || ''} onChange={(event) => setEditing({ ...editing, description: event.target.value })}/></label><label>التصنيف<input value={editing.category || ''} onChange={(event) => setEditing({ ...editing, category: event.target.value })}/></label><label>النص الأصلي<textarea value={editing.caption || ''} onChange={(event) => setEditing({ ...editing, caption: event.target.value })}/></label><label>رابط Instagram<input value={editing.instagramUrl || ''} onChange={(event) => setEditing({ ...editing, instagramUrl: event.target.value })}/></label><button className="secondary" disabled={busy}><Check/> حفظ</button><button type="button" className="secondary" onClick={() => setEditing(null)}>إلغاء</button></form>}</article>) : <p className="admin-empty">ماكو مسودات حاليًا. استخدم نموذج «إنشاء مسودة جديدة» أعلاه.</p>}</section><section className="admin-section"><h3>سلة المحذوفات ({trash.length})</h3>{trash.length ? trash.map((post) => <div className="admin-row" key={post.id}><span>{post.title}</span><button onClick={() => void changeStatus(post, 'draft')} aria-label="استعادة"><RotateCcw/></button><button disabled={busy} onClick={() => void permanentlyDelete(post)}>حذف نهائي</button></div>) : <p className="admin-empty">السلة فارغة.</p>}</section></section>
    <section id="admin-activity" className="admin-area"><div className="admin-area-heading"><span>05</span><div><h2>سجل النشاط</h2><p>آخر العمليات التي أجراها المدير.</p></div></div><section className="admin-section">{activity.length ? activity.map((item) => <p className="activity-entry" key={item.id}>{item.action} {item.postId ? `· ${item.postId}` : ''} · {item.createdAt || ''}</p>) : <p>لا توجد أحداث مسجلة بعد.</p>}</section></section>
    <p role="status" aria-live="polite">{message}</p>
  </main>;
}

function Footer() {
  return <footer><div className="tricolor-line" aria-hidden="true"/><span className="wordmark">BANDIDO</span><p>بغداد · تواصل عبر الحساب الرسمي</p><a href="https://www.instagram.com/bandido_iraq2/" target="_blank" rel="noreferrer">Instagram ↗</a><small>BANDIDO © {new Date().getFullYear()} · جميع الحقوق محفوظة</small></footer>;
}
export default App;
