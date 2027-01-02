import { useEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { collection, doc, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { ArrowLeft, Check, Instagram, Menu, X } from 'lucide-react';
import { getFirebaseRuntime, getWorkerUrl, type FirebaseRuntime } from './lib/firebase';
import { ImageCarousel, type GalleryImage } from './components/ImageCarousel';
import { instagramPosts } from './data/instagram-posts';
import {
  ALL_THEMES,
  BASE_THEMES,
  activeScheduledTheme,
  automaticSeasonalTheme,
  getThemePalette,
  isValidTheme,
  resolveTheme,
  seasonalById,
  shouldApplyPublishedTheme,
  themeCssVariables,
  type ThemeSchedule,
} from './lib/theme-system';
import { loadManagedGallery, logo, postImages } from './lib/utils';
import { SantaHat, ThemeDecor } from './components/ThemeArtwork';
import { Footer, ManagedGalleryView, PostCard, PostDetail, PostMosaic } from './components/PostViews';
import { AdminGate } from './components/admin/AdminGate';
import type { ManagedGallery, ManagedGalleryData, Post } from './types/models';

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
    getFirebaseRuntime()
      .then((services) => {
        if (!active) return;
        setRuntime(services);
        setConnection('متصل بـFirebase عبر Worker');
        void fetch(`${getWorkerUrl()}/gallery`, { cache: 'no-store' })
          .then(async (response) => {
            if (!response.ok) return;
            const payload = (await response.json()) as { slots?: unknown };
            if (!Array.isArray(payload.slots) || payload.slots.length !== 4) return;
            const slots = payload.slots.map((slot) =>
              Array.isArray(slot)
                ? slot.filter((item): item is GalleryImage =>
                    Boolean(
                      item &&
                        typeof item === 'object' &&
                        typeof (item as GalleryImage).url === 'string' &&
                        typeof (item as GalleryImage).alt === 'string',
                    ),
                  )
                : [],
            );
            setMosaicImages(slots);
          })
          .catch(() => {});
        stopPosts = onSnapshot(
          query(collection(services.db, 'posts'), where('status', '==', 'published')),
          (snapshot) => setPosts(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Post)).sort((left, right) => {
            const timestamp = (value: Post['publishedAt']) => !value ? 0 : typeof value === 'string' ? Date.parse(value) : value.toDate().getTime();
            return timestamp(right.publishedAt) - timestamp(left.publishedAt);
          })),
          () => setConnection('تعذر تحميل المنشورات — راجع قواعد Firebase والفهرس.'),
        );
        stopSettings = onSnapshot(
          doc(services.db, 'settings', 'public'),
          (snapshot) => {
            const settings = snapshot.data() || {};
            const selected = settings.globalTheme;
            const control = settings.themeControl as
              | { themeId?: unknown; mode?: unknown; officialTheme?: unknown; schedules?: unknown }
              | undefined;
            const mode =
              control?.mode === 'manual' || control?.mode === 'auto'
                ? control.mode
                : isValidTheme(selected)
                  ? 'manual'
                  : 'auto';
            const schedules =
              control && Array.isArray(control.schedules)
                ? control.schedules.filter((item): item is ThemeSchedule =>
                    Boolean(
                      item &&
                        typeof item === 'object' &&
                        seasonalById[String((item as ThemeSchedule).themeId)] &&
                        typeof (item as ThemeSchedule).start === 'string' &&
                        typeof (item as ThemeSchedule).end === 'string',
                    ),
                  )
                : [];
            setThemeSchedules(schedules);
            const configuredOfficial =
              typeof settings.officialTheme === 'string' && seasonalById[settings.officialTheme]
                ? settings.officialTheme
                : typeof control?.officialTheme === 'string' && seasonalById[control.officialTheme]
                  ? control.officialTheme
                  : undefined;
            const configuredTheme = isValidTheme(control?.themeId) ? control.themeId : selected;
            const resolved = resolveTheme({
              globalTheme: configuredTheme,
              officialTheme: configuredOfficial,
              mode,
              schedules,
            });
            setAutoThemeMode(mode === 'auto');
            const updateKey = typeof settings.themeUpdatedAt === 'string' ? settings.themeUpdatedAt : '';
            const shouldApply = shouldApplyPublishedTheme(
              previousGlobalTheme.current,
              previousThemeUpdate.current,
              resolved,
              updateKey,
            );
            previousGlobalTheme.current = resolved;
            previousThemeUpdate.current = updateKey;
            setGlobalTheme(resolved);
            if (shouldApply) {
              setTheme(resolved);
              localStorage.setItem('bandido-theme', resolved);
            }
            if (
              Array.isArray(settings.mosaicSlots) &&
              settings.mosaicSlots.length === 4 &&
              settings.mosaicSlots.every((value: unknown) => typeof value === 'string')
            ) {
              setMosaicSlots(settings.mosaicSlots as string[]);
            }
            const nextGalleries = Array.isArray(settings.galleries)
              ? settings.galleries.filter((item: unknown): item is ManagedGallery =>
                  Boolean(
                    item &&
                      typeof item === 'object' &&
                      typeof (item as ManagedGallery).id === 'string' &&
                      typeof (item as ManagedGallery).title === 'string' &&
                      ((item as ManagedGallery).kind === 'mosaic' ||
                        (item as ManagedGallery).kind === 'carousel' ||
                        (item as ManagedGallery).kind === 'bloom'),
                  ),
                )
              : [];
            setManagedGalleries(nextGalleries);
            void Promise.all(
              nextGalleries.map(
                async (gallery) => [gallery.id, await loadManagedGallery(getWorkerUrl() || '', gallery)] as const,
              ),
            )
              .then((loaded) => setManagedGalleryData(Object.fromEntries(loaded)))
              .catch(() => {});
          },
          () => setConnection('تعذر مزامنة إعدادات الثيم.'),
        );
      })
      .catch(() => setConnection('الإعداد غير مربوط: أضف عنوان Cloudflare Worker بعد نشره.'));
    return () => {
      active = false;
      stopPosts();
      stopSettings();
    };
  }, []);

  useEffect(() => {
    if (!autoThemeMode) return;
    const refresh = () => {
      const active = activeScheduledTheme(themeSchedules) || automaticSeasonalTheme();
      if (active !== globalTheme) {
        setGlobalTheme(active);
        setTheme(active);
        localStorage.setItem('bandido-theme', active);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(timer);
  }, [autoThemeMode, themeSchedules, globalTheme]);

  useEffect(() => {
    if (runtime && location.pathname !== '/EZRA' && !runtime.auth.currentUser) {
      void signInAnonymously(runtime.auth).catch(() => {});
    }
  }, [runtime, location.pathname]);

  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>('.reveal');
    if (!('IntersectionObserver' in window)) {
      targets.forEach((item) => item.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            observer.unobserve(entry.target);
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -36px 0px' },
    );
    targets.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [location.pathname, posts.length]);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  // Keep <meta name="theme-color"> synchronized with the active theme
  useEffect(() => {
    const palette = getThemePalette(theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', palette.bg);
  }, [theme]);

  const changeTheme = (name: string) => {
    if (!BASE_THEMES.some(([id]) => id === name) && name !== globalTheme) return;
    setTheme(name);
    localStorage.setItem('bandido-theme', name);
  };

  const mergedPosts = new Map<string, Post>(instagramPosts.map((post) => [post.id, post]));
  posts.forEach((post) => {
    const local = mergedPosts.get(post.id);
    mergedPosts.set(post.id, {
      ...local,
      ...post,
      firebasePost: true,
      media: post.media?.length ? post.media : local?.media,
    });
  });

  const visiblePosts = [...mergedPosts.values()]
    .filter((post) => post.status !== 'trash')
    .sort((left, right) => {
      const timestamp = (value: Post['publishedAt']) =>
        !value ? 0 : typeof value === 'string' ? Date.parse(value) : value.toDate().getTime();
      return timestamp(right.publishedAt) - timestamp(left.publishedAt);
    });

  const themeOptions: readonly (readonly [string, string])[] = [
    ...BASE_THEMES,
    ...(seasonalById[globalTheme] ? [[globalTheme, seasonalById[globalTheme].label] as const] : []),
  ];
  const isSeasonal = Boolean(seasonalById[theme]);

  return (
    <div
      className={`app ${theme} theme-${theme}`}
      data-theme={theme}
      data-seasonal={isSeasonal ? 'true' : undefined}
      style={themeCssVariables(theme)}
      dir="rtl"
    >
      <ThemeDecor themeId={theme} />
      <header>
        <button
          className="icon"
          onClick={() => setDrawer(!drawer)}
          aria-label={drawer ? 'إغلاق القائمة' : 'فتح القائمة'}
          aria-expanded={drawer}
        >
          {drawer ? <X /> : <Menu />}
        </button>
        <Link className="wordmark" to="/" aria-label="BANDIDO Iraq — الرئيسية">
          <span className="wordmark-emblem" aria-hidden="true">
            {seasonalById[theme]?.mark}
          </span>
          BANDIDO<span>IRAQ</span>
        </Link>
        <a
          className="icon"
          href="https://www.instagram.com/bandido_iraq2/"
          aria-label="Instagram"
          target="_blank"
          rel="noreferrer"
        >
          <Instagram />
        </a>
      </header>

      {drawer && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawer(false)} aria-hidden="true" />
          <nav className="drawer" aria-label="القائمة الرئيسية">
            <div className="drawer-top">
              <div className="drawer-brand">
                <strong>BANDIDO</strong>
                <small>عناية رجالية · بغداد</small>
              </div>
              <button onClick={() => setDrawer(false)} className="close" aria-label="إغلاق">
                ×
              </button>
            </div>

            <div className="drawer-links">
              <Link
                onClick={() => setDrawer(false)}
                to="/"
                aria-current={location.pathname === '/' ? 'page' : undefined}
              >
                <span>الرئيسية</span>
                <ArrowLeft size={16} />
              </Link>
              <Link
                onClick={() => setDrawer(false)}
                to="/posts"
                aria-current={location.pathname.startsWith('/posts') ? 'page' : undefined}
              >
                <span>المنشورات</span>
                <ArrowLeft size={16} />
              </Link>
              <Link
                onClick={() => setDrawer(false)}
                to="/gallery"
                aria-current={location.pathname === '/gallery' ? 'page' : undefined}
              >
                <span>معرض الصور</span>
                <ArrowLeft size={16} />
              </Link>
            </div>

            <h3>اختر مظهرك</h3>
            <div className="themes">
              {themeOptions.map(([id, label]) => {
                const palette = getThemePalette(id);
                const meta = ALL_THEMES.find((item) => item.id === id);
                const selected = theme === id;
                return (
                  <button
                    key={id}
                    className={`theme-sample ${id}`}
                    aria-pressed={selected}
                    onClick={() => changeTheme(id)}
                  >
                    <span
                      className="theme-swatch-chip"
                      style={{
                        background: `linear-gradient(135deg, ${palette.bg} 0%, ${palette.panel} 52%, ${palette.accent} 100%)`,
                        color: palette.text,
                      }}
                      aria-hidden="true"
                    >
                      {seasonalById[id]?.mark || (id === 'signature' ? '✦' : id === 'minimal' ? '○' : '▰')}
                    </span>
                    <span className="theme-sample-meta">
                      <strong>{label}</strong>
                      <span>{meta?.english || id}</span>
                    </span>
                    {selected && (
                      <span className="theme-sample-check" aria-hidden="true">
                        <Check size={14} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {globalTheme && (
              <div className="drawer-global-status">
                <small>الثيم العام للموقع</small>
                <strong>
                  {ALL_THEMES.find((item) => item.id === globalTheme)?.label || globalTheme} ·{' '}
                  {autoThemeMode ? 'تلقائي' : 'يدوي'}
                </strong>
              </div>
            )}
          </nav>
        </>
      )}

      <Routes>
        <Route
          path="/"
          element={
            <>
              <main className="home-main">
                <section className="profile reveal">
                  <div className="avatar-ring">
                    <img className="avatar" src={logo} alt="شعار BANDIDO" width={512} height={512} />
                    {theme === 'christmas' && <SantaHat />}
                  </div>
                  <h1 className="brand-name">BANDIDO</h1>
                  {seasonalById[theme] && (
                    <span className="brand-seasonal-mark" aria-hidden="true">
                      {seasonalById[theme].mark}
                    </span>
                  )}
                  <p className="brand-sub">عناية رجالية • بغداد</p>
                  <ul className="chips" aria-label="التخصصات">
                    <li>عناية رجالية</li>
                    <li>واكس</li>
                    <li>تصفيف</li>
                    <li>بغداد</li>
                  </ul>
                  <p className="bio">
                    التفاصيل تصنع الفرق.
                    <br />
                    أسلوبك… على طريقتك.
                  </p>
                  <div className="tricolor-line" aria-hidden="true" />
                </section>

                <section className="reveal" aria-label="الروابط">
                  <h2 className="section-label">الروابط</h2>
                  <div className="links">
                    <a
                      className="link-card"
                      href="https://www.instagram.com/bandido_iraq2/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="link-icon">
                        <Instagram />
                      </span>
                      <span className="link-text">
                        <b>Instagram</b>
                        <small dir="ltr">@bandido_iraq2</small>
                      </span>
                      <ArrowLeft size={18} />
                    </a>
                  </div>
                </section>

                <section className="reveal public-gallery" aria-label="معرض الصور">
                  <h2 className="section-label">معرض الصور</h2>
                  <ImageCarousel images={postImages(visiblePosts)} />
                  <PostMosaic posts={visiblePosts} slots={mosaicSlots} galleryImages={mosaicImages} />
                  {managedGalleries
                    .filter((gallery) => gallery.position !== 'before-posts')
                    .map((gallery) => (
                      <ManagedGalleryView
                        key={gallery.id}
                        gallery={gallery}
                        data={managedGalleryData[gallery.id]}
                        posts={visiblePosts}
                        themeId={theme}
                      />
                    ))}
                </section>

                <section className="home-post-feed" aria-label="المنشورات">
                  {managedGalleries
                    .filter((gallery) => gallery.position === 'before-posts')
                    .map((gallery) => (
                      <ManagedGalleryView
                        key={gallery.id}
                        gallery={gallery}
                        data={managedGalleryData[gallery.id]}
                        posts={visiblePosts}
                        themeId={theme}
                      />
                    ))}
                  <div className="home-feed-heading">
                    <h2 className="section-label">المنشورات</h2>
                    <Link to="/posts">
                      كل المنشورات <ArrowLeft size={15} />
                    </Link>
                  </div>
                  <div className="post-feed-grid">
                    {visiblePosts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        themeId={theme}
                        enabled={!!runtime && post.status !== 'fallback'}
                      />
                    ))}
                  </div>
                </section>

                <p className="sr-only" role="status">
                  {connection}
                </p>
              </main>
              <Footer />
            </>
          }
        />
        <Route
          path="/posts"
          element={
            <main className="page">
              <span className="eyebrow">محتوى الحساب الرسمي</span>
              <h1>المنشورات</h1>
              <p>
                {visiblePosts.length} منشورًا وصورة أمكن التحقق منها من الحساب العام. لم تتوفر قائمة كاملة
                بجميع منشورات الحساب.
              </p>
              <div className="instagram-showcase">
                <ImageCarousel images={postImages(visiblePosts)} />
              </div>
              <div className="post-feed-grid">
                {visiblePosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    themeId={theme}
                    enabled={!!runtime && post.status !== 'fallback'}
                  />
                ))}
              </div>
            </main>
          }
        />
        <Route
          path="/posts/:postId"
          element={<PostDetail posts={visiblePosts} themeId={theme} enabled={!!runtime} />}
        />
        <Route
          path="/gallery"
          element={
            <main className="page">
              <span className="eyebrow">BANDIDO · الصور</span>
              <h1>معرض الصور</h1>
              <section className="posts-gallery" aria-labelledby="official-post-gallery">
                <h2 id="official-post-gallery">صور المنشورات</h2>
                <ImageCarousel images={postImages(visiblePosts)} />
                <PostMosaic posts={visiblePosts} slots={mosaicSlots} galleryImages={mosaicImages} />
                {managedGalleries
                  .filter((gallery) => gallery.position !== 'before-posts')
                  .map((gallery) => (
                    <ManagedGalleryView
                      key={gallery.id}
                      gallery={gallery}
                      data={managedGalleryData[gallery.id]}
                      posts={visiblePosts}
                      themeId={theme}
                    />
                  ))}
              </section>
            </main>
          }
        />
        <Route path="/EZRA" element={<AdminGate />} />
        <Route
          path="*"
          element={
            <main className="page">
              <h1>الصفحة غير موجودة</h1>
              <Link to="/">العودة للرئيسية</Link>
            </main>
          }
        />
      </Routes>
    </div>
  );
}

export default App;
