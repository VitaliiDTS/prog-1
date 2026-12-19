import { minuteOfDay } from './clock.js';

describe('minuteOfDay', () => {
  it('reads the time in Kyiv in winter and in summer', () => {
    expect(minuteOfDay(new Date('2026-12-15T09:30:00Z'))).toBe(11 * 60 + 30);
    expect(minuteOfDay(new Date('2026-07-01T09:30:00Z'))).toBe(12 * 60 + 30);
  });

  it('wraps after midnight', () => {
    expect(minuteOfDay(new Date('2026-12-15T22:05:00Z'))).toBe(5);
  });
});
