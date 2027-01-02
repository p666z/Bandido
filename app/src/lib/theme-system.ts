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
    bg: '#090909',
    panel: '#121211',
    surfaceAlt: '#191917',
    surfaceElevated: '#22221f',
    line: '#f5f2ec1f',
    lineStrong: '#f5f2ec3b',
    text: '#f6f3ed',
    muted: '#a6a29a',
    accent: '#f3eee4',
    onAccent: '#0d0d0c',
    mid: '#d7cec0',
    red: '#e8566a',
    green: '#3f9b6a',
    mode: 'dark',
    radius: '18px',
    radiusSm: '12px',
    shadowColor: 'rgba(0, 0, 0, 0.58)',
  },
  minimal: {
    bg: '#f6f4ef',
    panel: '#ffffff',
    surfaceAlt: '#efece4',
    surfaceElevated: '#ffffff',
    line: '#17181518',
    lineStrong: '#17181533',
    text: '#181916',
    muted: '#5e6058',
    accent: '#165e3f',
    onAccent: '#ffffff',
    mid: '#2b2e28',
    red: '#c83e4d',
    green: '#165e3f',
    mode: 'light',
    radius: '16px',
    radiusSm: '10px',
    shadowColor: 'rgba(24, 25, 22, 0.08)',
  },
  heritage: {
    bg: '#0a120d',
    panel: '#111b15',
    surfaceAlt: '#17251c',
    surfaceElevated: '#1f3025',
    line: '#eae3d324',
    lineStrong: '#d5b9824f',
    text: '#f4f1ea',
    muted: '#acb7ac',
    accent: '#e25163',
    onAccent: '#ffffff',
    mid: '#3fa26f',
    red: '#e25163',
    green: '#3fa26f',
    mode: 'dark',
    radius: '18px',
    radiusSm: '12px',
    shadowColor: 'rgba(4, 10, 6, 0.56)',
  },
};

export const SEASONAL_THEMES: readonly SeasonalTheme[] = [
  {
    id: 'new-year',
    label: 'رأس السنة',
    english: 'New Year',
    description: 'أفق حضري هادئ، أقواس عدّ تنازلي ووهج بداية جديدة.',
    mark: '◎',
    motifs: ['◎', '⌒', '···', '✦'],
    visual: 'celestial',
    palette: {
      bg: '#0c1322', panel: '#131e33', surfaceAlt: '#192742', surfaceElevated: '#213252',
      line: '#f2b35e30', lineStrong: '#f2b35e66', text: '#fffaf0', muted: '#bcc6d6',
      accent: '#f2b35e', onAccent: '#1b140c', mid: '#f7dfa0',
      red: '#e86f6a', green: '#4fb088', mode: 'dark', radius: '6px', radiusSm: '4px',
      shadowColor: 'rgba(4, 9, 20, 0.58)',
    },
  },
  {
    id: 'winter',
    label: 'الشتاء',
    english: 'Winter Wonderland',
    description: 'ضباب ومطر خفيف وانعكاسات دافئة على أفق بغدادي بارد.',
    mark: '≈',
    motifs: ['≈', '··', '◌', '⌁'],
    visual: 'ice',
    palette: {
      bg: '#0e1826', panel: '#152436', surfaceAlt: '#1c3046', surfaceElevated: '#243c56',
      line: '#95c0d436', lineStrong: '#95c0d466', text: '#f2f6f8', muted: '#b7c8d4',
      accent: '#f2ca8f', onAccent: '#15202b', mid: '#8ec0d6',
      red: '#de7175', green: '#5da597', mode: 'dark', radius: '24px', radiusSm: '14px',
      shadowColor: 'rgba(5, 13, 24, 0.52)',
    },
  },
  {
    id: 'christmas',
    label: 'عيد الميلاد',
    english: 'Christmas',
    description: 'زجاج ليلي معاصر، أغصان خضراء ولمعات زينة دافئة.',
    mark: '◉',
    motifs: ['◉', '✧', '◌', '⌁'],
    visual: 'ornate',
    palette: {
      bg: '#0d181e', panel: '#162624', surfaceAlt: '#1e332f', surfaceElevated: '#25403b',
      line: '#e4c78536', lineStrong: '#e4c78566', text: '#f6f1e6', muted: '#c7c5b3',
      accent: '#d25444', onAccent: '#fff8f5', mid: '#e4c785',
      red: '#d25444', green: '#2e7d65', mode: 'dark', radius: '10px 24px 10px 24px', radiusSm: '10px',
      shadowColor: 'rgba(5, 16, 12, 0.55)',
    },
  },
  {
    id: 'valentines',
    label: 'عيد الحب',
    english: "Valentine's Day",
    description: 'رسالة مطوية بملمس ورقي، عنابي هادئ ولمسة وردية دافئة.',
    mark: '✉',
    motifs: ['✉', '◌', '❦', '·'],
    visual: 'letterpress',
    palette: {
      bg: '#f7f0e8', panel: '#fffaf4', surfaceAlt: '#f2e7dc', surfaceElevated: '#ffffff',
      line: '#8e263826', lineStrong: '#8e26384d', text: '#2f2322', muted: '#6b5753',
      accent: '#8e2638', onAccent: '#fff9f7', mid: '#d5817e',
      red: '#8e2638', green: '#46745a', mode: 'light', radius: '24px 24px 10px 24px', radiusSm: '12px',
      shadowColor: 'rgba(110, 32, 46, 0.11)',
    },
  },
  {
    id: 'spring',
    label: 'الربيع',
    english: 'Spring Bloom',
    description: 'براعم وأغصان رشيقة وخضرة فتية على خلفية دافئة.',
    mark: '❧',
    motifs: ['❧', '◌', '∿', '✿'],
    visual: 'botanical',
    palette: {
      bg: '#f4f1e8', panel: '#fffdf7', surfaceAlt: '#ebe8dc', surfaceElevated: '#ffffff',
      line: '#356b5526', lineStrong: '#356b554f', text: '#213128', muted: '#57695d',
      accent: '#2d644e', onAccent: '#f8fcf9', mid: '#d68272',
      red: '#c86058', green: '#2d644e', mode: 'light', radius: '22px 8px 22px 8px', radiusSm: '12px',
      shadowColor: 'rgba(34, 68, 52, 0.1)',
    },
  },
  {
    id: 'nowruz',
    label: 'نوروز',
    english: 'Nowruz',
    description: 'تجدّد الربيع وتوازن النهار والليل بخطوط نهرية وهندسة خفيفة.',
    mark: '◇',
    motifs: ['◇', '⌒', '◌', '✿'],
    visual: 'geometric',
    palette: {
      bg: '#f5f0e2', panel: '#fffdf5', surfaceAlt: '#ece5d2', surfaceElevated: '#ffffff',
      line: '#1668522b', lineStrong: '#d4a24366', text: '#1e302a', muted: '#586c63',
      accent: '#166852', onAccent: '#f7fcf9', mid: '#d4a243',
      red: '#c64c3e', green: '#166852', mode: 'light', radius: '8px', radiusSm: '6px',
      shadowColor: 'rgba(22, 68, 54, 0.1)',
    },
  },
  {
    id: 'ramadan',
    label: 'رمضان كريم',
    english: 'Ramadan Kareem',
    description: 'ضوء مغيب نيلي وظلال هندسية رفيعة ووهج ذهبي هادئ.',
    mark: '☾',
    motifs: ['☾', '۞', '✦', '⌑'],
    visual: 'lantern',
    palette: {
      bg: '#0d1128', panel: '#151b3b', surfaceAlt: '#1d254e', surfaceElevated: '#252f61',
      line: '#e5c56838', lineStrong: '#e5c5686b', text: '#fff8e6', muted: '#bfc3db',
      accent: '#e7c667', onAccent: '#141730', mid: '#a28ee0',
      red: '#e07a7a', green: '#55ab8e', mode: 'dark', radius: '10px 10px 28px 28px', radiusSm: '10px',
      shadowColor: 'rgba(6, 9, 28, 0.6)',
    },
  },
  {
    id: 'eid-fitr',
    label: 'عيد الفطر',
    english: 'Eid Al-Fitr',
    description: 'خطوط دجلة الهادئة وشبكة هندسية مبتكرة بألوان عيد دافئة.',
    mark: '≋',
    motifs: ['≋', '⌒', '◌', '✦'],
    visual: 'river',
    palette: {
      bg: '#f4efe4', panel: '#fffaf0', surfaceAlt: '#ebe3d3', surfaceElevated: '#ffffff',
      line: '#17403a28', lineStrong: '#c9a24f5e', text: '#1c3531', muted: '#556a63',
      accent: '#17403a', onAccent: '#f7fbf9', mid: '#c9a24f',
      red: '#bf4b48', green: '#17403a', mode: 'light', radius: '22px 10px 22px 10px', radiusSm: '12px',
      shadowColor: 'rgba(23, 64, 58, 0.1)',
    },
  },
  {
    id: 'eid-adha',
    label: 'عيد الأضحى',
    english: 'Eid Al-Adha',
    description: 'أقواس وظلال ضوئية بنقش هندسي هادئ وتكوين وقور.',
    mark: '⌒',
    motifs: ['⌒', '◌', '۞', '≋'],
    visual: 'arch',
    palette: {
      bg: '#f3e9d8', panel: '#fff8ec', surfaceAlt: '#e8dac4', surfaceElevated: '#fffcf4',
      line: '#b9803b38', lineStrong: '#1740354f', text: '#2a241e', muted: '#655d52',
      accent: '#174035', onAccent: '#f7faf8', mid: '#bd833d',
      red: '#b64a3e', green: '#174035', mode: 'light', radius: '18px 18px 6px 6px', radiusSm: '10px',
      shadowColor: 'rgba(42, 36, 30, 0.11)',
    },
  },
  {
    id: 'summer',
    label: 'الصيف',
    english: 'Summer Paradise',
    description: 'ظلال سعف وماء متلألئ ودفء صيفي بألوان الطين والفيروز.',
    mark: '◌',
    motifs: ['∿', '⌒', '◌', '▱'],
    visual: 'coastal',
    palette: {
      bg: '#f4dfc0', panel: '#fdf1dc', surfaceAlt: '#ebd0a6', surfaceElevated: '#fff7e8',
      line: '#1466622e', lineStrong: '#d9724554', text: '#1e3733', muted: '#4f645d',
      accent: '#136663', onAccent: '#f4fcfb', mid: '#d97245',
      red: '#d97245', green: '#136663', mode: 'light', radius: '24px', radiusSm: '14px',
      shadowColor: 'rgba(19, 102, 99, 0.12)',
    },
  },
  {
    id: 'graduation',
    label: 'التخرج',
    english: 'Graduation Season',
    description: 'أفق الإنجاز ومسارات تصعد بثبات مع لمسات احتفال رصينة.',
    mark: '✶',
    motifs: ['✶', '┄', '◌', '⌒'],
    visual: 'laurel',
    palette: {
      bg: '#0d2f2f', panel: '#143d3d', surfaceAlt: '#1a4a4a', surfaceElevated: '#215858',
      line: '#d9b95f38', lineStrong: '#d9b95f6b', text: '#f5ecdd', muted: '#bcd0c7',
      accent: '#e08256', onAccent: '#231710', mid: '#d9b95f',
      red: '#e08256', green: '#4fa385', mode: 'dark', radius: '12px 24px 12px 24px', radiusSm: '10px',
      shadowColor: 'rgba(5, 22, 22, 0.56)',
    },
  },
  {
    id: 'school',
    label: 'العودة للمدارس',
    english: 'Back to School',
    description: 'صفحة دفتر حضرية بخطوط مسطرة وبطاقات تعلم واضحة.',
    mark: '＋',
    motifs: ['▤', '／', '⌑', '✎'],
    visual: 'paper',
    palette: {
      bg: '#f6f1e6', panel: '#fffdf7', surfaceAlt: '#ece5d5', surfaceElevated: '#ffffff',
      line: '#174a5b29', lineStrong: '#e09b3266', text: '#1f2e3a', muted: '#576670',
      accent: '#174a5b', onAccent: '#f7fbfd', mid: '#e09b32',
      red: '#cb4f46', green: '#2e7d62', mode: 'light', radius: '6px', radiusSm: '4px',
      shadowColor: 'rgba(23, 74, 91, 0.1)',
    },
  },
  {
    id: 'autumn',
    label: 'الخريف',
    english: 'Autumn Leaves',
    description: 'طبقات أوراق تجريدية بألوان صدئية وذهبية وخضراء هادئة.',
    mark: '❧',
    motifs: ['❧', '⌁', '◌', '❦'],
    visual: 'foliage',
    palette: {
      bg: '#f3ece0', panel: '#fff9f0', surfaceAlt: '#e8decb', surfaceElevated: '#fffdf7',
      line: '#8e3d2c28', lineStrong: '#c76a3a54', text: '#2c3b30', muted: '#635d53',
      accent: '#8e3d2c', onAccent: '#fff8f5', mid: '#c76a3a',
      red: '#8e3d2c', green: '#3c6148', mode: 'light', radius: '20px 6px 20px 6px', radiusSm: '10px',
      shadowColor: 'rgba(92, 42, 24, 0.11)',
    },
  },
  {
    id: 'halloween',
    label: 'هالووين',
    english: 'Halloween',
    description: 'وهج فانوس خضري وضباب خريفي بلمسة بنفسجية مرحة.',
    mark: '◉',
    motifs: ['◉', '⌁', '✦', '♧'],
    visual: 'nocturne',
    palette: {
      bg: '#13141c', panel: '#1d1c26', surfaceAlt: '#252330', surfaceElevated: '#2e2c3c',
      line: '#f2a65a38', lineStrong: '#9c6f8c66', text: '#f4ede0', muted: '#c2bcb2',
      accent: '#f2a24f', onAccent: '#21170d', mid: '#9a6d8a',
      red: '#e86f4c', green: '#5b9e76', mode: 'dark', radius: '14px 26px 14px 26px', radiusSm: '12px',
      shadowColor: 'rgba(6, 5, 12, 0.62)',
    },
  },
  {
    id: 'iraqi-national',
    label: 'اليوم الوطني العراقي',
    english: 'Iraqi National Day',
    description: 'أفق مدني بغدادي وطابوق هندسي ولمسات دقيقة من ألوان العلم.',
    mark: '≋',
    motifs: ['≋', '▰', '⌒', '✦'],
    visual: 'civic',
    palette: {
      bg: '#0a0f14', panel: '#121922', surfaceAlt: '#19222d', surfaceElevated: '#202c3a',
      line: '#f2c14e2e', lineStrong: '#f2c14e61', text: '#fff8ee', muted: '#d2cabd',
      accent: '#f2c14e', onAccent: '#1f1503', mid: '#ffffff',
      red: '#ce1126', green: '#008a45', mode: 'dark', radius: '6px', radiusSm: '4px',
      shadowColor: 'rgba(3, 6, 10, 0.62)',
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
    '--on-accent': palette.onAccent,
    '--stripe-mid': palette.mid,
    '--mid': palette.mid,
    '--red': palette.red || '#e8566a',
    '--green': palette.green || '#3f9b6a',
    '--season-radius': palette.radius || '18px',
    '--control-radius': palette.radiusSm || '12px',
    '--shadow-color': palette.shadowColor || 'rgba(0, 0, 0, 0.4)',
    colorScheme: palette.mode === 'light' ? 'light' : 'dark',
  } as CSSProperties;
}
