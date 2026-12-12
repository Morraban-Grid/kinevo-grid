import { emailName, formatMinutes, humanize, weekdayLabel } from './format';

describe('format helpers', () => {
  it('formats minutes', () => {
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(60)).toBe('1h');
    expect(formatMinutes(90)).toBe('1h 30m');
  });

  it('labels weekdays in UTC', () => {
    expect(weekdayLabel('2026-12-12')).toBe('Sat');
    expect(weekdayLabel('2026-12-13')).toBe('Sun');
  });

  it('humanizes enum values', () => {
    expect(humanize('weight-loss')).toBe('Weight loss');
    expect(humanize('beginner')).toBe('Beginner');
  });

  it('extracts the name part of an email', () => {
    expect(emailName('ana.smith@example.com')).toBe('ana.smith');
  });
});
