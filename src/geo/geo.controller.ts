import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '../common/auth.js';
import { placeSearchSchema, type PlaceSearchQuery } from './geo.schemas.js';
import type { Place } from './place.js';
import { PlacesService } from './places.service.js';

@Controller()
export class GeoController {
  constructor(private readonly places: PlacesService) {}

  @Public()
  @Get('places')
  search(
    @Query({ schema: placeSearchSchema }) query: PlaceSearchQuery,
  ): Promise<Place[]> {
    return this.places.search(query.q);
  }
}
