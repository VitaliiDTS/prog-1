import { standardDeliveryFee } from '../../common/delivery-fee.js';
import { COURIER_QUEUE_MINUTES } from '../../common/delivery-time.js';
import { Money } from '../../common/money.js';
import type { DeliveryType } from './delivery-type.js';
import { EXPRESS_SURCHARGE } from './ordering-settings.js';

export abstract class DeliveryOption {
  abstract readonly type: DeliveryType;

  abstract fee(roadKm: number): Money;

  abstract etaMinutes(prepMinutes: number, roadMinutes: number): number;

  needsAddress(): boolean {
    return true;
  }

  surcharge(): Money {
    return Money.ZERO;
  }
}

export class StandardDelivery extends DeliveryOption {
  readonly type = 'STANDARD';

  fee(roadKm: number): Money {
    return standardDeliveryFee(roadKm);
  }

  etaMinutes(prepMinutes: number, roadMinutes: number): number {
    return prepMinutes + roadMinutes + COURIER_QUEUE_MINUTES;
  }
}

export class ExpressDelivery extends DeliveryOption {
  readonly type = 'EXPRESS';

  fee(roadKm: number): Money {
    return standardDeliveryFee(roadKm).plus(this.surcharge());
  }

  etaMinutes(prepMinutes: number, roadMinutes: number): number {
    return prepMinutes + roadMinutes;
  }

  override surcharge(): Money {
    return EXPRESS_SURCHARGE;
  }
}

export class Pickup extends DeliveryOption {
  readonly type = 'PICKUP';

  fee(): Money {
    return Money.ZERO;
  }

  etaMinutes(prepMinutes: number): number {
    return prepMinutes;
  }

  override needsAddress(): boolean {
    return false;
  }
}

const BY_TYPE: Readonly<Record<DeliveryType, DeliveryOption>> = {
  STANDARD: new StandardDelivery(),
  EXPRESS: new ExpressDelivery(),
  PICKUP: new Pickup(),
};

export function deliveryOption(type: DeliveryType): DeliveryOption {
  return BY_TYPE[type];
}
