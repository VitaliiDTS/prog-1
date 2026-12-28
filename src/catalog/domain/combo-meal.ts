import { Money } from '../../common/money.js';
import { MenuComponent, type MenuComponentProps } from './menu-component.js';

export interface ComboMealProps extends MenuComponentProps {
  discountPercent?: number;
}

export interface ComboPart {
  readonly component: MenuComponent;
  readonly quantity: number;
}

export class ComboMeal extends MenuComponent {
  readonly discountPercent: number;
  private readonly parts: ComboPart[] = [];

  constructor(props: ComboMealProps) {
    super(props);
    const discount = props.discountPercent ?? 0;
    if (!Number.isInteger(discount) || discount < 0 || discount > 100) {
      throw new RangeError(`Discount must be 0..100: ${discount}`);
    }
    this.discountPercent = discount;
  }

  add(component: MenuComponent, quantity = 1): this {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new RangeError(`Quantity must be a positive integer: ${quantity}`);
    }
    if (!this.canContain(component)) {
      throw new RangeError(`${this.name} cannot contain itself`);
    }
    const index = this.parts.findIndex((part) => part.component === component);
    if (index === -1) {
      this.parts.push(Object.freeze({ component, quantity }));
    } else {
      const total = this.parts[index].quantity + quantity;
      this.parts[index] = Object.freeze({ component, quantity: total });
    }
    return this;
  }

  canContain(component: MenuComponent): boolean {
    return component !== this && !component.contains(this);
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

  weightGrams(): number | null {
    let total = 0;
    for (const part of this.parts) {
      const weight = part.component.weightGrams();
      if (weight === null) {
        return null;
      }
      total += weight * part.quantity;
    }
    return this.parts.length > 0 ? total : null;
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
