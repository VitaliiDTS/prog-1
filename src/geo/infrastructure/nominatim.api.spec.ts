import { NominatimApi } from './nominatim.api.js';

describe('NominatimApi', () => {
  const api = new NominatimApi('http://nominatim.test', 'Leleka/test');

  const answer = (body: unknown, ok = true) =>
    vi.fn().mockResolvedValue({
      ok,
      status: ok ? 200 : 429,
      json: () => Promise.resolve(body),
    });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('searches inside Lviv and asks for English names', async () => {
    const fetch = answer([]);
    vi.stubGlobal('fetch', fetch);

    await api.search('Shevchenka 15', 6);

    const url = String(fetch.mock.calls[0][0]);
    expect(url).toContain('q=Shevchenka+15');
    expect(url).toContain('limit=6');
    expect(url).toContain('bounded=1');
    expect(url).toContain('countrycodes=ua');
    const headers = fetch.mock.calls[0][1].headers as Record<string, string>;
    expect(headers['accept-language']).toBe('en');
    expect(headers['user-agent']).toBe('Leleka/test');
  });

  it('names a place by its street and house number', async () => {
    vi.stubGlobal(
      'fetch',
      answer([
        {
          lat: '49.8401',
          lon: '24.0268',
          name: '15',
          display_name: '15, Taras Shevchenko Street, Klepariv, Lviv, Ukraine',
          address: { road: 'Taras Shevchenko Street', house_number: '15' },
        },
      ]),
    );

    const [place] = await api.search('Shevchenka 15', 6);

    expect(place.name).toBe('Taras Shevchenko Street 15');
    expect(place.address).toBe('Klepariv, Lviv, Ukraine');
    expect(place.lat).toBeCloseTo(49.8401, 5);
    expect(place.lng).toBeCloseTo(24.0268, 5);
  });

  it('leaves out the parts that stayed in Ukrainian', async () => {
    vi.stubGlobal(
      'fetch',
      answer([
        {
          lat: '49.8367',
          lon: '24.0225',
          display_name:
            '41, Hetmana Petra Doroshenka Street, \u0426\u0443\u043b\u0430\u0434\u0437\u0435, Halytskyi District, Lviv, Ukraine',
          address: {
            road: 'Hetmana Petra Doroshenka Street',
            house_number: '41',
          },
        },
      ]),
    );

    const [place] = await api.search('Doroshenka 41', 6);

    expect(place.name).toBe('Hetmana Petra Doroshenka Street 41');
    expect(place.address).toBe('Halytskyi District, Lviv, Ukraine');
  });

  it('falls back to the name the search gives', async () => {
    vi.stubGlobal(
      'fetch',
      answer([
        {
          lat: '49.8355',
          lon: '24.0143',
          name: 'Lviv Polytechnic',
          display_name: 'Lviv Polytechnic, Bandery Street, Lviv, Ukraine',
        },
      ]),
    );

    const [place] = await api.search('polytechnic', 6);

    expect(place.name).toBe('Lviv Polytechnic');
    expect(place.address).toBe('Bandery Street, Lviv, Ukraine');
  });

  it('complains when the service refuses', async () => {
    vi.stubGlobal('fetch', answer([], false));

    await expect(api.search('anything', 6)).rejects.toThrow('429');
  });
});
