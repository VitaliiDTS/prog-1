import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { Roles } from '../common/auth.js';
import { CatalogAdminService } from './catalog-admin.service.js';
import {
  addDishSchema,
  addRestaurantSchema,
  editDishSchema,
  editRestaurantSchema,
  idSchema,
  sectionSchema,
} from './catalog-admin.schemas.js';
import type {
  AddDishBody,
  AddRestaurantBody,
  EditDishBody,
  EditRestaurantBody,
  SectionBody,
} from './catalog-admin.schemas.js';
import type { CreatedDto } from './catalog.dto.js';
import { MenuAdminService } from './menu-admin.service.js';

@Roles('admin')
@Controller('admin')
export class AdminCatalogController {
  constructor(
    private readonly restaurants: CatalogAdminService,
    private readonly menu: MenuAdminService,
  ) {}

  @Post('restaurants')
  async addRestaurant(
    @Body({ schema: addRestaurantSchema }) body: AddRestaurantBody,
  ): Promise<CreatedDto> {
    return { id: await this.restaurants.addRestaurant(body) };
  }

  @Patch('restaurants/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  editRestaurant(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: editRestaurantSchema }) body: EditRestaurantBody,
  ): Promise<void> {
    return this.restaurants.editRestaurant(id, body);
  }

  @Delete('restaurants/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeRestaurant(
    @Param('id', { schema: idSchema }) id: string,
  ): Promise<void> {
    return this.restaurants.removeRestaurant(id);
  }

  @Post('restaurants/:id/sections')
  async addSection(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: sectionSchema }) body: SectionBody,
  ): Promise<CreatedDto> {
    return { id: await this.menu.addSection(id, body.name) };
  }

  @Patch('sections/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  renameSection(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: sectionSchema }) body: SectionBody,
  ): Promise<void> {
    return this.menu.renameSection(id, body.name);
  }

  @Delete('sections/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeSection(@Param('id', { schema: idSchema }) id: string): Promise<void> {
    return this.menu.removeSection(id);
  }

  @Post('restaurants/:id/dishes')
  async addDish(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: addDishSchema }) body: AddDishBody,
  ): Promise<CreatedDto> {
    return { id: await this.menu.addDish(id, body) };
  }

  @Patch('dishes/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  editDish(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: editDishSchema }) body: EditDishBody,
  ): Promise<void> {
    return this.menu.editDish(id, body);
  }

  @Delete('dishes/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeDish(@Param('id', { schema: idSchema }) id: string): Promise<void> {
    return this.menu.removeDish(id);
  }
}
