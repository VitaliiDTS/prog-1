import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock.js';
import { GeoController } from './geo.controller.js';
import { PlacesService } from './places.service.js';
import { Router } from './router.port.js';
import { RoutingService } from './routing.service.js';

@Module({
  controllers: [GeoController],
  providers: [
    PlacesService,
    RoutingService,
    { provide: Clock, useClass: SystemClock },
    { provide: Router, useExisting: RoutingService },
  ],
  exports: [Router],
})
export class GeoModule {}
