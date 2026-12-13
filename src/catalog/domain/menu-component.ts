import type { Money } from '../../common/money.js';

export abstract class MenuComponent {
  protected constructor(
    readonly id: string,
    readonly name: string,
    readonly description: string,
  ) {}

  abstract price(): Money;

  abstract isAvailable(): boolean;

  abstract contains(other: MenuComponent): boolean;
}
