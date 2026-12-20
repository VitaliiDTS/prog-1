import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CatalogController } from './catalog.controller.js';
import { FavoriteController } from './favorite.controller.js';
import { FavoriteRepository } from './favorite.repository.js';
import { FavoritesService } from './favorites.service.js';
import { PrismaFavoriteRepository } from './infrastructure/prisma-favorite.repository.js';
import { CatalogRepository } from './catalog.repository.js';
import { CatalogService } from './catalog.service.js';
import { PrismaCatalogRepository } from './infrastructure/prisma-catalog.repository.js';

@Module({
  imports: [PrismaModule],
  controllers: [CatalogController, FavoriteController],
  providers: [
    CatalogService,
    FavoritesService,
    { provide: FavoriteRepository, useClass: PrismaFavoriteRepository },
    { provide: Clock, useClass: SystemClock },
    { provide: CatalogRepository, useClass: PrismaCatalogRepository },
  ],
  exports: [CatalogService],
})
export class CatalogModule {}
