import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../common/auth.js';
import type {
  CuisineDto,
  RestaurantDetailDto,
  RestaurantSummaryDto,
} from './catalog.dto.js';
import {
  listRestaurantsQuerySchema,
  locationQuerySchema,
  restaurantIdSchema,
} from './catalog.schemas.js';
import type { ListRestaurantsQuery, LocationQuery } from './catalog.schemas.js';
import { CatalogService } from './catalog.service.js';

@Public()
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('cuisines')
  cuisines(): Promise<CuisineDto[]> {
    return this.catalog.listCuisines();
  }

  @Get('restaurants')
  restaurants(
    @Query({ schema: listRestaurantsQuerySchema }) query: ListRestaurantsQuery,
  ): Promise<RestaurantSummaryDto[]> {
    return this.catalog.listRestaurants(query);
  }

  @Get('restaurants/:id')
  restaurant(
    @Param('id', { schema: restaurantIdSchema }) id: string,
    @Query({ schema: locationQuerySchema }) location: LocationQuery,
  ): Promise<RestaurantDetailDto> {
    return this.catalog.getRestaurant(id, location);
  }
}
