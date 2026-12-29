import type { ConfigService } from '@nestjs/config';
import type { Env } from '../common/env.js';
import { GeoPoint } from '../common/geo-point.js';
import { RoutingService } from './routing.service.js';

describe('RoutingService', () => {
  const from = new GeoPoint(49.8355, 24.0143);
  const to = new GeoPoint(49.845, 24.03);

  const settings = (url: string) =>
    ({
      get: (key: keyof Env) => (key === 'OSRM_URL' ? url : 'Leleka/0.1 (test)'),
    }) as unknown as ConfigService<Env, true>;

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('draws a straight line when no routing server is configured', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    const route = await new RoutingService(settings('')).route(from, to);

    expect(fetch).not.toHaveBeenCalled();
    expect(route.points).toHaveLength(2);
    expect(route.km).toBeCloseTo(from.distanceKm(to) * 1.3, 5);
  });

  it('asks the routing server when there is one', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            code: 'Ok',
            routes: [
              {
                distance: 1800,
                duration: 300,
                geometry: {
                  coordinates: [
                    [24.0143, 49.8355],
                    [24.02, 49.84],
                    [24.03, 49.845],
                  ],
                },
              },
            ],
          }),
      }),
    );

    const route = await new RoutingService(settings('http://osrm.test')).route(
      from,
      to,
    );

    expect(route.points).toHaveLength(3);
    expect(route.km).toBeCloseTo(1.8, 5);
  });

  it('falls back to the straight line when the server fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const route = await new RoutingService(settings('http://osrm.test')).route(
      from,
      to,
    );

    expect(route.points).toHaveLength(2);
    expect(route.km).toBeCloseTo(from.distanceKm(to) * 1.3, 5);
  });
});
