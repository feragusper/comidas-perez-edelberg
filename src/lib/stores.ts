/** Supermercados con catálogo sincronizado (ver tools/supermarkets). */
export const STORES = [
  { id: "mercadona", label: "Mercadona" },
  { id: "mas", label: "Supermercados MAS" },
] as const;

export type StoreId = (typeof STORES)[number]["id"];
export type StorePrefs = Record<StoreId, boolean>;

export const storeLabel = (id: string): string => STORES.find((s) => s.id === id)?.label ?? id;

/** Lo guardado sobre los defaults: un súper nuevo arranca prendido. */
export function normalizeStorePrefs(raw: unknown): StorePrefs {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(STORES.map((s) => [s.id, r[s.id] !== false])) as StorePrefs;
}
