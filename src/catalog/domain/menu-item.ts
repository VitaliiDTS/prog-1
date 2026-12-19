import type { Money } from '../../common/money.js';
import { MenuComponent, type MenuComponentProps } from './menu-component.js';

export interface MenuItemProps extends MenuComponentProps {
  price: Money;
  weightGrams?: number | null;
}

export class MenuItem extends MenuComponent {
  private readonly itemPrice: Money;
  private readonly itemWeight: number | null;

  constructor(props: MenuItemProps) {
    super(props);
    const weight = props.weightGrams ?? null;
    if (weight !== null && (!Number.isInteger(weight) || weight <= 0)) {
      throw new RangeError(`Weight must be a positive whole number: ${weight}`);
    }
    this.itemPrice = props.price;
    this.itemWeight = weight;
  }

  price(): Money {
    return this.itemPrice;
  }

  weightGrams(): number | null {
    return this.itemWeight;
  }

  isAvailable(): boolean {
    return this.available;
  }

  contains(): boolean {
    return false;
  }
}
