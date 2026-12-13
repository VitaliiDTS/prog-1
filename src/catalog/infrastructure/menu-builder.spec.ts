import { ComboMeal } from '../domain/combo-meal.js';
import {
  buildMenu,
  type MenuComponentRow,
  type MenuSectionRow,
} from './menu-builder.js';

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
  discountPercent: 0,
  available: true,
  position,
  parts: [],
});

describe('buildMenu', () => {
  const sections: MenuSectionRow[] = [
    { id: 'combos', name: 'Combos', position: 1 },
    { id: 'burgers', name: 'Burgers', position: 0 },
  ];

  it('orders sections and components by position', () => {
    const menu = buildMenu(sections, [
      item('cheese', '210.00', 'burgers', 1),
      item('classic', '190.00', 'burgers', 0),
    ]);

    expect(menu.map((section) => section.name)).toEqual(['Burgers', 'Combos']);
    expect(menu[0].components.map((c) => c.id)).toEqual(['classic', 'cheese']);
  });

  it('assembles combos from components outside any section', () => {
    const menu = buildMenu(sections, [
      item('classic', '190.00', 'burgers'),
      item('fries', '80.00', null),
      {
        ...item('lunch', '0', 'combos'),
        type: 'COMBO',
        price: null,
        discountPercent: 10,
        parts: [
          { componentId: 'classic', qty: 1 },
          { componentId: 'fries', qty: 2 },
        ],
      },
    ]);

    const lunch = menu[1].components[0];

    expect(lunch).toBeInstanceOf(ComboMeal);
    expect(lunch.price().toString()).toBe('315.00');
    expect(menu[0].components[0]).toBe(
      (lunch as ComboMeal).contents()[0].component,
    );
  });

  it('fails on a combo cycle instead of recursing forever', () => {
    const combo = (id: string, partId: string): MenuComponentRow => ({
      ...item(id, '0', 'combos'),
      type: 'COMBO',
      price: null,
      parts: [{ componentId: partId, qty: 1 }],
    });

    expect(() =>
      buildMenu(sections, [combo('a', 'b'), combo('b', 'a')]),
    ).toThrow('contains itself');
  });

  it('fails on an item without a price', () => {
    expect(() =>
      buildMenu(sections, [{ ...item('x', '0', 'burgers'), price: null }]),
    ).toThrow('has no price');
  });
});
