import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Money } from '../common/money.js';
import type { AddRestaurantBody } from './catalog-admin.schemas.js';
import { CatalogAdminService } from './catalog-admin.service.js';
import type { CatalogEditor } from './catalog.editor.js';
import type { CatalogRepository } from './catalog.repository.js';

const bistro: AddRestaurantBody = {
  name: 'Bistro',
  description: '',
  address: 'Rynok Square 1',
  lat: 49.8419,
  lng: 24.0315,
  cuisines: ['pizza'],
  priceLevel: 2,
  minOrder: Money.parse('150'),
  deliveryRadiusKm: 4.5,
  avgPrepMinutes: 25,
  opensAt: '09:30',
  closesAt: '22:00',
  photo: null,
};

const setUp = () => {
  const editor = {
    addRestaurant: vi.fn().mockResolvedValue('new-id'),
    updateRestaurant: vi.fn().mockResolvedValue(true),
    removeRestaurant: vi.fn().mockResolvedValue('REMOVED'),
  };
  const catalog = {
    findCuisines: async () => [{ id: '1', name: 'Pizza', slug: 'pizza' }],
  };
  const service = new CatalogAdminService(
    catalog as unknown as CatalogRepository,
    editor as unknown as CatalogEditor,
  );
  return { editor, service };
};

describe('CatalogAdminService', () => {
  it('adds a restaurant with its hours in minutes', async () => {
    const { editor, service } = setUp();

    expect(await service.addRestaurant(bistro)).toBe('new-id');
    const [draft] = editor.addRestaurant.mock.calls[0];
    expect(draft).toMatchObject({
      name: 'Bistro',
      opensMinute: 570,
      closesMinute: 1320,
    });
    expect(draft).not.toHaveProperty('opensAt');
  });

  it('refuses a cuisine that does not exist', async () => {
    const { editor, service } = setUp();
    const cuisines = ['pizza', 'martian'];

    await expect(
      service.addRestaurant({ ...bistro, cuisines }),
    ).rejects.toThrow(UnprocessableEntityException);
    await expect(service.editRestaurant('id', { cuisines })).rejects.toThrow(
      'martian',
    );
    expect(editor.addRestaurant).not.toHaveBeenCalled();
    expect(editor.updateRestaurant).not.toHaveBeenCalled();
  });

  it('answers 404 when the restaurant to change does not exist', async () => {
    const { editor, service } = setUp();
    editor.updateRestaurant.mockResolvedValue(false);
    editor.removeRestaurant.mockResolvedValue('MISSING');

    await expect(
      service.editRestaurant('id', { isOpen: true }),
    ).rejects.toThrow(NotFoundException);
    await expect(service.removeRestaurant('id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('keeps a restaurant that has orders', async () => {
    const { editor, service } = setUp();
    editor.removeRestaurant.mockResolvedValue('IN_USE');

    await expect(service.removeRestaurant('id')).rejects.toThrow(
      ConflictException,
    );
  });
});
