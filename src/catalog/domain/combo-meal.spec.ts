import { Money } from '../../common/money.js';
import { ComboMeal } from './combo-meal.js';
import { MenuItem } from './menu-item.js';

describe('ComboMeal', () => {
  const burger = () => new MenuItem('burger', 'Burger', '', Money.ofUah(200));
  const fries = () => new MenuItem('fries', 'Fries', '', Money.ofUah(80));
  const cola = () => new MenuItem('cola', 'Cola', '', Money.ofUah(50));

  it('prices the parts with the combo discount', () => {
    const combo = new ComboMeal('lunch', 'Lunch', '', 10)
      .add(burger())
      .add(fries(), 2)
      .add(cola());

    expect(combo.fullPrice().toString()).toBe('410.00');
    expect(combo.price().toString()).toBe('369.00');
  });

  it('prices nested combos recursively', () => {
    const side = new ComboMeal('side', 'Side', '', 50).add(fries()).add(cola());
    const big = new ComboMeal('big', 'Big', '', 0).add(burger()).add(side, 2);

    expect(side.price().toString()).toBe('65.00');
    expect(big.price().toString()).toBe('330.00');
  });

  it('is available only when every part is available', () => {
    const soldOut = new MenuItem('fries', 'Fries', '', Money.ofUah(80), false);
    const combo = new ComboMeal('lunch', 'Lunch', '', 0)
      .add(burger())
      .add(soldOut);

    expect(combo.isAvailable()).toBe(false);
  });

  it('is unavailable when empty or switched off', () => {
    expect(new ComboMeal('empty', 'Empty', '', 0).isAvailable()).toBe(false);
    expect(
      new ComboMeal('off', 'Off', '', 0, false).add(burger()).isAvailable(),
    ).toBe(false);
  });

  it('rejects a combo that would contain itself', () => {
    const inner = new ComboMeal('inner', 'Inner', '', 0).add(fries());
    const outer = new ComboMeal('outer', 'Outer', '', 0).add(inner);

    expect(() => outer.add(outer)).toThrow(RangeError);
    expect(() => inner.add(outer)).toThrow(RangeError);
  });

  it('rejects invalid quantities and discounts', () => {
    const combo = new ComboMeal('lunch', 'Lunch', '', 0);

    expect(() => combo.add(burger(), 0)).toThrow(RangeError);
    expect(() => new ComboMeal('bad', 'Bad', '', 101)).toThrow(RangeError);
  });
});
