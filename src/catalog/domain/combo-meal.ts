import { Money } from '../../common/money.js';
import { MenuComponent } from './menu-component.js';

export interface ComboPart {
  readonly component: MenuComponent;
  readonly quantity: number;
}

export class ComboMeal extends MenuComponent {
  private readonly parts: ComboPart[] = [];

  constructor(
    id: string,
    name: string,
    description: string,
    readonly discountPercent: number,
    private readonly available = true,
  ) {
    super(id, name, description);
    if (
      !Number.isInteger(discountPercent) ||
      discountPercent < 0 ||
      discountPercent > 100
    ) {
      throw new RangeError(`Discount must be 0..100: ${discountPercent}`);
    }
  }

  add(component: MenuComponent, quantity = 1): this {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new RangeError(`Quantity must be a positive integer: ${quantity}`);
    }
    if (component === this || component.contains(this)) {
      throw new RangeError(`${this.name} cannot contain itself`);
    }
    this.parts.push({ component, quantity });
    return this;
  }

  contents(): readonly ComboPart[] {
    return [...this.parts];
  }

  fullPrice(): Money {
    return this.parts.reduce(
      (sum, part) => sum.plus(part.component.price().times(part.quantity)),
      Money.ZERO,
    );
  }

  price(): Money {
    const full = this.fullPrice();
    return full.minus(full.percent(this.discountPercent));
  }

  isAvailable(): boolean {
    return (
      this.available &&
      this.parts.length > 0 &&
      this.parts.every((part) => part.component.isAvailable())
    );
  }

  contains(other: MenuComponent): boolean {
    return this.parts.some(
      (part) => part.component === other || part.component.contains(other),
    );
  }
}
