import type { Money } from '../../common/money.js';

export interface MenuComponentProps {
  id: string;
  name: string;
  description?: string;
  available?: boolean;
}

export abstract class MenuComponent {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  protected readonly available: boolean;

  protected constructor(props: MenuComponentProps) {
    this.id = props.id;
    this.name = props.name;
    this.description = props.description ?? '';
    this.available = props.available ?? true;
  }

  abstract price(): Money;

  abstract weightGrams(): number | null;

  abstract isAvailable(): boolean;

  abstract contains(other: MenuComponent): boolean;
}
