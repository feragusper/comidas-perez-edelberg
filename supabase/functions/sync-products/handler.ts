// Request handling for sync-products, kept free of Deno APIs so it can be tested with vitest.

export const STORES = ["mercadona", "mas", "aldi"];
const MAX_BATCH = 500;
/** A sync smaller than this share of the previous one is treated as a broken read. */
const MIN_SHARE = 0.5;

export interface ProductRow {
  store: string;
  product_id: string;
  name: string;
  category: string;
  image_url: string | null;
  url: string | null;
  price: number;
  unit_price: number | null;
  unit: string | null;
  search_text: string;
  synced_at: string;
}

export interface Db {
  upsertProducts(rows: ProductRow[]): Promise<void>;
  countSynced(store: string, syncedAt: string): Promise<number>;
  previousCount(store: string): Promise<number>;
  deleteOlder(store: string, syncedAt: string): Promise<void>;
  saveSync(store: string, syncedAt: string, count: number): Promise<void>;
}

export interface Result {
  status: number;
  body: Record<string, unknown>;
}

const fail = (status: number, error: string): Result => ({ status, body: { error } });

/** Compares without leaking, through timing, how many characters matched. */
export function sameToken(given: string, expected: string): boolean {
  let diff = given.length ^ expected.length;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i % (expected.length || 1));
  return diff === 0;
}

const text = (v: unknown, max: number): string | null =>
  typeof v === "string" && v.trim() !== "" && v.length <= max ? v.trim() : null;
const https = (v: unknown): string | null => (typeof v === "string" && /^https:\/\/\S{1,1000}$/.test(v) ? v : null);

function toRow(raw: unknown, store: string, syncedAt: string): ProductRow | null {
  const p = (raw ?? {}) as Record<string, unknown>;
  const id = text(p.id, 64);
  const name = text(p.name, 300);
  const price = p.price;
  if (!id || !name || typeof price !== "number" || !(price > 0 && price < 100000)) return null;
  const up = p.unitPrice as { price?: unknown; unit?: unknown } | null | undefined;
  const hasUnit = typeof up?.price === "number" && up.price > 0 && up.price < 1e8 && ["kg", "l", "ud"].includes(up.unit as string);
  const normalized = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  return {
    store,
    product_id: id,
    name,
    category: text(p.category, 300) ?? "",
    image_url: https(p.image),
    url: https(p.url),
    price,
    unit_price: hasUnit ? (up!.price as number) : null,
    unit: hasUnit ? (up!.unit as string) : null,
    search_text: ` ${normalized}`,
    synced_at: syncedAt,
  };
}

/**
 * Two actions, both safe to repeat:
 * - `products`: upserts a batch stamped with the run's `syncedAt`.
 * - `finish`: once every batch is in, drops products the run did not see.
 */
export async function handle(token: string, expectedToken: string | undefined, body: unknown, db: Db): Promise<Result> {
  if (!expectedToken) return fail(503, "SYNC_TOKEN is not configured");
  if (!sameToken(token, expectedToken)) return fail(401, "Unauthorized");

  const b = (body ?? {}) as Record<string, unknown>;
  const store = b.store as string;
  if (!STORES.includes(store)) return fail(400, "Unknown store");
  const time = typeof b.syncedAt === "string" ? Date.parse(b.syncedAt) : NaN;
  if (Number.isNaN(time) || time > Date.now() + 5 * 60_000) return fail(400, "Invalid syncedAt");
  const syncedAt = new Date(time).toISOString();

  if (b.action === "products") {
    if (!Array.isArray(b.products) || b.products.length === 0 || b.products.length > MAX_BATCH) {
      return fail(400, `products must have 1 to ${MAX_BATCH} items`);
    }
    // Postgres rejects an upsert that touches the same row twice.
    const rows = new Map<string, ProductRow>();
    for (const raw of b.products) {
      const row = toRow(raw, store, syncedAt);
      if (row) rows.set(row.product_id, row);
    }
    if (rows.size > 0) await db.upsertProducts([...rows.values()]);
    return { status: 200, body: { saved: rows.size, skipped: b.products.length - rows.size } };
  }

  if (b.action === "finish") {
    const count = await db.countSynced(store, syncedAt);
    const previous = await db.previousCount(store);
    if (count === 0 || count < previous * MIN_SHARE) {
      return fail(409, `Only ${count} products (previous sync had ${previous}): nothing deleted`);
    }
    await db.deleteOlder(store, syncedAt);
    await db.saveSync(store, syncedAt, count);
    return { status: 200, body: { count } };
  }

  return fail(400, "Unknown action");
}
