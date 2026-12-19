import { Money } from '../../common/money.js';
import { ComboMeal } from './combo-meal.js';
import { MenuItem } from './menu-item.js';

describe('ComboMeal', () => {
  const item = (id: string, price: string, available = true) =>
    new MenuItem({ id, name: id, price: Money.parse(price), available });
  const combo = (id: string, discountPercent = 0, available = true) =>
    new ComboMeal({ id, name: id, discountPercent, available });

  it('prices the parts with the combo discount', () => {
    const lunch = combo('lunch', 10)
      .add(item('burger', '200'))
      .add(item('fries', '80'), 2)
      .add(item('cola', '50'));

    expect(lunch.fullPrice().toString()).toBe('410.00');
    expect(lunch.price().toString()).toBe('369.00');
  });

  it('prices nested combos recursively', () => {
    const side = combo('side', 50)
      .add(item('fries', '80'))
      .add(item('cola', '50'));
    const big = combo('big').add(item('burger', '200')).add(side, 2);

    expect(side.price().toString()).toBe('65.00');
    expect(big.price().toString()).toBe('330.00');
  });

  it('merges repeated parts into one entry', () => {
    const fries = item('fries', '80');
    const lunch = combo('lunch').add(fries).add(fries, 2);

    expect(lunch.contents()).toHaveLength(1);
    expect(lunch.contents()[0].quantity).toBe(3);
    expect(lunch.price().toString()).toBe('240.00');
  });

  it('is available only when every part is available', () => {
    const lunch = combo('lunch')
      .add(item('burger', '200'))
      .add(item('fries', '80', false));

    expect(lunch.isAvailable()).toBe(false);
  });

  it('is unavailable when empty or switched off', () => {
    expect(combo('empty').isAvailable()).toBe(false);
    expect(
      combo('off', 0, false).add(item('burger', '200')).isAvailable(),
    ).toBe(false);
  });

  it('rejects a combo that would contain itself', () => {
    const inner = combo('inner').add(item('fries', '80'));
    const outer = combo('outer').add(inner);

    expect(() => outer.add(outer)).toThrow(RangeError);
    expect(() => inner.add(outer)).toThrow(RangeError);
  });

  it('rejects invalid quantities and discounts', () => {
    expect(() => combo('lunch').add(item('burger', '200'), 0)).toThrow(
      RangeError,
    );
    expect(() => combo('bad', 101)).toThrow(RangeError);
  });

  it('does not let callers change its parts', () => {
    const lunch = combo('lunch').add(item('fries', '80'));

    expect(Object.isFrozen(lunch.contents()[0])).toBe(true);
  });

  it('weighs nested combos as the sum of their parts', () => {
    const weighed = (id: string, weightGrams: number | null) =>
      new MenuItem({ id, name: id, price: Money.parse('10'), weightGrams });
    const side = combo('side').add(weighed('fries', 150), 2);
    const big = combo('big').add(weighed('burger', 300)).add(side);

    expect(big.weightGrams()).toBe(300 + 2 * 150);
    expect(combo('empty').weightGrams()).toBeNull();
    expect(
      combo('partly').add(weighed('sauce', null)).weightGrams(),
    ).toBeNull();
  });

  it('rejects a weight that is not a positive whole number', () => {
    expect(
      () =>
        new MenuItem({
          id: 'x',
          name: 'x',
          price: Money.parse('1'),
          weightGrams: 0,
        }),
    ).toThrow(RangeError);
  });
});
