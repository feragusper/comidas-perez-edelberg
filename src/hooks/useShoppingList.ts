import { useEffect, useState } from "react";
import { currentWeekKey } from "@/lib/env";
import type { Product } from "@/lib/productSearch";

const HAVE_KEY = "shopping_list_v2";
const MANUAL_KEY = "shopping_manual_v1";

/** Algo sumado a mano a la lista (no viene de una comida planificada). */
export interface ManualItem {
  id: string;
  name: string;
  emoji: string;
  /** Producto elegido en el catálogo, con el precio que tenía al agregarlo. */
  product?: Product;
  /** Solo para productos; sin valor es 1. */
  quantity?: number;
}

export const productItemId = (p: Product) => `product:${p.store}:${p.product_id}`;

/** Lo guardado en este dispositivo para la semana en curso; lo de otra semana se descarta. */
function load<T>(key: string, field: string, weekKey: string, fallback: T): T {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "null");
    if (parsed?.weekKey === weekKey) return parsed[field] ?? fallback;
  } catch { /* estado corrupto: se arranca de cero */ }
  return fallback;
}

/** Lista del súper de esta semana: lo agregado a mano y las marcas de "ya tengo". */
export function useShoppingList() {
  const weekKey = currentWeekKey();
  const [have, setHave] = useState(() => load<Record<string, boolean>>(HAVE_KEY, "have", weekKey, {}));
  const [manual, setManual] = useState(() => load<ManualItem[]>(MANUAL_KEY, "items", weekKey, []));

  useEffect(() => {
    localStorage.setItem(HAVE_KEY, JSON.stringify({ weekKey, have }));
  }, [have, weekKey]);
  useEffect(() => {
    localStorage.setItem(MANUAL_KEY, JSON.stringify({ weekKey, items: manual }));
  }, [manual, weekKey]);

  /** Suma lo que no estaba. Lo re-agregado se destilda para que vuelva a los faltantes. */
  const addItems = (items: ManualItem[]) => {
    setManual((prev) => {
      const existing = new Set(prev.map((m) => m.id));
      return [...prev, ...items.filter((i) => !existing.has(i.id))];
    });
    setHave((prev) => {
      const next = { ...prev };
      for (const i of items) delete next[i.id];
      return next;
    });
  };

  const removeItem = (id: string) => setManual((prev) => prev.filter((m) => m.id !== id));

  /** Cantidad 0 = quitar de la lista. */
  const setQuantity = (id: string, quantity: number) =>
    quantity < 1
      ? removeItem(id)
      : setManual((prev) => prev.map((m) => (m.id === id ? { ...m, quantity } : m)));

  /** Unidades de un producto que faltan comprar. Uno ya tachado cuenta como 0. */
  const productQuantity = (p: Product) => {
    const id = productItemId(p);
    const item = have[id] ? undefined : manual.find((m) => m.id === id);
    return item ? item.quantity ?? 1 : 0;
  };

  const setProductQuantity = (p: Product, quantity: number) => {
    const id = productItemId(p);
    if (quantity > 0 && productQuantity(p) === 0) {
      removeItem(id);
      addItems([{ id, name: p.name, emoji: "🛒", product: p, quantity }]);
    } else {
      setQuantity(id, quantity);
    }
  };

  return { have, setHave, manual, addItems, removeItem, setQuantity, productQuantity, setProductQuantity };
}

export type ShoppingList = ReturnType<typeof useShoppingList>;
