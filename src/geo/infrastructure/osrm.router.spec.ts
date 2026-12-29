import { GeoPoint } from '../../common/geo-point.js';
import { OsrmRouter } from './osrm.router.js';

describe('OsrmRouter', () => {
  const from = new GeoPoint(49.8355, 24.0143);
  const to = new GeoPoint(49.845, 24.03);
  const router = new OsrmRouter('http://osrm.test', 'Leleka/0.1 (test)');

  const answer = (body: unknown, ok = true) =>
    vi.fn().mockResolvedValue({
      ok,
      status: ok ? 200 : 503,
      json: () => Promise.resolve(body),
    });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks for the driving route as GeoJSON', async () => {
    const fetch = answer({
      code: 'Ok',
      routes: [
        {
          distance: 2400,
          duration: 360,
          geometry: {
            coordinates: [
              [24.0143, 49.8355],
              [24.02, 49.84],
              [24.03, 49.845],
            ],
          },
        },
      ],
    });
    vi.stubGlobal('fetch', fetch);

    const route = await router.route(from, to);

    const url = String(fetch.mock.calls[0][0]);
    expect(url).toContain('/route/v1/driving/24.0143,49.8355;24.03,49.845');
    expect(url).toContain('geometries=geojson');
    expect(url).toContain('overview=full');
    expect(fetch.mock.calls[0][1]).toMatchObject({
      headers: { 'user-agent': 'Leleka/0.1 (test)' },
    });
    expect(route.km).toBeCloseTo(2.4, 5);
    expect(route.minutes).toBeCloseTo(6, 5);
    expect(route.points).toHaveLength(3);
    expect(route.from.lat).toBeCloseTo(49.8355, 5);
  });

  it('complains when the routing server is unhappy', async () => {
    vi.stubGlobal('fetch', answer({}, false));

    await expect(router.route(from, to)).rejects.toThrow('503');
  });

  it('complains when the answer is not a route', async () => {
    vi.stubGlobal('fetch', answer({ code: 'NoRoute', routes: [] }));

    await expect(router.route(from, to)).rejects.toThrow();
  });
});
