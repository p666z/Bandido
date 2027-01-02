import type { CSSProperties } from 'react';

export type ThemeMode = 'dark' | 'light';

export type ThemePalette = {
  bg: string;
  panel: string;
  surfaceAlt?: string;
  surfaceElevated?: string;
  line: string;
  lineStrong?: string;
  text: string;
  muted: string;
  accent: string;
  accentStrong?: string;
  onAccent: string;
  mid: string;
  red?: string;
  green?: string;
  mode?: ThemeMode;
  radius?: string;
  radiusSm?: string;
  shadowColor?: string;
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

export const BASE_THEMES = [
  ['signature', 'Signature'],
  ['minimal', 'Minimal'],
  ['heritage', 'Heritage'],
] as const;

export const BASE_THEME_PALETTES: Record<(typeof BASE_THEMES)[number][0], ThemePalette> = {
  signature: {
    bg: '#0c0d10',
    panel: 'rgba(22, 24, 29, 0.86)',
    surfaceAlt: 'rgba(34, 37, 44, 0.72)',
    surfaceElevated: '#1d1f25',
    line: 'rgba(246, 243, 237, 0.14)',
    lineStrong: 'rgba(246, 243, 237, 0.28)',
    text: '#f6f3ed',
    muted: '#aeb2b8',
    accent: '#f5efe4',
    accentStrong: '#d9ccb6',
    onAccent: '#111216',
    mid: '#d8ccb7',
    red: '#ef5b70',
    green: '#42b87c',
    mode: 'dark',
    radius: '26px',
    radiusSm: '18px',
    shadowColor: 'rgba(0, 0, 0, 0.62)',
  },
  minimal: {
    bg: '#f5f2eb',
    panel: 'rgba(255, 253, 249, 0.92)',
    surfaceAlt: '#ebe6db',
    surfaceElevated: '#fffdf9',
    line: 'rgba(34, 45, 38, 0.12)',
    lineStrong: 'rgba(61, 90, 75, 0.28)',
    text: '#1b221e',
    muted: '#5d665f',
    accent: '#2e6b50',
    accentStrong: '#1c4734',
    onAccent: '#f9f7f2',
    mid: '#c49860',
    red: '#c84b4b',
    green: '#2e6b50',
    mode: 'light',
    radius: '26px',
    radiusSm: '18px',
    shadowColor: 'rgba(24, 34, 27, 0.14)',
  },
  heritage: {
    bg: '#0b140f',
    panel: 'rgba(18, 30, 23, 0.86)',
    surfaceAlt: 'rgba(28, 46, 35, 0.72)',
    surfaceElevated: '#15251c',
    line: 'rgba(232, 206, 148, 0.18)',
    lineStrong: 'rgba(232, 206, 148, 0.36)',
    text: '#f6f2e8',
    muted: '#b4c2b5',
    accent: '#e84f60',
    accentStrong: '#b5283a',
    onAccent: '#ffffff',
    mid: '#44b87c',
    red: '#e84f60',
    green: '#44b87c',
    mode: 'dark',
    radius: '26px',
    radiusSm: '18px',
    shadowColor: 'rgba(4, 12, 7, 0.65)',
  },
};

export const SEASONAL_THEMES: readonly SeasonalTheme[] = [
  {
    id: 'new-year',
    label: 'رأس السنة',
    english: 'New Year',
    description: 'أفق ليلي كحلي متلألئ، ذهب الشمبانيا ولمعان بداية جديدة.',
    mark: '◎',
    motifs: ['◎', '⌒', '···', '✦'],
    visual: 'celestial',
    palette: {
      bg: '#080e1f', panel: 'rgba(15, 25, 52, 0.86)', surfaceAlt: 'rgba(242, 201, 107, 0.1)', surfaceElevated: '#132044',
      line: 'rgba(242, 201, 107, 0.22)', lineStrong: 'rgba(242, 201, 107, 0.46)', text: '#fff9e8', muted: '#a9b8d4',
      accent: '#f2c96b', accentStrong: '#d99e28', onAccent: '#0a1226', mid: '#c9daf5',
      red: '#f06e7d', green: '#55c69a', mode: 'dark', radius: '26px', radiusSm: '18px',
      shadowColor: 'rgba(0, 0, 0, 0.68)',
    },
  },
  {
    id: 'winter',
    label: 'الشتاء',
    english: 'Winter Wonderland',
    description: 'ضباب بغدادي بارد، زجاج جليدي ناعم ووهج كهرماني دافئ.',
    mark: '≈',
    motifs: ['≈', '··', '◌', '⌁'],
    visual: 'ice',
    palette: {
      bg: '#0b1626', panel: 'rgba(18, 35, 58, 0.82)', surfaceAlt: 'rgba(142, 208, 240, 0.12)', surfaceElevated: '#172d49',
      line: 'rgba(148, 210, 240, 0.24)', lineStrong: 'rgba(148, 210, 240, 0.46)', text: '#f2f8fc', muted: '#b2cadb',
      accent: '#7cd0f5', accentStrong: '#3899cc', onAccent: '#0a1826', mid: '#f7c989',
      red: '#e87886', green: '#64c2ae', mode: 'dark', radius: '28px', radiusSm: '20px',
      shadowColor: 'rgba(4, 14, 28, 0.62)',
    },
  },
  {
    id: 'christmas',
    label: 'عيد الميلاد',
    english: 'Christmas',
    description: 'صنوبر ليلي فاخر، قرمزي ملكي ولمعات ذهب شامبانيا دافئة.',
    mark: '◉',
    motifs: ['◉', '✧', '◌', '⌁'],
    visual: 'ornate',
    palette: {
      bg: '#0c1f17', panel: 'rgba(18, 43, 33, 0.85)', surfaceAlt: 'rgba(224, 58, 72, 0.12)', surfaceElevated: '#163529',
      line: 'rgba(230, 197, 122, 0.22)', lineStrong: 'rgba(242, 201, 107, 0.44)', text: '#f6f8f4', muted: '#b7ccc0',
      accent: '#e03a48', accentStrong: '#9e1825', onAccent: '#ffffff', mid: '#f2c96b',
      red: '#e03a48', green: '#39a374', mode: 'dark', radius: '26px', radiusSm: '18px',
      shadowColor: 'rgba(4, 14, 10, 0.65)',
    },
  },
  {
    id: 'valentines',
    label: 'عيد الحب',
    english: "Valentine's Day",
    description: 'مخمل وردي دافئ، عنابي فاخر ولمسات ناعمة كرسالة مطوية.',
    mark: '✉',
    motifs: ['✉', '◌', '❦', '·'],
    visual: 'letterpress',
    palette: {
      bg: '#fcf2f4', panel: 'rgba(255, 250, 251, 0.92)', surfaceAlt: '#f8e3e8', surfaceElevated: '#fffafb',
      line: 'rgba(184, 48, 86, 0.16)', lineStrong: 'rgba(184, 48, 86, 0.34)', text: '#351822', muted: '#7d4d5d',
      accent: '#c22952', accentStrong: '#8e1638', onAccent: '#fff9fb', mid: '#ee88a2',
      red: '#c22952', green: '#458768', mode: 'light', radius: '28px', radiusSm: '20px',
      shadowColor: 'rgba(156, 36, 70, 0.16)',
    },
  },
  {
    id: 'spring',
    label: 'الربيع',
    english: 'Spring Bloom',
    description: 'أزهار ربيعية مشرقة، وردي الساكورا وأوراق مريمية منتعشة.',
    mark: '❧',
    motifs: ['❧', '◌', '∿', '✿'],
    visual: 'botanical',
    palette: {
      bg: '#fbf5f6', panel: 'rgba(255, 252, 253, 0.92)', surfaceAlt: '#f5e6eb', surfaceElevated: '#fffcfd',
      line: 'rgba(212, 108, 140, 0.18)', lineStrong: 'rgba(77, 143, 114, 0.34)', text: '#242d28', muted: '#69706b',
      accent: '#d45d82', accentStrong: '#b03c62', onAccent: '#ffffff', mid: '#4d8f72',
      red: '#d9527d', green: '#4d8f72', mode: 'light', radius: '28px', radiusSm: '20px',
      shadowColor: 'rgba(176, 82, 112, 0.16)',
    },
  },
  {
    id: 'nowruz',
    label: 'نوروز',
    english: 'Nowruz',
    description: 'إشراقة الاعتدال الربيعي بالزمرد الحيّ وزعفران الشمس الدافئ.',
    mark: '◇',
    motifs: ['◇', '⌒', '◌', '✿'],
    visual: 'geometric',
    palette: {
      bg: '#f4fbf5', panel: 'rgba(255, 253, 248, 0.92)', surfaceAlt: '#e4f2e6', surfaceElevated: '#fffdf8',
      line: 'rgba(20, 128, 92, 0.18)', lineStrong: 'rgba(222, 158, 38, 0.42)', text: '#163026', muted: '#4f6e60',
      accent: '#14805c', accentStrong: '#0b593e', onAccent: '#f7fffb', mid: '#e5a92e',
      red: '#d9534f', green: '#14805c', mode: 'light', radius: '26px', radiusSm: '18px',
      shadowColor: 'rgba(18, 98, 68, 0.15)',
    },
  },
  {
    id: 'ramadan',
    label: 'رمضان كريم',
    english: 'Ramadan Kareem',
    description: 'سماء مغيب نيلية ساحرة، فوانيس ذهبية ولمسات أرجوانية راقية.',
    mark: '☾',
    motifs: ['☾', '۞', '✦', '⌑'],
    visual: 'lantern',
    palette: {
      bg: '#0c102b', panel: 'rgba(20, 26, 62, 0.86)', surfaceAlt: 'rgba(235, 198, 98, 0.12)', surfaceElevated: '#1b2254',
      line: 'rgba(235, 198, 98, 0.24)', lineStrong: 'rgba(235, 198, 98, 0.48)', text: '#fff8e6', muted: '#c2c5e2',
      accent: '#f0cc69', accentStrong: '#d49d28', onAccent: '#141736', mid: '#ad94f0',
      red: '#e87d8a', green: '#58c29d', mode: 'dark', radius: '28px', radiusSm: '20px',
      shadowColor: 'rgba(6, 8, 32, 0.68)',
    },
  },
  {
    id: 'eid-fitr',
    label: 'عيد الفطر',
    english: 'Eid Al-Fitr',
    description: 'صباح عيد مشرق على دجلة بزمرد أنيق وذهب دافئ واحتفالي.',
    mark: '≋',
    motifs: ['≋', '⌒', '◌', '✦'],
    visual: 'river',
    palette: {
      bg: '#f2faf6', panel: 'rgba(255, 253, 247, 0.92)', surfaceAlt: '#e0f0e8', surfaceElevated: '#fffdf7',
      line: 'rgba(18, 94, 80, 0.16)', lineStrong: 'rgba(208, 158, 56, 0.42)', text: '#16352e', muted: '#4d6d63',
      accent: '#15705e', accentStrong: '#0d4c3f', onAccent: '#f7fffb', mid: '#d8a53d',
      red: '#d14d55', green: '#15705e', mode: 'light', radius: '28px', radiusSm: '20px',
      shadowColor: 'rgba(18, 94, 80, 0.15)',
    },
  },
  {
    id: 'eid-adha',
    label: 'عيد الأضحى',
    english: 'Eid Al-Adha',
    description: 'فخامة العاج الرملي مع أخضر الواحة والنحاس الذهبي المصقول.',
    mark: '⌒',
    motifs: ['⌒', '◌', '۞', '≋'],
    visual: 'arch',
    palette: {
      bg: '#f9f1e4', panel: 'rgba(255, 250, 241, 0.92)', surfaceAlt: '#efe1c9', surfaceElevated: '#fffaf1',
      line: 'rgba(196, 134, 52, 0.22)', lineStrong: 'rgba(22, 92, 68, 0.34)', text: '#2a2016', muted: '#6e5c48',
      accent: '#165c44', accentStrong: '#0c3d2d', onAccent: '#fffaf2', mid: '#d4943a',
      red: '#c64f3b', green: '#165c44', mode: 'light', radius: '28px', radiusSm: '20px',
      shadowColor: 'rgba(72, 48, 20, 0.16)',
    },
  },
  {
    id: 'summer',
    label: 'الصيف',
    english: 'Summer Paradise',
    description: 'بحر فيروزي متلألئ، شمس ذهبية ولمسات مرجان صيفية مبهجة.',
    mark: '◌',
    motifs: ['∿', '⌒', '◌', '▱'],
    visual: 'coastal',
    palette: {
      bg: '#fff4df', panel: 'rgba(255, 250, 240, 0.92)', surfaceAlt: '#ffe6c2', surfaceElevated: '#fffaf0',
      line: 'rgba(16, 138, 132, 0.2)', lineStrong: 'rgba(242, 114, 68, 0.4)', text: '#163838', muted: '#496e6b',
      accent: '#0e8a84', accentStrong: '#095f5b', onAccent: '#f5fffd', mid: '#f27844',
      red: '#f27844', green: '#0e8a84', mode: 'light', radius: '30px', radiusSm: '22px',
      shadowColor: 'rgba(14, 138, 132, 0.17)',
    },
  },
  {
    id: 'graduation',
    label: 'التخرج',
    english: 'Graduation Season',
    description: 'أخضر أكاديمي ملكي مع إكليل ذهبي ونحاس احتفالي رفيع.',
    mark: '✶',
    motifs: ['✶', '┄', '◌', '⌒'],
    visual: 'laurel',
    palette: {
      bg: '#0a292a', panel: 'rgba(15, 52, 54, 0.86)', surfaceAlt: 'rgba(232, 192, 92, 0.12)', surfaceElevated: '#154446',
      line: 'rgba(232, 192, 92, 0.24)', lineStrong: 'rgba(232, 192, 92, 0.48)', text: '#faf3e4', muted: '#b8d1cb',
      accent: '#f0b84b', accentStrong: '#d18d28', onAccent: '#1b1408', mid: '#ee885b',
      red: '#ee885b', green: '#4cc499', mode: 'dark', radius: '26px', radiusSm: '18px',
      shadowColor: 'rgba(3, 18, 18, 0.65)',
    },
  },
  {
    id: 'school',
    label: 'العودة للمدارس',
    english: 'Back to School',
    description: 'صفحة دفتر حديثة بحيوية الأزرق الياقوتي والكهرمان المشرق.',
    mark: '＋',
    motifs: ['▤', '／', '⌑', '✎'],
    visual: 'paper',
    palette: {
      bg: '#f4f7fc', panel: 'rgba(255, 255, 255, 0.94)', surfaceAlt: '#e6eef9', surfaceElevated: '#ffffff',
      line: 'rgba(28, 92, 168, 0.15)', lineStrong: 'rgba(242, 158, 38, 0.42)', text: '#18283e', muted: '#546880',
      accent: '#1c5ca8', accentStrong: '#123e75', onAccent: '#ffffff', mid: '#f29e26',
      red: '#e05050', green: '#29966e', mode: 'light', radius: '24px', radiusSm: '16px',
      shadowColor: 'rgba(24, 68, 128, 0.14)',
    },
  },
  {
    id: 'autumn',
    label: 'الخريف',
    english: 'Autumn Leaves',
    description: 'نحاس خريفي دافئ، كهرمان القيقب وقشدة إسبرسو مخملية.',
    mark: '❧',
    motifs: ['❧', '⌁', '◌', '❦'],
    visual: 'foliage',
    palette: {
      bg: '#faf1e6', panel: 'rgba(255, 250, 243, 0.92)', surfaceAlt: '#f0dec8', surfaceElevated: '#fffaf3',
      line: 'rgba(140, 68, 32, 0.16)', lineStrong: 'rgba(196, 83, 36, 0.34)', text: '#2f1c12', muted: '#7a5642',
      accent: '#c45324', accentStrong: '#8a3413', onAccent: '#fff9f2', mid: '#e0913c',
      red: '#c44a2a', green: '#45704d', mode: 'light', radius: '26px', radiusSm: '18px',
      shadowColor: 'rgba(92, 42, 16, 0.18)',
    },
  },
  {
    id: 'halloween',
    label: 'هالووين',
    english: 'Halloween',
    description: 'منتصف ليل بنفسجي ساحر، برتقالي اليقطين المتوهج ولمعة لافندر.',
    mark: '◉',
    motifs: ['◉', '⌁', '✦', '♧'],
    visual: 'nocturne',
    palette: {
      bg: '#0d0817', panel: 'rgba(24, 14, 42, 0.86)', surfaceAlt: 'rgba(90, 46, 138, 0.32)', surfaceElevated: '#201338',
      line: 'rgba(196, 167, 245, 0.2)', lineStrong: 'rgba(255, 138, 36, 0.44)', text: '#f6effc', muted: '#b5a3d4',
      accent: '#ff7a18', accentStrong: '#d9480f', onAccent: '#160a24', mid: '#c4a7f5',
      red: '#ff6e42', green: '#52c48c', mode: 'dark', radius: '28px', radiusSm: '20px',
      shadowColor: 'rgba(0, 0, 0, 0.72)',
    },
  },
  {
    id: 'iraqi-national',
    label: 'اليوم الوطني العراقي',
    english: 'Iraqi National Day',
    description: 'هيبة العلم العراقي بتدرجات القرمزي والزمرد والذهب السيادي.',
    mark: '≋',
    motifs: ['≋', '▰', '⌒', '✦'],
    visual: 'civic',
    palette: {
      bg: '#080e14', panel: 'rgba(16, 24, 34, 0.86)', surfaceAlt: 'rgba(242, 193, 78, 0.1)', surfaceElevated: '#162230',
      line: 'rgba(242, 193, 78, 0.22)', lineStrong: 'rgba(242, 193, 78, 0.48)', text: '#fff9ef', muted: '#cfc8bb',
      accent: '#f2c14e', accentStrong: '#cf9218', onAccent: '#1f1503', mid: '#ffffff',
      red: '#e01b32', green: '#0fa656', mode: 'dark', radius: '26px', radiusSm: '18px',
      shadowColor: 'rgba(2, 6, 12, 0.7)',
    },
  },
];

export const ALL_THEMES = [
  { id: 'signature', label: 'Signature', english: 'Signature', description: 'الهوية الأساسية الأصلية للموقع.', category: 'basic' as const },
  { id: 'minimal', label: 'Minimal', english: 'Minimal', description: 'مظهر بسيط ونظيف يركّز على المحتوى.', category: 'basic' as const },
  { id: 'heritage', label: 'Heritage', english: 'Heritage', description: 'هوية مستوحاة من ألوان وإرث العراق.', category: 'basic' as const },
  ...SEASONAL_THEMES.map((item) => ({ id: item.id, label: item.label, english: item.english, description: item.description, category: 'occasion' as const })),
];

export const seasonalById = Object.fromEntries(SEASONAL_THEMES.map((item) => [item.id, item])) as Record<string, SeasonalTheme>;
export const isValidTheme = (id: unknown): id is string => typeof id === 'string' && (BASE_THEMES.some(([base]) => base === id) || Boolean(seasonalById[id]));

export function getThemePalette(id: string): ThemePalette {
  if (seasonalById[id]) return seasonalById[id].palette;
  if (id in BASE_THEME_PALETTES) return BASE_THEME_PALETTES[id as keyof typeof BASE_THEME_PALETTES];
  return BASE_THEME_PALETTES.signature;
}

export function getThemeLuminanceMode(id: string): ThemeMode {
  return getThemePalette(id).mode || 'dark';
}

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
    if (isValidTheme(settings.officialTheme)) return settings.officialTheme;
    if (isValidTheme(settings.globalTheme)) return settings.globalTheme;
    return 'signature';
  }
  return scheduled || automaticSeasonalTheme(date);
}

export function shouldApplyPublishedTheme(previousTheme: string | null, previousUpdate: string, nextTheme: string, nextUpdate: string): boolean {
  return previousTheme === null || previousTheme !== nextTheme || Boolean(nextUpdate && previousUpdate !== nextUpdate);
}

export function themeCssVariables(id: string): CSSProperties {
  const palette = getThemePalette(id);
  return {
    '--bg': palette.bg,
    '--panel': palette.panel,
    '--surface': palette.panel,
    '--surface-alt': palette.surfaceAlt || palette.panel,
    '--surface-elevated': palette.surfaceElevated || palette.panel,
    '--line': palette.line,
    '--line-strong': palette.lineStrong || palette.line,
    '--text': palette.text,
    '--muted': palette.muted,
    '--accent': palette.accent,
    '--accent-strong': palette.accentStrong || palette.accent,
    '--on-accent': palette.onAccent,
    '--stripe-mid': palette.mid,
    '--mid': palette.mid,
    '--red': palette.red || '#e8566a',
    '--green': palette.green || '#3f9b6a',
    '--season-radius': palette.radius || '26px',
    '--control-radius': palette.radiusSm || '18px',
    '--shadow-color': palette.shadowColor || 'rgba(0, 0, 0, 0.45)',
    colorScheme: palette.mode === 'light' ? 'light' : 'dark',
  } as CSSProperties;
}
