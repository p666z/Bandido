import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Download, Copy } from 'lucide-react';

export interface GalleryImage { url: string; alt: string; prompt?: string; path?: string }

export function ImageCarousel({ images }: { images: GalleryImage[] }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const pointerStart = useRef<number | null>(null);
  const suppressClickUntil = useRef(0);
  const move = (delta: number) => setIndex((current) => (current + delta + images.length) % images.length);

  useEffect(() => {
    if (images.length < 2 || open || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => move(1), 4200);
    return () => window.clearInterval(timer);
  }, [images.length, open, paused]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
      if (event.key === 'ArrowLeft') move(1);
      if (event.key === 'ArrowRight') move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, images.length]);

  if (!images.length) return null;

  const pointerEnd = (end: number) => {
    if (pointerStart.current === null) return;
    const delta = end - pointerStart.current;
    if (Math.abs(delta) > 45) {
      suppressClickUntil.current = Date.now() + 400;
      move(delta < 0 ? 1 : -1);
    }
    pointerStart.current = null;
  };
  const copyPrompt = async () => {
    if (images[index].prompt) await navigator.clipboard.writeText(images[index].prompt!);
  };
  const visibleSlides = images.length > 1
    ? [-2, -1, 0, 1, 2].filter((offset) => Math.abs(offset) <= Math.floor((images.length - 1) / 2)).map((offset) => ({
      offset,
      imageIndex: (index + offset + images.length) % images.length,
    }))
    : [{ offset: 0, imageIndex: index }];

  return <>
    <div
      className="fisheye-slider"
      role="region"
      aria-label="معرض صور BANDIDO"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => { setPaused(false); pointerStart.current = null; }}
      onPointerDown={(event) => { pointerStart.current = event.clientX; }}
      onPointerUp={(event) => pointerEnd(event.clientX)}
      onPointerCancel={() => { pointerStart.current = null; }}
    >
      <div className="fisheye-track">
        {visibleSlides.map(({ offset, imageIndex }) => {
          const distance = Math.abs(offset);
          const active = offset === 0;
          const transform = `translate(-50%, -50%) translateX(${offset * 56}%) translateZ(${-distance * 76}px) rotateY(${offset * -12}deg) scale(${1 - distance * 0.16})`;
          return <button
            className={`fisheye-card${active ? ' is-active' : ''}`}
            key={`${imageIndex}-${offset}`}
            style={{ transform, opacity: 1 - distance * 0.22, zIndex: 10 - distance }}
            onClick={() => {
              if (Date.now() < suppressClickUntil.current) return;
              if (active) setOpen(true);
              else setIndex(imageIndex);
            }}
            aria-label={active ? `فتح الصورة ${imageIndex + 1}` : `عرض الصورة ${imageIndex + 1}`}
            aria-current={active ? 'true' : undefined}
            tabIndex={active ? 0 : -1}
          >
            <img src={images[imageIndex].url} alt={images[imageIndex].alt} loading={distance < 2 ? 'eager' : 'lazy'} draggable={false}/>
          </button>;
        })}
      </div>
      {images.length > 1 && <>
        <button className="gallery-arrow prev" onClick={() => move(-1)} aria-label="الصورة السابقة"><ChevronRight/></button>
        <button className="gallery-arrow next" onClick={() => move(1)} aria-label="الصورة التالية"><ChevronLeft/></button>
        <span className="gallery-count" aria-live="polite">{index + 1} / {images.length}</span>
      </>}
    </div>
    {open && <div className="lightbox" role="dialog" aria-modal="true" aria-label="عرض الصورة" onClick={() => setOpen(false)}>
      <button className="lightbox-close" onClick={() => setOpen(false)} aria-label="إغلاق"><X/></button>
      {images.length > 1 && <button className="lightbox-arrow left" onClick={(event) => { event.stopPropagation(); move(-1); }} aria-label="السابق"><ChevronRight/></button>}
      <img src={images[index].url} alt={images[index].alt} onClick={(event) => event.stopPropagation()}/>
      {images.length > 1 && <button className="lightbox-arrow right" onClick={(event) => { event.stopPropagation(); move(1); }} aria-label="التالي"><ChevronLeft/></button>}
      <div className="lightbox-tools" onClick={(event) => event.stopPropagation()}>
        <span>{index + 1} / {images.length}</span>
        <a href={images[index].url} download rel="noreferrer" aria-label="تنزيل الصورة"><Download size={18}/> تنزيل</a>
        {images[index].prompt && <button onClick={() => void copyPrompt()} aria-label="نسخ الوصف"><Copy size={18}/> نسخ الوصف</button>}
      </div>
    </div>}
  </>;
}
