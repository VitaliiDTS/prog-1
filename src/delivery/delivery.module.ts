import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { Clock, SystemClock } from '../common/clock.js';
import { EventsModule } from '../events/events.module.js';
import { GeoModule } from '../geo/geo.module.js';
import { OrderingModule } from '../ordering/ordering.module.js';
import { CourierStream } from './courier-stream.js';
import { DeliveryController } from './delivery.controller.js';
import { DeliveryService } from './delivery.service.js';

@Module({
  imports: [EventsModule, GeoModule, CatalogModule, OrderingModule],
  controllers: [DeliveryController],
  providers: [
    DeliveryService,
    CourierStream,
    { provide: Clock, useClass: SystemClock },
  ],
})
export class DeliveryModule {}
