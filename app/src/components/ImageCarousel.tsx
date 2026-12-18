import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Download, Copy } from 'lucide-react';

export interface GalleryImage { url: string; alt: string; prompt?: string; path?: string }
export function ImageCarousel({ images }: { images: GalleryImage[] }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const touchStart = useRef<number | null>(null);
  const suppressClickUntil = useRef(0);
  const move = (delta: number) => setIndex((current) => (current + delta + images.length) % images.length);

  useEffect(() => {
    if (images.length < 2 || open) return;
    const timer = window.setInterval(() => move(1), 4800);
    return () => window.clearInterval(timer);
  }, [images.length, open]);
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

  const swipeEnd = (end: number) => {
    if (touchStart.current === null) return;
    const delta = end - touchStart.current;
    if (Math.abs(delta) > 45) {
      suppressClickUntil.current = Date.now() + 350;
      move(delta < 0 ? 1 : -1);
    }
    touchStart.current = null;
  };
  const copyPrompt = async () => {
    if (images[index].prompt) await navigator.clipboard.writeText(images[index].prompt!);
  };
  return <>
    <div className="gallery-frame" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={(event) => swipeEnd(event.changedTouches[0].clientX)}>
      <img src={images[index].url} alt={images[index].alt} loading="lazy" onClick={() => { if (Date.now() >= suppressClickUntil.current) setOpen(true); }}/>
      {images.length > 1 && <><button className="gallery-arrow prev" onClick={() => move(-1)} aria-label="الصورة السابقة"><ChevronRight/></button><button className="gallery-arrow next" onClick={() => move(1)} aria-label="الصورة التالية"><ChevronLeft/></button><span className="gallery-count">{index + 1} / {images.length}</span></>}
    </div>
    {images.length > 1 && <div className="gallery-thumbs">{images.map((image, itemIndex) => <button key={`${image.url}-${itemIndex}`} className={itemIndex === index ? 'selected' : ''} onClick={() => setIndex(itemIndex)} aria-label={`الصورة ${itemIndex + 1}`}><img src={image.url} alt="" loading="lazy"/></button>)}</div>}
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
