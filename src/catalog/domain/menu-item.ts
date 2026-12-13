import type { Money } from '../../common/money.js';
import { MenuComponent } from './menu-component.js';

export class MenuItem extends MenuComponent {
  constructor(
    id: string,
    name: string,
    description: string,
    private readonly itemPrice: Money,
    private readonly available = true,
  ) {
    super(id, name, description);
  }

  price(): Money {
    return this.itemPrice;
  }

  isAvailable(): boolean {
    return this.available;
  }

  contains(): boolean {
    return false;
  }
}
