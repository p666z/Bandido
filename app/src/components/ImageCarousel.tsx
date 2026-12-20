import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface GalleryImage { url: string; alt: string; prompt?: string; path?: string; title?: string; description?: string; date?: string }

type Geometry = { width: number; cardWidth: number; spacing: number; fadeStart: number; fadeEnd: number; height: number };
type DragState = { pointerId: number; startX: number; startY: number; lastX: number; lastTime: number; velocity: number; moved: boolean };

export function ImageCarousel({ images }: { images: GalleryImage[] }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const currentRef = useRef(0);
  const targetRef = useRef(0);
  const dragDeltaRef = useRef(0);
  const dragRef = useRef<DragState | null>(null);
  const geometryRef = useRef<Geometry>({ width: 1, cardWidth: 90, spacing: 106, fadeStart: 1.65, fadeEnd: 2.55, height: 226 });
  const rafRef = useRef(0);
  const autoTimerRef = useRef(0);
  const suppressClickUntilRef = useRef(0);
  const runningRef = useRef(false);
  const hoveredRef = useRef(false);
  const visibleRef = useRef(true);
  const openRef = useRef(open);
  openRef.current = open;
  const count = images.length;

  const positionCards = () => {
    const gallery = galleryRef.current;
    if (!gallery || !count) return;
    const geometry = geometryRef.current;
    const active = ((Math.round(currentRef.current) % count) + count) % count;
    cardRefs.current.forEach((card, cardIndex) => {
      if (!card) return;
      let relative = ((cardIndex - currentRef.current + count / 2) % count + count) % count - count / 2;
      if (count % 2 === 0 && Math.abs(relative) === count / 2) relative = count / 2;
      const absolute = Math.abs(relative);
      const x = relative * geometry.spacing;
      const normalized = Math.min(1.2, Math.abs(x) / Math.max(1, geometry.width * 0.5 * 0.95));
      const distortion = normalized * normalized;
      const sign = relative >= 0 ? 1 : -1;
      const fade = Math.max(0, Math.min(1, (absolute - geometry.fadeStart) / (geometry.fadeEnd - geometry.fadeStart)));
      const opacity = absolute <= geometry.fadeStart ? 1 : 1 - fade * fade * (3 - 2 * fade);
      card.style.opacity = String(opacity);
      card.style.visibility = opacity < 0.015 ? 'hidden' : 'visible';
      card.style.pointerEvents = opacity < 0.12 ? 'none' : 'auto';
      card.style.zIndex = String(100 - Math.round(absolute * 10));
      card.style.transform = `translate3d(${x.toFixed(2)}px,0,${(Math.pow(normalized, 1.3) * 50).toFixed(2)}px) rotateY(${(-sign * normalized * 20).toFixed(2)}deg) skewY(${(-sign * distortion * 4.5).toFixed(2)}deg) scale(${(1 + distortion * 0.24).toFixed(3)},${(1 + distortion * 0.16).toFixed(3)})`;
      card.dataset.center = absolute < 0.35 ? 'true' : 'false';
      if (card.dataset.center === 'true') card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
      card.tabIndex = cardIndex === active ? 0 : -1;
    });
    const nextIndex = active;
    setIndex((old) => old === nextIndex ? old : nextIndex);
  };

  const clearAuto = () => {
    if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    autoTimerRef.current = 0;
  };
  const scheduleAuto = (delay = 3600) => {
    clearAuto();
    if (!runningRef.current || hoveredRef.current || dragRef.current || openRef.current || document.hidden) return;
    autoTimerRef.current = window.setTimeout(() => {
      autoTimerRef.current = 0;
      if (!runningRef.current || hoveredRef.current || dragRef.current || openRef.current || document.hidden) return;
      targetRef.current += 1;
      scheduleAuto(3600);
    }, delay);
  };
  const stop = () => {
    runningRef.current = false;
    clearAuto();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  };
  const frame = () => {
    if (!galleryRef.current?.isConnected) { stop(); return; }
    const virtualTarget = targetRef.current - dragDeltaRef.current / Math.max(1, geometryRef.current.spacing);
    const delta = virtualTarget - currentRef.current;
    currentRef.current += delta * (dragRef.current ? 0.26 : 0.088);
    if (!dragRef.current && Math.abs(targetRef.current - currentRef.current) < 0.001) currentRef.current = targetRef.current;
    positionCards();
    if (runningRef.current) rafRef.current = requestAnimationFrame(frame);
  };
  const start = () => {
    if (runningRef.current || !visibleRef.current || document.hidden) return;
    runningRef.current = true;
    rafRef.current = requestAnimationFrame(frame);
    scheduleAuto();
  };
  const updateGeometry = () => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    const width = Math.max(1, gallery.clientWidth || gallery.getBoundingClientRect().width);
    const screenWidth = window.innerWidth || width;
    let cardWidth: number, spacing: number, fadeStart: number, fadeEnd: number, height: number;
    if (screenWidth < 768) {
      cardWidth = Math.min(96, Math.max(82, Math.round(width * 0.235)));
      spacing = cardWidth * 1.18;
      fadeStart = 1.65; fadeEnd = 2.55; height = 226;
    } else if (screenWidth < 1200) {
      cardWidth = Math.min(150, Math.max(96, Math.round(width * 0.195)));
      spacing = cardWidth * 1.24;
      fadeStart = 2.1; fadeEnd = 4.1; height = 285;
    } else {
      cardWidth = Math.min(180, Math.max(96, Math.round(width * 0.142)));
      spacing = cardWidth * 1.28;
      fadeStart = 2.1; fadeEnd = 4.1; height = 310;
    }
    geometryRef.current = { width, cardWidth, spacing, fadeStart, fadeEnd, height };
    gallery.style.setProperty('--fisheye-height', `${height}px`);
    cardRefs.current.forEach((card) => {
      if (!card) return;
      card.style.width = `${cardWidth}px`;
      card.style.height = `${Math.round(cardWidth * 4 / 3)}px`;
      card.style.marginLeft = `${-cardWidth / 2}px`;
      card.style.marginTop = `${-Math.round(cardWidth * 2 / 3)}px`;
    });
    positionCards();
  };

  useEffect(() => {
    if (!count) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    currentRef.current = ((currentRef.current % count) + count) % count;
    targetRef.current = currentRef.current;
    updateGeometry();
    if (reduced) { positionCards(); return; }
    const gallery = galleryRef.current;
    if (!gallery) return;
    const observer = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
      if (entry.isIntersecting) start(); else stop();
    }, { threshold: 0.08 });
    observer.observe(gallery);
    const resize = new ResizeObserver(updateGeometry);
    resize.observe(gallery);
    const onResize = () => updateGeometry();
    const onVisibility = () => { if (document.hidden) stop(); else if (visibleRef.current) start(); };
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect(); resize.disconnect(); stop();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [count]);

  const navigateLightbox = (delta: number) => {
    setIndex((old) => (old + delta + count) % count);
    targetRef.current += delta;
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
      if (event.key === 'ArrowLeft') navigateLightbox(1);
      if (event.key === 'ArrowRight') navigateLightbox(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, count]);

  if (!count) return null;
  const move = (delta: number) => {
    targetRef.current += delta;
    if (!runningRef.current) {
      currentRef.current = targetRef.current;
      positionCards();
    }
    clearAuto(); scheduleAuto(4200);
  };
  const beginDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest('.gallery-arrow')) return;
    if (event.button !== 0) return;
    clearAuto();
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastTime: performance.now(), velocity: 0, moved: false };
    dragDeltaRef.current = 0;
    event.currentTarget.classList.add('is-dragging');
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const dragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (Math.abs(dx) > 5) drag.moved = true;
    const now = performance.now();
    drag.velocity = (event.clientX - drag.lastX) / Math.max(1, now - drag.lastTime);
    drag.lastX = event.clientX; drag.lastTime = now;
    dragDeltaRef.current = dx;
  };
  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const horizontal = drag.moved && Math.abs(dx) >= Math.abs(dy) * 1.15;
    dragRef.current = null;
    dragDeltaRef.current = 0;
    event.currentTarget.classList.remove('is-dragging');
    if (horizontal) {
      const projected = dx + drag.velocity * 140;
      let step = Math.round(-projected / Math.max(1, geometryRef.current.spacing));
      if (!step && Math.abs(dx) > 22) step = dx < 0 ? 1 : -1;
      targetRef.current += step;
      suppressClickUntilRef.current = Date.now() + 550;
    }
    if (!runningRef.current) { currentRef.current = targetRef.current; positionCards(); }
    scheduleAuto(4200);
  };
  return <>
    <div
      className="fisheye-slider"
      ref={galleryRef}
      role="region"
      aria-label="معرض صور BANDIDO"
      onPointerEnter={() => { hoveredRef.current = true; clearAuto(); }}
      onPointerLeave={() => { hoveredRef.current = false; if (!dragRef.current) scheduleAuto(3000); }}
      onFocus={() => { hoveredRef.current = true; clearAuto(); }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) { hoveredRef.current = false; scheduleAuto(3000); } }}
      onPointerDown={beginDrag}
      onPointerMove={dragMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
    >
      <div className="fisheye-track">
        {images.map((image, imageIndex) => <button
          className="fisheye-card"
          key={`${image.url}-${imageIndex}`}
          ref={(element) => { cardRefs.current[imageIndex] = element; }}
          data-index={imageIndex}
          onClick={() => {
            if (Date.now() < suppressClickUntilRef.current) return;
            const card = cardRefs.current[imageIndex];
            if (card?.dataset.center === 'true') { setIndex(imageIndex); setOpen(true); }
            else {
              let relative = ((imageIndex - Math.round(currentRef.current) + count / 2) % count + count) % count - count / 2;
              if (count % 2 === 0 && Math.abs(relative) === count / 2) relative = count / 2;
              move(relative);
            }
          }}
          aria-label={`فتح الصورة ${imageIndex + 1} من ${count}`}
          aria-current={index === imageIndex ? 'true' : undefined}
          tabIndex={index === imageIndex ? 0 : -1}
        ><span className="card-image-wrapper"><img src={image.url} alt={image.alt} loading={Math.abs(imageIndex - index) < 2 ? 'eager' : 'lazy'} draggable={false}/><span className="lens-sheen" aria-hidden="true"/></span></button>)}
      </div>
      {count > 1 && <>
        <button className="gallery-arrow prev" onClick={() => move(-1)} aria-label="الصورة السابقة"><ChevronRight/></button>
        <button className="gallery-arrow next" onClick={() => move(1)} aria-label="الصورة التالية"><ChevronLeft/></button>
        <span className="gallery-count" aria-live="polite">{index + 1} / {count}</span>
      </>}
    </div>
    {open && <div className="lightbox" role="dialog" aria-modal="true" aria-label="تفاصيل الصورة" onClick={() => setOpen(false)}>
      <button className="lightbox-close" onClick={() => setOpen(false)} aria-label="إغلاق"><X/></button>
      <div className="lightbox-content" onClick={(event) => event.stopPropagation()}>
        <div className="lightbox-image-wrap">
          {count > 1 && <button className="lightbox-arrow left" onClick={() => navigateLightbox(-1)} aria-label="السابق"><ChevronRight/></button>}
          <img src={images[index].url} alt={images[index].alt} draggable={false}/>
          {count > 1 && <button className="lightbox-arrow right" onClick={() => navigateLightbox(1)} aria-label="التالي"><ChevronLeft/></button>}
          <span className="lightbox-position">{index + 1} / {count}</span>
        </div>
        <section className="lightbox-details" aria-label="معلومات المنشور">
          <span className="eyebrow">تفاصيل المنشور</span>
          <h2>{images[index].title || images[index].alt || 'صورة BANDIDO'}</h2>
          {images[index].date && <time>{images[index].date}</time>}
          {images[index].description && <p>{images[index].description}</p>}
          {images[index].prompt && <p>{images[index].prompt}</p>}
        </section>
      </div>
    </div>}
  </>;
}
