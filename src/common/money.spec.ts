import { Money } from './money.js';

describe('Money', () => {
  it('parses decimal strings', () => {
    expect(Money.parse('185.5').kop).toBe(18550);
    expect(Money.parse('185.05').kop).toBe(18505);
    expect(Money.parse('185').kop).toBe(18500);
    expect(Money.parse('0.5').kop).toBe(50);
  });

  it('rejects malformed amounts', () => {
    expect(() => Money.parse('1.234')).toThrow(RangeError);
    expect(() => Money.parse('-5')).toThrow(RangeError);
    expect(() => Money.parse('abc')).toThrow(RangeError);
    expect(() => Money.parse('')).toThrow(RangeError);
  });

  it('formats with two decimals', () => {
    expect(Money.ofKop(18505).toString()).toBe('185.05');
    expect(Money.ofKop(7).toString()).toBe('0.07');
  });

  it('does arithmetic in whole kopecks', () => {
    const price = Money.parse('120');

    expect(price.plus(Money.parse('30')).toString()).toBe('150.00');
    expect(price.minus(Money.parse('20')).toString()).toBe('100.00');
    expect(price.times(3).toString()).toBe('360.00');
  });

  it('rounds percentages half up to a kopeck', () => {
    expect(Money.ofKop(1005).percent(10).kop).toBe(101);
    expect(Money.ofKop(1004).percent(10).kop).toBe(100);
  });

  it('never goes below zero', () => {
    expect(() => Money.parse('10').minus(Money.parse('11'))).toThrow(
      RangeError,
    );
  });

  it('rejects fractions of a kopeck', () => {
    expect(() => Money.ofKop(1.5)).toThrow(RangeError);
    expect(() => Money.ofKop(2).times(1.5)).toThrow(RangeError);
  });
});
