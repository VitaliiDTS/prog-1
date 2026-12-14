import type { Money } from '../../common/money.js';
import { MenuComponent, type MenuComponentProps } from './menu-component.js';

export interface MenuItemProps extends MenuComponentProps {
  price: Money;
}

export class MenuItem extends MenuComponent {
  private readonly itemPrice: Money;

  constructor(props: MenuItemProps) {
    super(props);
    this.itemPrice = props.price;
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
