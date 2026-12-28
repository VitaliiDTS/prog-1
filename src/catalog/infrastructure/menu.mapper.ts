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
  weightGrams: number | null;
  discountPercent: number;
  available: boolean;
  position: number;
  photo?: string | null;
  parts: { componentId: string; qty: number }[];
}

export interface MenuSectionRow {
  id: string;
  name: string;
  position: number;
}

export function toMenu(
  sections: readonly MenuSectionRow[],
  rows: readonly MenuComponentRow[],
): MenuSection[] {
  const rowsById = new Map(rows.map((row) => [row.id, row]));
  const mapped = new Map<string, MenuComponent>();
  const inProgress = new Set<string>();

  const toComponent = (id: string): MenuComponent => {
    const existing = mapped.get(id);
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
    const component =
      row.type === 'ITEM' ? toItem(row) : toCombo(row, toComponent);
    inProgress.delete(id);
    mapped.set(id, component);
    return component;
  };

  return [...sections].sort(byPosition).map((section) => ({
    id: section.id,
    name: section.name,
    components: rows
      .filter((row) => row.sectionId === section.id)
      .sort(byPosition)
      .map((row) => toComponent(row.id)),
  }));
}

function toItem(row: MenuComponentRow): MenuItem {
  if (row.price === null) {
    throw new Error(`Menu item ${row.name} has no price`);
  }
  return new MenuItem({
    id: row.id,
    name: row.name,
    description: row.description,
    price: Money.parse(row.price),
    weightGrams: row.weightGrams,
    available: row.available,
    photo: row.photo,
  });
}

function toCombo(
  row: MenuComponentRow,
  toComponent: (id: string) => MenuComponent,
): ComboMeal {
  const combo = new ComboMeal({
    id: row.id,
    name: row.name,
    description: row.description,
    discountPercent: row.discountPercent,
    available: row.available,
    photo: row.photo,
  });
  for (const part of row.parts) {
    combo.add(toComponent(part.componentId), part.qty);
  }
  return combo;
}

function byPosition(a: { position: number }, b: { position: number }): number {
  return a.position - b.position;
}
