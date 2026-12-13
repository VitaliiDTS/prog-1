import { Money } from '../../common/money.js';
import { ComboMeal } from '../domain/combo-meal.js';
import type { MenuComponent } from '../domain/menu-component.js';
import { MenuItem } from '../domain/menu-item.js';
import type { MenuSection } from '../domain/menu-section.js';

export interface MenuComponentRow {
  id: string;
  sectionId: string | null;
  type: 'ITEM' | 'COMBO';
  name: string;
  description: string;
  price: string | null;
  discountPercent: number;
  available: boolean;
  position: number;
  parts: { componentId: string; qty: number }[];
}

export interface MenuSectionRow {
  id: string;
  name: string;
  position: number;
}

export function buildMenu(
  sections: readonly MenuSectionRow[],
  rows: readonly MenuComponentRow[],
): MenuSection[] {
  const rowsById = new Map(rows.map((row) => [row.id, row]));
  const built = new Map<string, MenuComponent>();
  const inProgress = new Set<string>();

  const build = (id: string): MenuComponent => {
    const existing = built.get(id);
    if (existing) {
      return existing;
    }
    const row = rowsById.get(id);
    if (!row) {
      throw new Error(`Menu component ${id} is missing`);
    }
    if (inProgress.has(id)) {
      throw new Error(`Combo ${row.name} contains itself`);
    }
    inProgress.add(id);
    const component = row.type === 'ITEM' ? toItem(row) : toCombo(row, build);
    inProgress.delete(id);
    built.set(id, component);
    return component;
  };

  return [...sections].sort(byPosition).map((section) => ({
    id: section.id,
    name: section.name,
    components: rows
      .filter((row) => row.sectionId === section.id)
      .sort(byPosition)
      .map((row) => build(row.id)),
  }));
}

function toItem(row: MenuComponentRow): MenuItem {
  if (row.price === null) {
    throw new Error(`Menu item ${row.name} has no price`);
  }
  return new MenuItem(
    row.id,
    row.name,
    row.description,
    Money.parse(row.price),
    row.available,
  );
}

function toCombo(
  row: MenuComponentRow,
  build: (id: string) => MenuComponent,
): ComboMeal {
  const combo = new ComboMeal(
    row.id,
    row.name,
    row.description,
    row.discountPercent,
    row.available,
  );
  for (const part of row.parts) {
    combo.add(build(part.componentId), part.qty);
  }
  return combo;
}

function byPosition(a: { position: number }, b: { position: number }): number {
  return a.position - b.position;
}
