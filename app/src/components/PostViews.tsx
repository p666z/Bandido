import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { getIdToken, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { ArrowLeft, Heart } from 'lucide-react';
import { getFirebaseRuntime, getWorkerUrl } from '../lib/firebase';
import { ImageCarousel, type GalleryImage } from './ImageCarousel';
import { ThemeHeart } from './ThemeArtwork';
import { formatDate, galleryInteractionId, logo, verifiedPost } from '../lib/utils';
import type { ManagedGallery, ManagedGalleryData, Post } from '../types/models';

export function PostMosaic({
  posts,
  slots,
  galleryImages,
}: {
  posts: Post[];
  slots: string[];
  galleryImages: GalleryImage[][];
}) {
  if (!posts.length) return null;
  return (
    <div className="post-mosaic" aria-label="معرض مختار للمنشورات">
      {Array.from({ length: 4 }, (_, slot) => (
        <PostMosaicTile
          key={slot}
          posts={posts}
          slot={slot}
          category={slots[slot]}
          customImages={galleryImages[slot] || []}
        />
      ))}
    </div>
  );
}

export function BloomGallery({
  gallery,
  data,
  posts,
  themeId,
}: {
  gallery: ManagedGallery;
  data: ManagedGalleryData;
  posts: Post[];
  themeId: string;
}) {
  const sections = (gallery.sections || []).filter((section) => section.on).slice(0, 8);
  const [open, setOpen] = useState<string | null>(null);
  const [petalIndices, setPetalIndices] = useState<number[]>([]);
  const count = Math.max(1, sections.length);
  const selected = sections.find((section) => section.id === open);
  const selectedIndex = selected ? sections.indexOf(selected) : -1;
  const size = gallery.displaySize || 'medium';
  const slotLengthsKey = data.slots.map((slot) => slot.length).join(',');

  useEffect(() => {
    setPetalIndices(sections.map((_, index) => index));
    if (!sections.some((_, index) => (data.slots[index] || []).length > 1)) return;
    const timer = window.setInterval(
      () =>
        setPetalIndices((current) =>
          sections.map((_, index) => {
            const length = data.slots[index]?.length || 1;
            return ((current[index] ?? index) + 1) % length;
          }),
        ),
      9000,
    );
    return () => window.clearInterval(timer);
  }, [gallery.id, sections.length, slotLengthsKey]);

  if (!sections.length) return null;
  const sectionPosts = selected
    ? posts.filter(
        (post) => selected.category === 'الكل' || (post.category || 'غير مصنف') === selected.category,
      )
    : [];
  const customImages = selectedIndex >= 0 ? data.slots[selectedIndex] || [] : [];

  return (
    <section className={`bloom-gallery bloom-size-${size}`} aria-label={gallery.title}>
      <div className="bloom-heading">
        <span className="eyebrow">BANDIDO · BLOOM</span>
        <h3>{gallery.title}</h3>
      </div>
      <div className="bloom-stage" role="group" aria-label={`وردة ${gallery.title}`}>
        <div className="bloom-halo bloom-halo-one" />
        <div className="bloom-halo bloom-halo-two" />
        <svg className="bloom-svg" viewBox="-220 -220 440 440" role="img" aria-label={`اختر قسماً من وردة ${gallery.title}`}>
          <defs>
            {sections.map((section) => (
              <clipPath id={`bloom-clip-${gallery.id}-${section.id}`} key={section.id}>
                <path d="M0 0 C-42-34 -87-82 -76-132 C-66-177 -25-184 0-157 C25-184 66-177 76-132 C87-82 42-34 0 0Z" />
              </clipPath>
            ))}
          </defs>
          <g className="bloom-rotor">
            {sections.map((section, index) => {
              const angle = index * (360 / count) - 90;
              const active = section.id === open;
              const images = data.slots[index] || [];
              const image = images.length ? images[petalIndices[index] % images.length] : undefined;
              const clip = `bloom-clip-${gallery.id}-${section.id}`;
              return (
                <g
                  key={section.id}
                  transform={`rotate(${angle})`}
                  className={`bloom-petal${active ? ' is-selected' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`تصفح ${section.title}`}
                  onClick={() => setOpen(section.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setOpen(section.id);
                    }
                  }}
                >
                  <path
                    d="M0 0 C-42-34 -87-82 -76-132 C-66-177 -25-184 0-157 C25-184 66-177 76-132 C87-82 42-34 0 0Z"
                    className="bloom-petal-placeholder"
                    clipPath={`url(#${clip})`}
                  />
                  {image && (
                    <image
                      key={`${image.url}-${petalIndices[index]}`}
                      href={image.url}
                      x="-90"
                      y="-185"
                      width="180"
                      height="190"
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#${clip})`}
                      className="bloom-image bloom-image-crossfade"
                    />
                  )}
                  <path
                    d="M0 0 C-42-34 -87-82 -76-132 C-66-177 -25-184 0-157 C25-184 66-177 76-132 C87-82 42-34 0 0Z"
                    className="bloom-petal-edge"
                  />
                  <text x="0" y="-113" transform={`rotate(${-angle} 0 -113)`}>
                    {section.title}
                  </text>
                </g>
              );
            })}
            <g
              className="bloom-center"
              role="button"
              tabIndex={0}
              aria-label="إغلاق قسم Bloom"
              onClick={() => setOpen(null)}
            >
              <circle r="35" />
              <g className="bloom-center-mark">
                <circle r="8" fill="#b77e7e" />
                {[0, 1, 2, 3, 4].map((petal) => (
                  <ellipse key={petal} cx="0" cy="-12" rx="5" ry="10" fill="#d9aa9f" transform={`rotate(${petal * 72})`} />
                ))}
              </g>
            </g>
          </g>
        </svg>
      </div>
      {selected && (
        <div className="bloom-detail" role="dialog" aria-modal="true" aria-label={selected.title}>
          <button className="bloom-detail-close" type="button" onClick={() => setOpen(null)} aria-label="إغلاق">
            ×
          </button>
          <div className="bloom-detail-head">
            <span className="eyebrow">قسم الوردة</span>
            <h4>{selected.title}</h4>
          </div>
          <div className="bloom-detail-content">
            {customImages.map((image) => (
              <GalleryImageCard key={image.path || image.url} image={image} themeId={themeId} />
            ))}
            {sectionPosts.map((post) => (
              <PostCard key={post.id} post={post} themeId={themeId} enabled compact />
            ))}
            {!customImages.length && !sectionPosts.length && (
              <p className="admin-empty">ماكو منتجات أو صور بهذا القسم حالياً.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function ManagedGalleryView({
  gallery,
  data,
  posts,
  themeId = 'signature',
}: {
  gallery: ManagedGallery;
  data?: ManagedGalleryData;
  posts: Post[];
  themeId?: string;
}) {
  if (!data) return null;
  if (gallery.kind === 'carousel') {
    return data.carousel.length ? (
      <section className="managed-gallery">
        <h3>{gallery.title}</h3>
        <ImageCarousel images={data.carousel} />
      </section>
    ) : null;
  }
  if (gallery.kind === 'bloom') {
    return <BloomGallery gallery={gallery} data={data} posts={posts} themeId={themeId} />;
  }
  if (!data.slots.some((slot) => slot.length)) return null;
  return (
    <section className="managed-gallery">
      <h3>{gallery.title}</h3>
      <PostMosaic posts={posts} slots={['', '', '', '']} galleryImages={data.slots} />
    </section>
  );
}

function PostMosaicTile({
  posts,
  slot,
  category,
  customImages,
}: {
  posts: Post[];
  slot: number;
  category?: string;
  customImages: GalleryImage[];
}) {
  const [customIndex, setCustomIndex] = useState(slot % Math.max(1, customImages.length));
  useEffect(() => {
    if (customImages.length < 2) return;
    const timer = window.setInterval(
      () => setCustomIndex((current) => (current + 1) % customImages.length),
      5000 + slot * 500,
    );
    return () => window.clearInterval(timer);
  }, [customImages.length, slot]);

  const matches =
    category && category !== 'الكل'
      ? posts.filter((post) => (post.category || 'غير مصنف') === category)
      : posts;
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
    return (
      <a
        className="post-mosaic-tile"
        href={image.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`${category || 'المعرض'}: صورة`}
      >
        <img key={image.url} src={image.url} alt={image.alt} loading="lazy" />
        <span>{category || 'صورة من المعرض'}</span>
      </a>
    );
  }
  const post = source[index % source.length];
  const image = post.media?.[0];
  return (
    <Link
      className="post-mosaic-tile"
      to={`/posts/${post.id}`}
      onPointerDown={() => window.clearTimeout(timerRef.current)}
      aria-label={`${category || 'المعرض'}: ${post.title}`}
    >
      {image ? (
        <img key={image.url} src={image.url} alt={image.alt} loading="lazy" />
      ) : (
        <img className="mosaic-logo" src={logo} alt="BANDIDO" />
      )}
      <span>{post.title}</span>
    </Link>
  );
}

export function PostCard({
  post,
  themeId,
  enabled,
  compact = false,
}: {
  post: Post;
  themeId: string;
  enabled: boolean;
  compact?: boolean;
}) {
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);
  const [views, setViews] = useState(0);
  const [busy, setBusy] = useState(false);
  const [heartParticles, setHeartParticles] = useState<
    Array<{ left: number; delay: number; size: number; variant: number; drift: number }>
  >([]);
  const heartTimer = useRef<number | undefined>(undefined);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  useEffect(
    () => () => {
      if (heartTimer.current !== undefined) window.clearTimeout(heartTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!enabled || post.status === 'fallback') return;
    let stopAuth = () => {};
    let stopLike = () => {};
    let stopCounts = () => {};
    getFirebaseRuntime()
      .then(({ auth, db }) => {
        stopCounts = onSnapshot(
          doc(db, 'post_interactions', post.id),
          (snapshot) => {
            setLikes(Number(snapshot.data()?.likes || 0));
            setViews(Number(snapshot.data()?.views || 0));
          },
          () => {
            setLikes(0);
            setViews(0);
          },
        );
        stopAuth = onAuthStateChanged(auth, (user) => {
          stopLike();
          if (!user) {
            setLiked(false);
            return;
          }
          stopLike = onSnapshot(
            doc(db, 'likes', post.id, 'users', user.uid),
            (snapshot) => setLiked(snapshot.exists()),
            () => setLiked(false),
          );
          void getIdToken(user)
            .then((token) =>
              fetch(`${getWorkerUrl()}/interactions/views/${encodeURIComponent(post.id)}`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
              }),
            )
            .catch(() => {});
        });
      })
      .catch(() => setLiked(false));
    return () => {
      stopAuth();
      stopLike();
      stopCounts();
    };
  }, [post.id, enabled, post.status]);

  const toggleLike = async () => {
    if (!enabled || post.status === 'fallback' || busy) return;
    const nextLiked = !liked;
    const previousLiked = liked;
    const previousLikes = likes;
    setLiked(nextLiked);
    setLikes((current) => Math.max(0, current + (nextLiked ? 1 : -1)));
    if (nextLiked) {
      const count = 8 + Math.floor(Math.random() * 5);
      setHeartParticles(
        Array.from({ length: count }, (_, index) => ({
          left: 8 + Math.random() * 84,
          delay: index * 42 + Math.random() * 120,
          size: 22 + Math.random() * 13,
          variant: index % 4,
          drift: -58 + Math.random() * 116,
        })),
      );
      if (heartTimer.current !== undefined) window.clearTimeout(heartTimer.current);
      heartTimer.current = window.setTimeout(() => setHeartParticles([]), 3300);
    }
    setBusy(true);
    try {
      const { auth } = await getFirebaseRuntime();
      const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
      const token = await getIdToken(user);
      const response = await fetch(`${getWorkerUrl()}/interactions/likes/${encodeURIComponent(post.id)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('تعذّر تحديث الإعجاب');
    } catch {
      setLiked(previousLiked);
      setLikes(previousLikes);
      if (heartTimer.current !== undefined) window.clearTimeout(heartTimer.current);
      setHeartParticles([]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className={`card${compact ? ' post-detail-card' : ''}`}>
      <div className="photo post-photo">
        {post.media?.length ? (
          <div className="post-media-grid">
            {post.media.map((image, index) => (
              <a key={`${image.url}-${index}`} href={image.url} target="_blank" rel="noreferrer">
                <img src={image.url} alt={image.alt} loading={index < 4 ? 'eager' : 'lazy'} />
              </a>
            ))}
          </div>
        ) : (
          <>
            <img className="photo-logo" src={logo} alt="" />
            <span>صورة المنشور الأصلية غير متاحة ضمن المواد المستوردة</span>
            <b>BANDIDO</b>
          </>
        )}
      </div>
      <div className="card-body">
        <small>{formatDate(post.publishedAt)}</small>
        <h3>{post.title}</h3>
        {post.description && (
          <>
            <p className={descriptionExpanded ? 'description-expanded' : 'description-clamped'}>
              {post.description}
            </p>
            {post.description.length > 72 && (
              <button
                type="button"
                className="read-more"
                onClick={() => setDescriptionExpanded((value) => !value)}
              >
                {descriptionExpanded ? 'إخفاء' : 'عرض المزيد…'}
              </button>
            )}
          </>
        )}
        {post.caption && post.caption !== post.description && <blockquote>{post.caption}</blockquote>}
        <div className="actions">
          <span className="like-wrap">
            <button
              aria-label={`${liked ? 'إزالة الإعجاب' : 'إعجاب'}، ${likes}`}
              aria-pressed={liked}
              onClick={toggleLike}
              disabled={!enabled || post.status === 'fallback' || busy}
            >
              <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
              <span>{likes}</span>
            </button>
            {heartParticles.map((particle, index) => (
              <span
                key={`${index}-${particle.delay}`}
                className={`like-particle like-tone-${index % 2} like-flight-${index % 4} theme-${themeId}`}
                aria-hidden="true"
                style={
                  {
                    left: `${particle.left}%`,
                    animationDelay: `${particle.delay}ms`,
                    fontSize: `${particle.size}px`,
                    '--like-drift': `${particle.drift}px`,
                  } as CSSProperties
                }
              >
                <ThemeHeart variant={particle.variant} />
              </span>
            ))}
          </span>
          <span className="post-views" aria-label={`${views} مشاهدة`}>
            مشاهدة {views}
          </span>
          <Link to={`/posts/${post.id}`} aria-label="تفاصيل المنشور">
            التفاصيل <ArrowLeft size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function GalleryImageCard({ image }: { image: GalleryImage; themeId: string }) {
  const interactionId = galleryInteractionId(image);
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);
  const [views, setViews] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let stopAuth = () => {};
    let stopLike = () => {};
    let stopCounts = () => {};
    getFirebaseRuntime()
      .then(({ auth, db }) => {
        stopCounts = onSnapshot(
          doc(db, 'post_interactions', interactionId),
          (snapshot) => {
            setLikes(Number(snapshot.data()?.likes || 0));
            setViews(Number(snapshot.data()?.views || 0));
          },
          () => {},
        );
        stopAuth = onAuthStateChanged(auth, (user) => {
          stopLike();
          if (!user) {
            setLiked(false);
            return;
          }
          stopLike = onSnapshot(
            doc(db, 'likes', interactionId, 'users', user.uid),
            (snapshot) => setLiked(snapshot.exists()),
            () => setLiked(false),
          );
          void getIdToken(user)
            .then((token) =>
              fetch(`${getWorkerUrl()}/interactions/views/${encodeURIComponent(interactionId)}`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
              }),
            )
            .catch(() => {});
        });
      })
      .catch(() => {});
    return () => {
      stopAuth();
      stopLike();
      stopCounts();
    };
  }, [interactionId]);

  const toggleLike = async () => {
    if (busy) return;
    const previous = { liked, likes };
    const next = !liked;
    setLiked(next);
    setLikes((value) => Math.max(0, value + (next ? 1 : -1)));
    setBusy(true);
    try {
      const { auth } = await getFirebaseRuntime();
      const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
      const token = await getIdToken(user);
      const response = await fetch(`${getWorkerUrl()}/interactions/likes/${encodeURIComponent(interactionId)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('gallery_like_failed');
    } catch {
      setLiked(previous.liked);
      setLikes(previous.likes);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bloom-media-card gallery-image-card">
      <a href={image.url} target="_blank" rel="noreferrer">
        <img src={image.url} alt={image.alt} />
      </a>
      <div className="gallery-image-actions">
        <button
          type="button"
          onClick={() => void toggleLike()}
          aria-pressed={liked}
          aria-label={`${liked ? 'إزالة الإعجاب' : 'إعجاب'}، ${likes}`}
          disabled={busy}
        >
          <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
          <span>{likes}</span>
        </button>
        <span aria-label={`${views} مشاهدة`}>مشاهدة {views}</span>
      </div>
    </div>
  );
}

export function PostDetail({
  posts,
  themeId,
  enabled,
}: {
  posts: Post[];
  themeId: string;
  enabled: boolean;
}) {
  const { postId } = useParams();
  const post = posts.find((item) => item.id === postId) || (postId === verifiedPost.id ? verifiedPost : null);
  if (!post) {
    return (
      <main className="page">
        <h1>المنشور غير متاح</h1>
        <Link to="/posts">رجوع للمنشورات</Link>
      </main>
    );
  }
  return (
    <main className="page post-detail-page">
      <span className="eyebrow">تفاصيل المنشور</span>
      <PostCard post={post} themeId={themeId} enabled={enabled && post.status !== 'fallback'} compact />
      <Link to="/posts">
        رجوع للمنشورات <ArrowLeft size={16} />
      </Link>
    </main>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="tricolor-line" aria-hidden="true" />
      <span className="wordmark">BANDIDO</span>
      <p>بغداد · تواصل عبر الحساب الرسمي</p>
      <a href="https://www.instagram.com/bandido_iraq2/" target="_blank" rel="noreferrer">
        Instagram ↗
      </a>
      <small>BANDIDO © {new Date().getFullYear()} · جميع الحقوق محفوظة</small>
    </footer>
  );
}
