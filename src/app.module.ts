import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CatalogModule } from './catalog/catalog.module.js';
import { validateEnv } from './common/env.js';
import { DeliveryModule } from './delivery/delivery.module.js';
import { GeoModule } from './geo/geo.module.js';
import { HealthModule } from './health/health.module.js';
import { IdentityModule } from './identity/identity.module.js';
import { LoyaltyModule } from './loyalty/loyalty.module.js';
import { NotificationModule } from './notification/notification.module.js';
import { OrderingModule } from './ordering/ordering.module.js';
import { ReviewModule } from './review/review.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    IdentityModule,
    HealthModule,
    CatalogModule,
    GeoModule,
    LoyaltyModule,
    OrderingModule,
    NotificationModule,
    DeliveryModule,
    ReviewModule,
  ],
})
export class AppModule {}
