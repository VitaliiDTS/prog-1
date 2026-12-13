import type { MenuComponent } from './menu-component.js';

export interface MenuSection {
  readonly id: string;
  readonly name: string;
  readonly components: readonly MenuComponent[];
}
