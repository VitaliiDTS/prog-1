import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
} from '@nestjs/common';
import { Roles } from '../common/auth.js';
import { CatalogAdminService } from './catalog-admin.service.js';
import {
  editDishSchema,
  editRestaurantSchema,
  restaurantIdSchema,
} from './catalog.schemas.js';
import type { EditDishBody, EditRestaurantBody } from './catalog.schemas.js';

@Roles('admin')
@Controller()
export class AdminCatalogController {
  constructor(private readonly admin: CatalogAdminService) {}

  @Patch('admin/restaurants/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  editRestaurant(
    @Param('id', { schema: restaurantIdSchema }) id: string,
    @Body({ schema: editRestaurantSchema }) body: EditRestaurantBody,
  ): Promise<void> {
    return this.admin.editRestaurant(id, body);
  }

  @Patch('admin/dishes/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  editDish(
    @Param('id', { schema: restaurantIdSchema }) id: string,
    @Body({ schema: editDishSchema }) body: EditDishBody,
  ): Promise<void> {
    return this.admin.setDishAvailable(id, body.available);
  }
}
