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
    address: z
      .object({
        road: z.string().optional(),
        house_number: z.string().optional(),
      })
      .optional(),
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
    url.searchParams.set('addressdetails', '1');
    const response = await fetch(url, {
      headers: { 'user-agent': this.userAgent, 'accept-language': 'en' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Nominatim answered ${response.status}`);
    }
    return answerSchema.parse(await response.json()).map(toPlace);
  }
}

function isLatin(part: string): boolean {
  return /^[\u0020-\u024f]*$/.test(part);
}

function toPlace(row: z.infer<typeof answerSchema>[number]): Place {
  const parts = row.display_name.split(',').map((part) => part.trim());
  const road = row.address?.road;
  const number = row.address?.house_number;
  const street =
    road === undefined
      ? undefined
      : number === undefined
        ? road
        : `${road} ${number}`;
  const name =
    street ?? (row.name !== undefined && row.name !== '' ? row.name : parts[0]);
  const rest = parts.filter(
    (part) =>
      part !== number && part !== road && part !== name && isLatin(part),
  );
  return {
    name,
    address: rest.slice(0, 3).join(', '),
    lat: row.lat,
    lng: row.lon,
  };
}
