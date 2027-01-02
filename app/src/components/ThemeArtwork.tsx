import { ALL_THEMES, seasonalById, themeCssVariables } from '../lib/theme-system';
import { logo } from '../lib/utils';

export function ThemeHeart({ variant }: { variant: number }) {
  const paths = [
    <>
      <path d="M12 20.7 3.9 12.8C-.8 8.2 2.2 1.8 7.1 2.1c2.1.1 3.8 1.3 4.9 3.1 1.1-1.8 2.8-3 4.9-3.1 4.9-.3 7.9 6.1 3.2 10.7Z" />
      <path className="heart-gleam" d="m7.2 7.3.7-1.4m-2.3 3.2.9.2" />
    </>,
    <>
      <path d="M12 20.8 3.7 12.6C-.5 8.5 2.3 2 7.2 2.2c2 .1 3.7 1.1 4.8 3 1.1-1.9 2.8-2.9 4.8-3 4.9-.2 7.7 6.3 3.5 10.4Z" />
      <path className="heart-inner" d="M12 17.2 6.2 11.5c-2.1-2.1-.7-5.2 1.5-5.1 2 .1 3.2 1.6 4.3 3.1 1.1-1.5 2.3-3 4.3-3.1 2.2-.1 3.6 3 1.5 5.1Z" />
    </>,
    <>
      <path d="m12 21-2.3-5.3-5.5-2.2 5.5-2.3L12 6l2.3 5.2 5.5 2.3-5.5 2.2Z" />
      <path className="heart-inner" d="M12 17.2 8.3 13.5 12 9.8l3.7 3.7Z" />
    </>,
    <>
      <path d="M12 21c-1.5-3.7-7.8-5.2-8.4-10.5C3.1 6.2 6.2 3 9.6 4.2c1.1.4 1.9 1.2 2.4 2.3.5-1.1 1.3-1.9 2.4-2.3 3.4-1.2 6.5 2 6 6.3C19.8 15.8 13.5 17.3 12 21Z" />
      <path className="heart-inner" d="M12 16.5c-1.1-2.1-4.2-3.4-4.4-6.1-.2-2.1 2.2-3.1 3.4-1.4l1 1.5 1-1.5c1.2-1.7 3.6-.7 3.4 1.4-.2 2.7-3.3 4-4.4 6.1Z" />
    </>,
  ];
  return (
    <svg className={`theme-heart theme-heart-${variant % 4}`} viewBox="0 0 24 24" aria-hidden="true">
      {paths[variant % 4]}
    </svg>
  );
}

export function SantaHat() {
  return (
    <svg className="christmas-santa-hat" viewBox="0 0 180 120" aria-hidden="true" focusable="false">
      <path className="santa-hat-red" d="M28 86C43 48 73 18 120 8c-4 19 4 37 28 52l-9 26Z" />
      <path className="santa-hat-white" d="M21 82c25-5 65 0 121 1 12 0 20 6 18 15-2 10-15 13-27 9-38-12-76-14-112-6-9 2-15-4-14-10 1-5 5-8 14-9Z" />
      <circle className="santa-hat-pom" cx="125" cy="10" r="14" />
    </svg>
  );
}

export function ThemeDecor({ themeId, compact = false }: { themeId: string; compact?: boolean }) {
  const theme = seasonalById[themeId];
  return (
    <>
      {!compact && (
        <div className="theme-ambient" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      )}
      {theme && (
        <div
          className={`theme-decor theme-decor-${theme.visual} theme-decor-${theme.id}${compact ? ' compact' : ''}`}
          aria-hidden="true"
        >
          <img
            className="theme-decor-art"
            src={`${import.meta.env.BASE_URL}themes/${theme.id}/ornament.svg`}
            alt=""
            draggable="false"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
          <div className="theme-decor-fallback" aria-hidden="true">
            {theme.motifs.join(' ')}
          </div>
        </div>
      )}
    </>
  );
}

export function ThemeMiniPreview({ themeId }: { themeId: string }) {
  const item = seasonalById[themeId];
  const choice = ALL_THEMES.find((themeOption) => themeOption.id === themeId);
  if (!choice) return null;
  const mark = item?.mark || (themeId === 'signature' ? '✦' : themeId === 'minimal' ? '○' : '▰');
  const motifs = item?.motifs || [mark, '⌒', '◌', '✦'];
  return (
    <div
      className={`theme-mini-site app theme-${themeId}`}
      data-seasonal={item ? 'true' : undefined}
      style={themeCssVariables(themeId)}
      dir="rtl"
    >
      <ThemeDecor themeId={themeId} compact />
      <div className="theme-mini-window">
        <header className="theme-mini-header">
          <span className="theme-mini-wordmark">
            <i aria-hidden="true">{mark}</i> BANDIDO <small>IRAQ</small>
          </span>
          <span className="theme-mini-menu" aria-hidden="true">☰</span>
        </header>
        <div className="theme-mini-profile">
          <div className="theme-mini-avatar">
            <img src={logo} alt="" />
            <span aria-hidden="true">{mark}</span>
          </div>
          <strong>BANDIDO</strong>
          <small>عناية رجالية · بغداد</small>
        </div>
        <button className="cta theme-mini-cta" type="button" tabIndex={-1}>
          اكتشف المجموعة
        </button>
        <div className="theme-mini-cards">
          <article className="theme-mini-card">
            <span aria-hidden="true">{motifs[1]}</span>
            <b>التفاصيل تصنع الفرق</b>
            <small>أسلوبك… على طريقتك</small>
          </article>
          <article className="theme-mini-card theme-mini-secondary">
            <span aria-hidden="true">{motifs[2]}</span>
            <b>{item ? 'منشور الموسم' : choice.label}</b>
            <small>{item ? 'هوية مناسبة متكاملة' : choice.description}</small>
          </article>
        </div>
      </div>
    </div>
  );
}
