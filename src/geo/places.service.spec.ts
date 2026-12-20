import type { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import type { Env } from '../common/env.js';
import { PlacesService } from './places.service.js';

class FixedClock extends Clock {
  now(): Date {
    return new Date('2026-12-20T12:00:00Z');
  }
}

describe('PlacesService', () => {
  const settings = {
    get: (key: keyof Env) =>
      key === 'NOMINATIM_URL' ? 'http://nominatim.test' : 'Leleka/0.1 (test)',
  } as unknown as ConfigService<Env, true>;

  const service = () => new PlacesService(settings, new FixedClock());

  const answer = (rows: unknown[]) =>
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve(rows),
    });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks nobody about a query that is too short', async () => {
    const fetch = answer([]);
    vi.stubGlobal('fetch', fetch);

    expect(await service().search('ba')).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('searches inside Lviv and names itself', async () => {
    const fetch = answer([
      {
        lat: '49.8355',
        lon: '24.0143',
        name: 'Lviv Polytechnic',
        display_name: 'Lviv Polytechnic, Bandery St 12, Lviv, Ukraine',
      },
    ]);
    vi.stubGlobal('fetch', fetch);

    const places = await service().search('Bandery');

    const [url, options] = fetch.mock.calls[0] as [URL, RequestInit];
    expect(String(url)).toContain('bounded=1');
    expect(String(url)).toContain('countrycodes=ua');
    expect(
      (options.headers as Record<string, string>)['user-agent'],
    ).toContain('Leleka');
    expect(places).toEqual([
      {
        name: 'Lviv Polytechnic',
        address: 'Bandery St 12, Lviv, Ukraine',
        lat: 49.8355,
        lng: 24.0143,
      },
    ]);
  });

  it('answers the same question from its cache', async () => {
    const fetch = answer([]);
    vi.stubGlobal('fetch', fetch);
    const places = service();

    await places.search('Bandery');
    await places.search('  BANDERY ');

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('gives no places when Nominatim is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    expect(await service().search('Bandery')).toEqual([]);
  });
});
