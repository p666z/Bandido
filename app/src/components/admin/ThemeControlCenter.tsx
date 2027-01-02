import { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc, type Firestore } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { Check, Eye, Search, Sparkles, X } from 'lucide-react';
import {
  ALL_THEMES,
  SEASONAL_THEMES,
  activeScheduledTheme,
  automaticSeasonalTheme,
  getThemeLuminanceMode,
  getThemePalette,
  isValidTheme,
  seasonalById,
  themeCssVariables,
  type ThemeSchedule,
} from '../../lib/theme-system';
import { defaultSchedulePriority } from '../../lib/utils';
import { ThemeMiniPreview } from '../ThemeArtwork';
import type { ThemeScheduleInput } from '../../types/models';

type ThemeFilter = 'all' | 'basic' | 'occasion' | 'dark' | 'light';

export function ThemeControlCenter({ db, user }: { db: Firestore; user: User }) {
  const [selectedTheme, setSelectedTheme] = useState('signature');
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [filter, setFilter] = useState<ThemeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [eventSchedules, setEventSchedules] = useState<Record<string, ThemeScheduleInput>>(() =>
    Object.fromEntries(
      SEASONAL_THEMES.map((item) => [
        item.id,
        {
          start:
            item.id === 'ramadan'
              ? '2027-02-08'
              : item.id === 'eid-fitr'
                ? '2027-03-10'
                : item.id === 'eid-adha'
                  ? '2027-05-17'
                  : '',
          end:
            item.id === 'ramadan'
              ? '2027-03-09'
              : item.id === 'eid-fitr'
                ? '2027-03-12'
                : item.id === 'eid-adha'
                  ? '2027-05-20'
                  : '',
          priority: defaultSchedulePriority(item.id),
          calendar: ['ramadan', 'eid-fitr', 'eid-adha'].includes(item.id) ? 'hijri' : 'gregorian',
        },
      ]),
    ),
  );
  const [preview, setPreview] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const stop = onSnapshot(
      doc(db, 'settings', 'public'),
      (snapshot) => {
        const data = snapshot.data() || {};
        const control = data.themeControl as
          | { themeId?: unknown; officialTheme?: unknown; mode?: unknown; schedules?: unknown }
          | undefined;
        const nextMode: 'manual' | 'auto' =
          control?.mode === 'manual' || control?.mode === 'auto'
            ? control.mode
            : isValidTheme(data.globalTheme)
              ? 'manual'
              : 'auto';
        setMode(nextMode);
        if (Array.isArray(control?.schedules)) {
          setEventSchedules((current) => {
            const next = { ...current };
            for (const item of control.schedules as unknown[]) {
              if (!item || typeof item !== 'object') continue;
              const schedule = item as ThemeSchedule;
              if (
                !seasonalById[schedule.themeId] ||
                typeof schedule.start !== 'string' ||
                typeof schedule.end !== 'string'
              )
                continue;
              const start = schedule.start.slice(0, 10);
              const end = schedule.end.slice(0, 10);
              next[schedule.themeId] = {
                start,
                end,
                priority: Number.isInteger(schedule.priority)
                  ? Math.max(0, Math.min(100, schedule.priority))
                  : defaultSchedulePriority(schedule.themeId),
                calendar: schedule.calendar === 'hijri' ? 'hijri' : 'gregorian',
              };
            }
            return next;
          });
        }
        const active =
          activeScheduledTheme(
            Array.isArray(control?.schedules) ? (control.schedules as ThemeSchedule[]) : [],
          ) || automaticSeasonalTheme();
        const savedTheme = isValidTheme(data.globalTheme)
          ? data.globalTheme
          : isValidTheme(control?.themeId)
            ? control.themeId
            : control?.officialTheme;
        setSelectedTheme(nextMode === 'manual' ? (isValidTheme(savedTheme) ? savedTheme : 'signature') : active);
      },
      () => setMessage('تعذر قراءة إعدادات الثيم من Firestore.'),
    );
    return stop;
  }, [db]);

  useEffect(() => {
    if (!preview) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreview(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview]);

  const schedulesFromDates = () =>
    SEASONAL_THEMES.flatMap((item) => {
      const value = eventSchedules[item.id];
      if (!value?.start || !value.end || value.start > value.end) return [];
      const priority = value.priority;
      return [
        {
          id: `${item.id}-${value.start}-${value.end}`,
          themeId: item.id,
          start: `${value.start}T00:00:00+03:00`,
          end: `${value.end}T23:59:59+03:00`,
          priority,
          calendar: value.calendar,
          confirmedByAdmin: value.calendar === 'hijri',
        } satisfies ThemeSchedule,
      ];
    });

  const save = async (nextTheme: string, nextMode: 'auto' | 'manual' = mode) => {
    if (nextMode === 'manual' && !isValidTheme(nextTheme)) {
      setMessage('اختَر ثيمًا معروفًا من المكتبة.');
      return;
    }
    const invalidSchedule = SEASONAL_THEMES.find((item) => {
      const value = eventSchedules[item.id];
      return (
        Boolean(value?.start || value?.end) &&
        (!value?.start ||
          !value?.end ||
          value.start > value.end ||
          !Number.isInteger(value.priority) ||
          value.priority < 0 ||
          value.priority > 100)
      );
    });
    if (invalidSchedule) {
      setMessage(
        `تحقق من جدولة «${invalidSchedule.label}»: أدخل تاريخي البداية والنهاية بترتيب صحيح، واجعل الأولوية عددًا صحيحًا بين 0 و100، أو امسح تاريخي المناسبة.`,
      );
      return;
    }
    try {
      const schedules = schedulesFromDates();
      const active =
        nextMode === 'manual' ? nextTheme : activeScheduledTheme(schedules) || automaticSeasonalTheme();
      const themeUpdatedAt = new Date().toISOString();
      await setDoc(
        doc(db, 'settings', 'public'),
        {
          globalTheme: active,
          themeUpdatedAt,
          officialTheme: seasonalById[active] ? active : null,
          themeControl: {
            themeId: active,
            officialTheme: seasonalById[active] ? active : null,
            mode: nextMode,
            schedules,
            updatedAt: themeUpdatedAt,
          },
          updatedAt: themeUpdatedAt,
          updatedBy: user.uid,
        },
        { merge: true },
      );
      setSelectedTheme(active);
      setMode(nextMode);
      setMessage(
        `تم تفعيل «${ALL_THEMES.find((item) => item.id === active)?.label || active}» للجميع عبر Firestore.`,
      );
    } catch {
      setMessage('تعذر حفظ إعداد الثيم.');
    }
  };

  const autoNow = activeScheduledTheme(schedulesFromDates()) || automaticSeasonalTheme();
  const todayBaghdad = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Baghdad',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const scheduleStatus = (id: string) => {
    const value = eventSchedules[id];
    if ((mode === 'manual' && selectedTheme === id) || (mode === 'auto' && autoNow === id))
      return { label: 'Active · نشط', state: 'active' };
    if (!value?.start && !value?.end) return { label: 'Disabled · تلقائي', state: 'disabled' };
    if (!value?.start || !value?.end || value.start > value.end)
      return { label: 'موعد غير مكتمل', state: 'invalid' };
    if (value.end < todayBaghdad) return { label: 'Expired · منتهي', state: 'expired' };
    if (value.start > todayBaghdad) {
      const daysUntil =
        (Date.parse(`${value.start}T00:00:00`) - Date.parse(`${todayBaghdad}T00:00:00`)) / 86_400_000;
      return daysUntil <= 30
        ? { label: 'Scheduled · مجدول', state: 'scheduled' }
        : { label: 'Upcoming · قادم', state: 'upcoming' };
    }
    return { label: 'Scheduled · مجدول', state: 'scheduled' };
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredThemes = ALL_THEMES.filter((item) => {
    if (filter === 'basic' && item.category !== 'basic') return false;
    if (filter === 'occasion' && item.category !== 'occasion') return false;
    if (filter === 'dark' && getThemeLuminanceMode(item.id) !== 'dark') return false;
    if (filter === 'light' && getThemeLuminanceMode(item.id) !== 'light') return false;
    if (normalizedQuery) {
      return (
        item.label.toLowerCase().includes(normalizedQuery) ||
        item.english.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.id.toLowerCase().includes(normalizedQuery)
      );
    }
    return true;
  });

  const activeMeta = ALL_THEMES.find((item) => item.id === selectedTheme) || ALL_THEMES[0];
  const activePalette = getThemePalette(activeMeta.id);
  const previewMeta = preview ? ALL_THEMES.find((item) => item.id === preview) : null;
  const previewPalette = preview ? getThemePalette(preview) : null;

  return (
    <section className="admin-section theme-control-center">
      <div className="theme-control-heading">
        <div>
          <span className="eyebrow">Theme Control Center</span>
          <h2>مكتبة الثيمات الـ18</h2>
        </div>
        <span className={`theme-mode-badge ${mode}`}>
          <Sparkles size={13} />
          {mode === 'auto' ? 'الوضع التلقائي' : 'الوضع اليدوي'}
        </span>
      </div>

      <p>
        كل الثيمات الأساسية وثيمات المناسبات في مكتبة واحدة. الثيم المحدد هنا هو نفسه الذي يظهر للزوار؛ اختر
        «تفعيل للجميع» لنشره عبر Firestore.
      </p>

      {/* Active Theme Spotlight */}
      <div className="active-theme-banner">
        <div className="active-theme-banner-info">
          <div
            className="active-theme-swatch"
            style={{
              background: `linear-gradient(135deg, ${activePalette.bg} 0%, ${activePalette.panel} 58%, ${activePalette.accent} 100%)`,
              color: activePalette.text,
            }}
            aria-hidden="true"
          >
            {seasonalById[activeMeta.id]?.mark || '✦'}
          </div>
          <div>
            <strong>
              الثيم النشط للزوار: {activeMeta.label}{' '}
              <small lang="en" style={{ display: 'inline', fontWeight: 500 }}>
                ({activeMeta.english})
              </small>
            </strong>
            <small>{activeMeta.description}</small>
          </div>
        </div>
        <button
          type="button"
          className="secondary"
          onClick={() => void save(autoNow, 'auto')}
        >
          تفعيل الوضع التلقائي · {seasonalById[autoNow]?.label || 'Signature'}
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="theme-filter-bar">
        <div className="theme-filter-pills" role="group" aria-label="تصفية الثيمات">
          {(
            [
              ['all', `الكل (${ALL_THEMES.length})`],
              ['basic', 'أساسية (3)'],
              ['occasion', `مناسبات (${SEASONAL_THEMES.length})`],
              ['dark', 'داكنة'],
              ['light', 'فاتحة'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="theme-filter-pill"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="theme-search-wrap">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="ابحث عن ثيم..."
            aria-label="ابحث عن ثيم"
          />
        </div>
      </div>

      {/* Library Grid */}
      <div className="theme-library">
        {filteredThemes.length ? (
          filteredThemes.map((item) => {
            const active = selectedTheme === item.id;
            const palette = getThemePalette(item.id);
            const luminance = getThemeLuminanceMode(item.id);
            return (
              <article
                className={`theme-library-card theme-${item.id}${active ? ' is-active-theme' : ''}`}
                key={item.id}
              >
                <ThemeMiniPreview themeId={item.id} />
                <div className="theme-card-badges">
                  <span className={`theme-kind-badge ${item.category}`}>
                    {item.category === 'basic' ? 'أساسي' : 'مناسبة'}
                  </span>
                  <span className="theme-tone-badge">
                    {luminance === 'light' ? 'فاتح' : 'داكن'}
                  </span>
                  {active && (
                    <span className="theme-current-badge">
                      {mode === 'auto' ? 'المفعّل حاليًا' : 'مفعّل للجميع'}
                    </span>
                  )}
                  <span className="theme-palette-dots" aria-hidden="true">
                    <i style={{ background: palette.bg }} />
                    <i style={{ background: palette.accent }} />
                    <i style={{ background: palette.mid }} />
                  </span>
                </div>
                <h3>
                  <span>{item.label}</span>
                  <small lang="en">{item.english}</small>
                </h3>
                <p>{item.description}</p>
                <div className="theme-card-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setPreview(item.id)}
                  >
                    <Eye size={14} /> معاينة
                  </button>
                  <button
                    type="button"
                    className="cta"
                    onClick={() => void save(item.id, 'manual')}
                    disabled={active && mode === 'manual'}
                  >
                    {active && mode === 'manual' ? (
                      <>
                        <Check size={14} /> مفعّل للجميع
                      </>
                    ) : (
                      'تفعيل للجميع'
                    )}
                  </button>
                </div>
              </article>
            );
          })
        ) : (
          <p className="admin-empty" style={{ gridColumn: '1 / -1' }}>
            لا توجد ثيمات مطابقة للبحث أو التصفية الحالية.
          </p>
        )}
      </div>

      {/* 15-Occasion Schedule Editor */}
      <div className="schedule-editor">
        <h3>جدولة المناسبات الـ15 — توقيت بغداد</h3>
        <p>
          اختَر بداية ونهاية وأولوية من 0 إلى 100 لكل مناسبة. تواريخ رمضان والعيدين تقديرية هجرية قابلة للتحديث
          اليدوي بعد إعلان الرؤية؛ المناسبات الميلادية لها تقويم تلقائي سنوي. «Disabled» يعني عدم وجود تخصيص
          يدوي، وقد يظل الثيم ضمن التلقائي الموسمي.
        </p>
        <div className="schedule-grid">
          {SEASONAL_THEMES.map((item) => {
            const value = eventSchedules[item.id] || {
              start: '',
              end: '',
              priority: defaultSchedulePriority(item.id),
              calendar: 'gregorian' as const,
            };
            const status = scheduleStatus(item.id);
            const update = (patch: Partial<ThemeScheduleInput>) =>
              setEventSchedules((current) => ({ ...current, [item.id]: { ...value, ...patch } }));
            return (
              <fieldset key={item.id}>
                <legend>
                  <span>{item.label}</span>
                  <span className={`schedule-status ${status.state}`}>{status.label}</span>
                </legend>
                <label>
                  البداية
                  <input
                    type="date"
                    value={value.start}
                    onChange={(event) => update({ start: event.target.value })}
                  />
                </label>
                <label>
                  النهاية
                  <input
                    type="date"
                    value={value.end}
                    onChange={(event) => update({ end: event.target.value })}
                  />
                </label>
                <label>
                  الأولوية (0–100)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={value.priority}
                    onChange={(event) => update({ priority: Number(event.target.value) })}
                  />
                </label>
                <label>
                  مصدر التاريخ
                  <select
                    value={value.calendar}
                    onChange={(event) =>
                      update({ calendar: event.target.value as ThemeScheduleInput['calendar'] })
                    }
                  >
                    <option value="gregorian">ميلادي</option>
                    <option value="hijri">هجري · تأكيد يدوي</option>
                  </select>
                </label>
                {(value.start || value.end) && (
                  <div className="schedule-card-footer">
                    <button
                      type="button"
                      className="schedule-clear-btn"
                      onClick={() => update({ start: '', end: '' })}
                    >
                      مسح التواريخ
                    </button>
                  </div>
                )}
              </fieldset>
            );
          })}
        </div>
        <div className="theme-control-actions">
          <button type="button" className="cta" onClick={() => void save(selectedTheme, mode)}>
            حفظ ونشر الجدولة
          </button>
          <small>
            تُحسب المناسبات الميلادية حسب Asia/Baghdad؛ وعند تداخل المواعيد تكون الأولوية للحدث الأعلى أولوية
            في الجدول.
          </small>
        </div>
      </div>

      {/* Live Preview Modal */}
      {preview && previewMeta && previewPalette && (
        <div className="theme-preview-backdrop" onClick={() => setPreview(null)}>
          <div
            className={`theme-preview-panel app theme-${preview}`}
            data-seasonal={seasonalById[preview] ? 'true' : undefined}
            style={themeCssVariables(preview)}
            role="dialog"
            aria-modal="true"
            aria-label={`معاينة ${previewMeta.label}`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setPreview(null)}
              aria-label="إغلاق المعاينة"
            >
              <X size={18} />
            </button>
            <div className="theme-preview-copy">
              <span className="eyebrow">معاينة مباشرة · لا تغيّر الثيم العام</span>
              <h2>{previewMeta.label}</h2>
              <small lang="en" style={{ color: 'var(--muted)', direction: 'ltr', textAlign: 'right' }}>
                {previewMeta.english}
              </small>
              <p>{previewMeta.description}</p>
              <div className="theme-preview-swatches" aria-label="لوحة الألوان">
                <span className="theme-preview-swatch">
                  <i style={{ background: previewPalette.bg }} /> bg {previewPalette.bg}
                </span>
                <span className="theme-preview-swatch">
                  <i style={{ background: previewPalette.panel }} /> surface {previewPalette.panel}
                </span>
                <span className="theme-preview-swatch">
                  <i style={{ background: previewPalette.accent }} /> accent {previewPalette.accent}
                </span>
                <span className="theme-preview-swatch">
                  <i style={{ background: previewPalette.mid }} /> mid {previewPalette.mid}
                </span>
              </div>
              <div className="edit-form-actions" style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="cta"
                  onClick={() => {
                    void save(preview, 'manual');
                    setPreview(null);
                  }}
                >
                  تفعيل «{previewMeta.label}» للجميع
                </button>
              </div>
            </div>
            <ThemeMiniPreview themeId={preview} />
          </div>
        </div>
      )}

      {message && (
        <p role="status" className="admin-status-toast">
          {message}
        </p>
      )}
    </section>
  );
}
