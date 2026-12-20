import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Query,
} from '@nestjs/common';
import { type AuthUser, CurrentUser } from '../common/auth.js';
import type { RestaurantSummaryDto } from './catalog.dto.js';
import { locationQuerySchema, restaurantIdSchema } from './catalog.schemas.js';
import type { LocationQuery } from './catalog.schemas.js';
import { FavoritesService } from './favorites.service.js';

@Controller()
export class FavoriteController {
  constructor(private readonly favorites: FavoritesService) {}

  @Get('favorites')
  list(
    @CurrentUser() user: AuthUser,
    @Query({ schema: locationQuerySchema }) location: LocationQuery,
  ): Promise<RestaurantSummaryDto[]> {
    return this.favorites.list(user.id, location);
  }

  @Get('favorites/ids')
  ids(@CurrentUser() user: AuthUser): Promise<string[]> {
    return this.favorites.listIds(user.id);
  }

  @Put('restaurants/:id/favorite')
  @HttpCode(HttpStatus.NO_CONTENT)
  add(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: restaurantIdSchema }) id: string,
  ): Promise<void> {
    return this.favorites.add(user.id, id);
  }

  @Delete('restaurants/:id/favorite')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: restaurantIdSchema }) id: string,
  ): Promise<void> {
    return this.favorites.remove(user.id, id);
  }
}
