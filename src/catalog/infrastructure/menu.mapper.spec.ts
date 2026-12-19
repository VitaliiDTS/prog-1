import { ComboMeal } from '../domain/combo-meal.js';
import {
  type MenuComponentRow,
  type MenuSectionRow,
  toMenu,
} from './menu.mapper.js';

const item = (
  id: string,
  price: string,
  sectionId: string | null,
  position = 0,
): MenuComponentRow => ({
  id,
  sectionId,
  type: 'ITEM',
  name: id,
  description: '',
  price,
  weightGrams: null,
  discountPercent: 0,
  available: true,
  position,
  parts: [],
});

const combo = (
  id: string,
  parts: [string, number][],
  discountPercent = 0,
): MenuComponentRow => ({
  ...item(id, '0', 'combos'),
  type: 'COMBO',
  price: null,
  discountPercent,
  parts: parts.map(([componentId, qty]) => ({ componentId, qty })),
});

describe('toMenu', () => {
  const sections: MenuSectionRow[] = [
    { id: 'combos', name: 'Combos', position: 1 },
    { id: 'burgers', name: 'Burgers', position: 0 },
  ];

  it('orders sections and components by position', () => {
    const menu = toMenu(sections, [
      item('cheese', '210.00', 'burgers', 1),
      item('classic', '190.00', 'burgers', 0),
    ]);

    expect(menu.map((section) => section.name)).toEqual(['Burgers', 'Combos']);
    expect(menu[0].components.map((c) => c.id)).toEqual(['classic', 'cheese']);
  });

  it('assembles combos from components outside any section', () => {
    const menu = toMenu(sections, [
      item('classic', '190.00', 'burgers'),
      item('fries', '80.00', null),
      combo(
        'lunch',
        [
          ['classic', 1],
          ['fries', 2],
        ],
        10,
      ),
    ]);

    const lunch = menu[1].components[0];

    expect(lunch).toBeInstanceOf(ComboMeal);
    expect(lunch.price().toString()).toBe('315.00');
    expect(menu[0].components[0]).toBe(
      (lunch as ComboMeal).contents()[0].component,
    );
  });

  it('fails on a combo cycle instead of recursing forever', () => {
    expect(() =>
      toMenu(sections, [combo('a', [['b', 1]]), combo('b', [['a', 1]])]),
    ).toThrow('contains itself');
  });

  it('fails on a part that is not on the menu', () => {
    expect(() => toMenu(sections, [combo('a', [['ghost', 1]])])).toThrow(
      'is missing',
    );
  });

  it('fails on an item without a price', () => {
    expect(() =>
      toMenu(sections, [{ ...item('x', '0', 'burgers'), price: null }]),
    ).toThrow('has no price');
  });
});
