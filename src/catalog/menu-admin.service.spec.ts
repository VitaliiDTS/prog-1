import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Money } from '../common/money.js';
import type { AddDishBody } from './catalog-admin.schemas.js';
import type { CatalogEditor } from './catalog.editor.js';
import type { CatalogRepository } from './catalog.repository.js';
import { ComboMeal } from './domain/combo-meal.js';
import { MenuItem } from './domain/menu-item.js';
import { MenuAdminService } from './menu-admin.service.js';

const setUp = () => {
  const soup = new MenuItem({
    id: 'soup',
    name: 'Soup',
    price: Money.parse('95'),
  });
  const lunch = new ComboMeal({ id: 'lunch', name: 'Lunch' }).add(soup);
  const feast = new ComboMeal({ id: 'feast', name: 'Feast' }).add(lunch, 2);
  const menu = [
    { id: 'mains', name: 'Mains', components: [soup] },
    { id: 'combos', name: 'Combos', components: [lunch, feast] },
  ];
  const editor = {
    addSection: vi.fn().mockResolvedValue('new-id'),
    renameSection: vi.fn().mockResolvedValue(true),
    removeSection: vi.fn().mockResolvedValue('REMOVED'),
    restaurantOfComponent: vi.fn().mockResolvedValue('bistro'),
    addComponent: vi.fn().mockResolvedValue('new-id'),
    updateComponent: vi.fn().mockResolvedValue(undefined),
    removeComponent: vi.fn().mockResolvedValue('REMOVED'),
  };
  const catalog = {
    findRestaurantWithMenu: async (id: string) =>
      id === 'bistro' ? { menu } : null,
  };
  const service = new MenuAdminService(
    catalog as unknown as CatalogRepository,
    editor as unknown as CatalogEditor,
  );
  return { editor, service };
};

const stew: AddDishBody = {
  type: 'ITEM',
  sectionId: 'mains',
  name: 'Stew',
  description: '',
  price: Money.parse('180'),
  weightGrams: 350,
  photo: 'stew',
};

const dinner: AddDishBody = {
  type: 'COMBO',
  sectionId: 'combos',
  name: 'Dinner',
  description: '',
  discountPercent: 10,
  parts: [{ componentId: 'soup', quantity: 2 }],
  photo: null,
};

describe('MenuAdminService', () => {
  it('adds dishes and combos to a section of the restaurant', async () => {
    const { editor, service } = setUp();

    expect(await service.addDish('bistro', stew)).toBe('new-id');
    await service.addDish('bistro', dinner);

    expect(editor.addComponent).toHaveBeenNthCalledWith(1, 'bistro', stew);
    expect(editor.addComponent).toHaveBeenNthCalledWith(2, 'bistro', dinner);
  });

  it('refuses an unknown restaurant, section or part', async () => {
    const { editor, service } = setUp();

    await expect(service.addDish('nowhere', stew)).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.addSection('nowhere', 'Soups')).rejects.toThrow(
      NotFoundException,
    );
    await expect(
      service.addDish('bistro', { ...stew, sectionId: 'elsewhere' }),
    ).rejects.toThrow(UnprocessableEntityException);
    await expect(
      service.addDish('bistro', {
        ...dinner,
        parts: [{ componentId: 'dish-of-another-place', quantity: 1 }],
      }),
    ).rejects.toThrow('same restaurant');
    expect(editor.addComponent).not.toHaveBeenCalled();
    expect(editor.addSection).not.toHaveBeenCalled();
  });

  it('changes a dish and a combo', async () => {
    const { editor, service } = setUp();
    const parts = [{ componentId: 'soup', quantity: 3 }];

    await service.editDish('soup', { available: false });
    await service.editDish('lunch', { discountPercent: 15, parts });

    expect(editor.updateComponent.mock.calls).toEqual([
      ['soup', { available: false }],
      ['lunch', { discountPercent: 15, parts }],
    ]);
  });

  it('does not let a combo contain itself, even through another combo', async () => {
    const { editor, service } = setUp();

    for (const componentId of ['lunch', 'feast']) {
      await expect(
        service.editDish('lunch', { parts: [{ componentId, quantity: 1 }] }),
      ).rejects.toThrow('Lunch cannot contain itself');
    }
    expect(editor.updateComponent).not.toHaveBeenCalled();
  });

  it('keeps the price of a combo and the parts of a dish out of reach', async () => {
    const { service } = setUp();

    await expect(
      service.editDish('lunch', { price: Money.parse('10') }),
    ).rejects.toThrow(UnprocessableEntityException);
    await expect(
      service.editDish('soup', { discountPercent: 10 }),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it('answers 404 for a dish or a section that does not exist', async () => {
    const { editor, service } = setUp();
    editor.restaurantOfComponent.mockResolvedValue(null);
    editor.removeComponent.mockResolvedValue('MISSING');
    editor.renameSection.mockResolvedValue(false);
    editor.removeSection.mockResolvedValue('MISSING');

    for (const call of [
      service.editDish('ghost', { available: true }),
      service.removeDish('ghost'),
      service.renameSection('ghost', 'Soups'),
      service.removeSection('ghost'),
    ]) {
      await expect(call).rejects.toThrow(NotFoundException);
    }
  });

  it('keeps a dish that a combo includes and a section with dishes', async () => {
    const { editor, service } = setUp();
    editor.removeComponent.mockResolvedValue('IN_USE');
    editor.removeSection.mockResolvedValue('IN_USE');

    await expect(service.removeDish('soup')).rejects.toThrow(ConflictException);
    await expect(service.removeSection('mains')).rejects.toThrow(
      ConflictException,
    );
  });
});
