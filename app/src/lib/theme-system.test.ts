import { describe, expect, it } from 'vitest';
import { ALL_THEMES, activeScheduledTheme, automaticSeasonalTheme, getBaghdadDate, isValidTheme, resolveTheme, shouldApplyPublishedTheme, type ThemeSchedule } from './theme-system';

const schedule = (themeId: string, priority: number, start: string, end: string): ThemeSchedule => ({
  id: `${themeId}-${priority}`, themeId, priority, start, end, calendar: 'hijri', confirmedByAdmin: true,
});

describe('theme calendar and global resolution', () => {
  it('keeps basic and seasonal themes in one selectable catalogue', () => {
    expect(ALL_THEMES).toHaveLength(18);
    expect(ALL_THEMES.filter((theme) => theme.category === 'basic').map((theme) => theme.id)).toEqual(['signature', 'minimal', 'heritage']);
    expect(ALL_THEMES.filter((theme) => theme.category === 'occasion')).toHaveLength(15);
    for (const theme of ALL_THEMES) expect(isValidTheme(theme.id)).toBe(true);
  });

  it('uses Asia/Baghdad day rather than the browser-local calendar day', () => {
    const instant = new Date('2026-12-29T21:30:00.000Z');
    expect(getBaghdadDate(instant)).toEqual({ year: 2026, month: 12, day: 30 });
    expect(automaticSeasonalTheme(instant)).toBe('new-year');
  });

  it('recognizes the distinct Gregorian event windows in Baghdad', () => {
    expect(automaticSeasonalTheme(new Date('2026-10-03T12:00:00+03:00'))).toBe('iraqi-national');
    expect(automaticSeasonalTheme(new Date('2026-10-31T12:00:00+03:00'))).toBe('halloween');
    expect(automaticSeasonalTheme(new Date('2026-02-14T12:00:00+03:00'))).toBe('valentines');
    expect(automaticSeasonalTheme(new Date('2026-03-21T12:00:00+03:00'))).toBe('nowruz');
  });

  it('selects the highest-priority active confirmed or configured schedule', () => {
    const now = new Date('2027-03-11T12:00:00+03:00');
    const schedules = [
      schedule('ramadan', 20, '2027-03-01T00:00:00+03:00', '2027-03-30T23:59:59+03:00'),
      schedule('eid-fitr', 30, '2027-03-10T00:00:00+03:00', '2027-03-12T23:59:59+03:00'),
    ];
    expect(activeScheduledTheme(schedules, now)).toBe('eid-fitr');
    expect(resolveTheme({ mode: 'auto', schedules }, now)).toBe('eid-fitr');
  });

  it('uses the manager-published global theme in manual mode, ignoring a stale official value', () => {
    expect(resolveTheme({ mode: 'manual', globalTheme: 'halloween', officialTheme: 'ramadan' }, new Date('2027-03-11T12:00:00+03:00'))).toBe('halloween');
    expect(resolveTheme({ mode: 'manual', globalTheme: 'heritage', officialTheme: 'ramadan' })).toBe('heritage');
  });

  it('never lets an active event schedule replace a valid manual theme', () => {
    const now = new Date('2027-03-11T12:00:00+03:00');
    const schedules = [schedule('eid-fitr', 100, '2027-03-10T00:00:00+03:00', '2027-03-12T23:59:59+03:00')];
    expect(resolveTheme({ mode: 'manual', globalTheme: 'minimal', schedules }, now)).toBe('minimal');
  });

  it('does not fall back to an automatic occasion when manual theme data is invalid', () => {
    const now = new Date('2027-03-11T12:00:00+03:00');
    const schedules = [schedule('eid-fitr', 100, '2027-03-10T00:00:00+03:00', '2027-03-12T23:59:59+03:00')];
    expect(resolveTheme({ mode: 'manual', globalTheme: 'unknown-theme', schedules }, now)).toBe('signature');
  });

  it('reapplies the same theme when the manager republishes it with a fresh version', () => {
    expect(shouldApplyPublishedTheme('ramadan', 'v1', 'ramadan', 'v2')).toBe(true);
    expect(shouldApplyPublishedTheme('ramadan', 'v1', 'ramadan', 'v1')).toBe(false);
    expect(shouldApplyPublishedTheme('winter', 'v1', 'ramadan', 'v1')).toBe(true);
  });

  it('ignores malformed schedules and unrecognized event IDs', () => {
    const schedules = [
      schedule('unknown-theme', 99, '2027-01-01T00:00:00+03:00', '2027-12-31T23:59:59+03:00'),
      schedule('ramadan', 10, 'invalid', '2027-12-31T23:59:59+03:00'),
    ];
    expect(activeScheduledTheme(schedules, new Date('2027-06-01T12:00:00+03:00'))).toBeUndefined();
  });
});
