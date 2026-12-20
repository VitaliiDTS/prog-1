import { z } from 'zod';
import type { Place } from '../place.js';

const TIMEOUT_MS = 4000;

const LVIV_VIEWBOX = '23.90,49.93,24.16,49.76';

const answerSchema = z.array(
  z.object({
    lat: z.coerce.number(),
    lon: z.coerce.number(),
    name: z.string().optional(),
    display_name: z.string(),
  }),
);

export class NominatimApi {
  constructor(
    private readonly baseUrl: string,
    private readonly userAgent: string,
  ) {}

  async search(query: string, limit: number): Promise<Place[]> {
    const url = new URL(`${this.baseUrl}/search`);
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', String(limit));
    url.searchParams.set('countrycodes', 'ua');
    url.searchParams.set('viewbox', LVIV_VIEWBOX);
    url.searchParams.set('bounded', '1');
    const response = await fetch(url, {
      headers: { 'user-agent': this.userAgent, 'accept-language': 'uk,en' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Nominatim answered ${response.status}`);
    }
    return answerSchema.parse(await response.json()).map(toPlace);
  }
}

function toPlace(row: z.infer<typeof answerSchema>[number]): Place {
  const parts = row.display_name.split(',').map((part) => part.trim());
  const name = row.name !== undefined && row.name !== '' ? row.name : parts[0];
  return {
    name,
    address: parts.slice(1, 4).join(', '),
    lat: row.lat,
    lng: row.lon,
  };
}
