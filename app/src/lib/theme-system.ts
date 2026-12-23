import type { CSSProperties } from 'react';
export type ThemePalette = {
  bg: string;
  panel: string;
  line: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
  mid: string;
  red?: string;
  green?: string;
};

export type SeasonalTheme = {
  id: string;
  label: string;
  english: string;
  description: string;
  mark: string;
  motifs: readonly string[];
  palette: ThemePalette;
  visual: 'celestial' | 'ice' | 'ornate' | 'letterpress' | 'botanical' | 'geometric' | 'lantern' | 'river' | 'arch' | 'coastal' | 'laurel' | 'paper' | 'foliage' | 'nocturne' | 'civic';
};

export type ThemeSchedule = {
  id: string;
  themeId: string;
  start: string;
  end: string;
  priority: number;
  calendar: 'hijri' | 'gregorian';
  confirmedByAdmin?: boolean;
};

export const BASE_THEMES = [['signature', 'Signature'], ['minimal', 'Minimal'], ['heritage', 'Heritage']] as const;

export const SEASONAL_THEMES: readonly SeasonalTheme[] = [
  { id: 'new-year', label: 'رأس السنة', english: 'New Year', description: 'أفق حضري هادئ، أقواس عدّ تنازلي ووهج بداية جديدة.', mark: '◎', motifs: ['◎', '⌒', '···', '✦'], visual: 'celestial', palette: { bg: '#101827', panel: '#1b2940', line: '#f2a65a55', text: '#fff9ef', muted: '#c0c4ca', accent: '#f2a65a', onAccent: '#241b14', mid: '#f4d58d' } },
  { id: 'winter', label: 'الشتاء', english: 'Winter Wonderland', description: 'ضباب ومطر خفيف وانعكاسات دافئة على أفق بغدادي بارد.', mark: '≈', motifs: ['≈', '··', '◌', '⌁'], visual: 'ice', palette: { bg: '#101b2d', panel: '#18293a', line: '#8fb8cc55', text: '#f4f5f1', muted: '#becad2', accent: '#f1c58a', onAccent: '#18212b', mid: '#8fb8cc' } },
  { id: 'christmas', label: 'عيد الميلاد', english: 'Christmas', description: 'زجاج ليلي معاصر، أغصان خضراء ولمعات زينة دافئة.', mark: '◉', motifs: ['◉', '✧', '◌', '⌁'], visual: 'ornate', palette: { bg: '#101b26', panel: '#1f302c', line: '#e7c98a55', text: '#f3efe5', muted: '#c6c2a8', accent: '#c64d3f', onAccent: '#fff', mid: '#1f5b4d' } },
  { id: 'valentines', label: 'عيد الحب', english: "Valentine's Day", description: 'رسالة مطوية بملمس ورقي، عنابي هادئ ولمسة وردية دافئة.', mark: '✉', motifs: ['✉', '◌', '❦', '·'], visual: 'letterpress', palette: { bg: '#f7f0e6', panel: '#fffaf4', line: '#8e263855', text: '#342e2a', muted: '#70645e', accent: '#8e2638', onAccent: '#fff', mid: '#d98982' } },
  { id: 'spring', label: 'الربيع', english: 'Spring Bloom', description: 'براعم وأغصان رشيقة وخضرة فتية على خلفية دافئة.', mark: '❧', motifs: ['❧', '◌', '∿', '✿'], visual: 'botanical', palette: { bg: '#f6f1e7', panel: '#fffcf5', line: '#6b8f7055', text: '#27352e', muted: '#627264', accent: '#356b55', onAccent: '#fff', mid: '#d88b78' } },
  { id: 'nowruz', label: 'نوروز', english: 'Nowruz', description: 'تجدّد الربيع وتوازن النهار والليل بخطوط نهرية وهندسة خفيفة.', mark: '◇', motifs: ['◇', '⌒', '◌', '✿'], visual: 'geometric', palette: { bg: '#f6f1e5', panel: '#fffdf6', line: '#176b5555', text: '#243530', muted: '#667b70', accent: '#176b55', onAccent: '#fff', mid: '#d6a84f' } },
  { id: 'ramadan', label: 'رمضان كريم', english: 'Ramadan Kareem', description: 'ضوء مغيب نيلي وظلال هندسية رفيعة ووهج ذهبي هادئ.', mark: '☾', motifs: ['☾', '۞', '✦', '⌑'], visual: 'lantern', palette: { bg: '#11152e', panel: '#1d2344', line: '#e0c57455', text: '#fff9e5', muted: '#c0c2d3', accent: '#e5c568', onAccent: '#171932', mid: '#9a86d8' } },
  { id: 'eid-fitr', label: 'عيد الفطر', english: 'Eid Al-Fitr', description: 'خطوط دجلة الهادئة وشبكة هندسية مبتكرة بألوان عيد دافئة.', mark: '≋', motifs: ['≋', '⌒', '◌', '✦'], visual: 'river', palette: { bg: '#f5f0e6', panel: '#fffaf1', line: '#173f3a55', text: '#233c38', muted: '#63756b', accent: '#173f3a', onAccent: '#fff', mid: '#d7b36a' } },
  { id: 'eid-adha', label: 'عيد الأضحى', english: 'Eid Al-Adha', description: 'أقواس وظلال ضوئية بنقش هندسي هادئ وتكوين وقور.', mark: '⌒', motifs: ['⌒', '◌', '۞', '≋'], visual: 'arch', palette: { bg: '#f4ebdd', panel: '#fff8eb', line: '#c58b4555', text: '#2e2925', muted: '#6f6a5f', accent: '#173f35', onAccent: '#fff', mid: '#c58b45' } },
  { id: 'summer', label: 'الصيف', english: 'Summer Paradise', description: 'ظلال سعف وماء متلألئ ودفء صيفي بألوان الطين والفيروز.', mark: '◌', motifs: ['∿', '⌒', '◌', '▱'], visual: 'coastal', palette: { bg: '#f2d9a6', panel: '#fbedd1', line: '#176b6855', text: '#243c37', muted: '#5f7166', accent: '#176b68', onAccent: '#fff', mid: '#d9784a' } },
  { id: 'graduation', label: 'التخرج', english: 'Graduation Season', description: 'أفق الإنجاز ومسارات تصعد بثبات مع لمسات احتفال رصينة.', mark: '✶', motifs: ['✶', '┄', '◌', '⌒'], visual: 'laurel', palette: { bg: '#123b3a', panel: '#1b4b49', line: '#d6b65c55', text: '#f4ebdd', muted: '#c1d0c7', accent: '#d97952', onAccent: '#2c211a', mid: '#d6b65c' } },
  { id: 'school', label: 'العودة للمدارس', english: 'Back to School', description: 'صفحة دفتر حضرية بخطوط مسطرة وبطاقات تعلم واضحة.', mark: '＋', motifs: ['▤', '／', '⌑', '✎'], visual: 'paper', palette: { bg: '#f7f2e8', panel: '#fffdf8', line: '#174a5b44', text: '#263541', muted: '#65727b', accent: '#174a5b', onAccent: '#fff', mid: '#e6a23c' } },
  { id: 'autumn', label: 'الخريف', english: 'Autumn Leaves', description: 'طبقات أوراق تجريدية بألوان صدئية وذهبية وخضراء هادئة.', mark: '❧', motifs: ['❧', '⌁', '◌', '❦'], visual: 'foliage', palette: { bg: '#f4eee2', panel: '#fffaF2', line: '#c79a4355', text: '#34483b', muted: '#6c675e', accent: '#8e3d2c', onAccent: '#fff', mid: '#c76a3a' } },
  { id: 'halloween', label: 'هالووين', english: 'Halloween', description: 'وهج فانوس خضري وضباب خريفي بلمسة بنفسجية مرحة.', mark: '◉', motifs: ['◉', '⌁', '✦', '♧'], visual: 'nocturne', palette: { bg: '#171922', panel: '#24232c', line: '#f2a65a55', text: '#f3ede1', muted: '#c5c0b5', accent: '#f2a65a', onAccent: '#241b14', mid: '#7a536b' } },
  { id: 'iraqi-national', label: 'اليوم الوطني العراقي', english: 'Iraqi National Day', description: 'أفق مدني بغدادي وطابوق هندسي ولمسات دقيقة من ألوان العلم.', mark: '≋', motifs: ['≋', '▰', '⌒', '✦'], visual: 'civic', palette: { bg: '#f4efe4', panel: '#fffaf0', line: '#d5a85a55', text: '#1f2724', muted: '#5c605b', accent: '#c83b32', onAccent: '#fff', mid: '#d5a85a', red: '#c83b32', green: '#2f6b4f' } },
];

export const ALL_THEMES = [
  { id: 'signature', label: 'Signature', english: 'Signature', description: 'الهوية الأساسية الأصلية للموقع.', category: 'basic' },
  { id: 'minimal', label: 'Minimal', english: 'Minimal', description: 'مظهر بسيط ونظيف يركّز على المحتوى.', category: 'basic' },
  { id: 'heritage', label: 'Heritage', english: 'Heritage', description: 'هوية مستوحاة من ألوان وإرث العراق.', category: 'basic' },
  ...SEASONAL_THEMES.map((item) => ({ id: item.id, label: item.label, english: item.english, description: item.description, category: 'occasion' as const })),
];

export const seasonalById = Object.fromEntries(SEASONAL_THEMES.map((item) => [item.id, item])) as Record<string, SeasonalTheme>;
export const isValidTheme = (id: unknown): id is string => typeof id === 'string' && (BASE_THEMES.some(([base]) => base === id) || Boolean(seasonalById[id]));

export function getBaghdadDate(date = new Date()): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Baghdad', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date);
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  return { year: part('year'), month: part('month'), day: part('day') };
}

export function automaticSeasonalTheme(date = new Date()): string {
  const { month, day } = getBaghdadDate(date);
  if ((month === 12 && day >= 30) || (month === 1 && day <= 2)) return 'new-year';
  if (month === 12 && day >= 24 && day <= 26) return 'christmas';
  if (month === 2 && day === 14) return 'valentines';
  if (month === 3 && day >= 20 && day <= 23) return 'nowruz';
  if (month === 10 && day === 3) return 'iraqi-national';
  if (month === 10 && day === 31) return 'halloween';
  if (month === 1 || month === 2) return 'winter';
  if (month >= 3 && month <= 4) return 'spring';
  if (month === 5) return 'graduation';
  if (month >= 6 && month <= 8) return month === 8 && day >= 20 ? 'school' : 'summer';
  if (month === 9) return 'school';
  if (month === 10) return 'autumn';
  if (month === 11 || (month === 12 && day < 24)) return 'autumn';
  return 'signature';
}

export function activeScheduledTheme(schedules: readonly ThemeSchedule[], date = new Date()): string | undefined {
  const now = date.getTime();
  return schedules
    .filter((item) => seasonalById[item.themeId] && Number.isFinite(Date.parse(item.start)) && Number.isFinite(Date.parse(item.end)) && Date.parse(item.start) <= now && now <= Date.parse(item.end))
    .sort((a, b) => b.priority - a.priority || Date.parse(b.start) - Date.parse(a.start))[0]?.themeId;
}

export function resolveTheme(settings: { globalTheme?: unknown; officialTheme?: unknown; mode?: unknown; schedules?: readonly ThemeSchedule[] }, date = new Date()): string {
  const scheduled = activeScheduledTheme(settings.schedules || [], date);
  if (settings.mode === 'manual') {
    if (isValidTheme(settings.globalTheme)) return settings.globalTheme;
    if (isValidTheme(settings.officialTheme)) return settings.officialTheme;
    return 'signature';
  }
  return scheduled || automaticSeasonalTheme(date);
}

export function shouldApplyPublishedTheme(previousTheme: string | null, previousUpdate: string, nextTheme: string, nextUpdate: string): boolean {
  return previousTheme === null || previousTheme !== nextTheme || Boolean(nextUpdate && previousUpdate !== nextUpdate);
}

export function themeCssVariables(id: string): CSSProperties {
  const palette = seasonalById[id]?.palette;
  if (!palette) return {};
  return {
    '--bg': palette.bg,
    '--panel': palette.panel,
    '--line': palette.line,
    '--text': palette.text,
    '--muted': palette.muted,
    '--accent': palette.accent,
    '--on-accent': palette.onAccent,
    '--stripe-mid': palette.mid,
    '--mid': palette.mid,
    '--red': palette.red || '#e8566a',
    '--green': palette.green || '#3f9b6a',
  } as CSSProperties;
}
