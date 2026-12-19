import { formatTime, OpeningHours, parseTime } from './opening-hours.js';

describe('OpeningHours', () => {
  it('is open from the opening minute up to the closing minute', () => {
    const hours = OpeningHours.parse('11:00', '23:00');

    expect(hours.isOpenAt(parseTime('10:59'))).toBe(false);
    expect(hours.isOpenAt(parseTime('11:00'))).toBe(true);
    expect(hours.isOpenAt(parseTime('22:59'))).toBe(true);
    expect(hours.isOpenAt(parseTime('23:00'))).toBe(false);
  });

  it('handles hours that run past midnight', () => {
    const hours = OpeningHours.parse('18:00', '02:00');

    expect(hours.isOpenAt(parseTime('23:30'))).toBe(true);
    expect(hours.isOpenAt(parseTime('01:59'))).toBe(true);
    expect(hours.isOpenAt(parseTime('02:00'))).toBe(false);
    expect(hours.isOpenAt(parseTime('17:59'))).toBe(false);
  });

  it('treats equal times as open around the clock', () => {
    expect(OpeningHours.AROUND_THE_CLOCK.isOpenAt(parseTime('04:00'))).toBe(
      true,
    );
  });

  it('rejects impossible times', () => {
    expect(() => OpeningHours.parse('24:00', '10:00')).toThrow(RangeError);
    expect(() => OpeningHours.parse('9:00', '10:00')).toThrow(RangeError);
    expect(() => new OpeningHours(0, 1440)).toThrow(RangeError);
  });

  it('formats minutes as HH:MM', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(parseTime('09:05'))).toBe('09:05');
  });
});
