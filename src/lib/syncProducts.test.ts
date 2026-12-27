import { beforeEach, describe, expect, it } from "vitest";
import { handle, type Db, type ProductRow } from "../../supabase/functions/sync-products/handler";

const TOKEN = "test-token";
const T1 = "2026-12-01T00:00:00.000Z";
const T2 = "2026-12-02T00:00:00.000Z";

let rows: Map<string, ProductRow>;
let syncs: Record<string, number>;
const db: Db = {
  async upsertProducts(rs) { rs.forEach((r) => rows.set(`${r.store}:${r.product_id}`, r)); },
  async countSynced(store, at) { return [...rows.values()].filter((r) => r.store === store && r.synced_at === at).length; },
  async previousCount(store) { return syncs[store] ?? 0; },
  async deleteOlder(store, at) { for (const [k, r] of rows) if (r.store === store && r.synced_at < at) rows.delete(k); },
  async saveSync(store, _at, count) { syncs[store] = count; },
};
const call = (body: unknown, token = TOKEN) => handle(token, TOKEN, body, db);
const item = (id: string, extra = {}) => ({ id, name: `Limón ${id}`, price: 1.5, unitPrice: { price: 2, unit: "kg" }, image: "https://x/i.jpg", ...extra });
const send = (store: string, syncedAt: string, ids: string[]) =>
  call({ action: "products", store, syncedAt, products: ids.map((i) => item(i)) });

beforeEach(() => { rows = new Map(); syncs = {}; });

describe("sync-products", () => {
  it("rechaza sin token válido o sin configurar", async () => {
    expect((await call({}, "")).status).toBe(401);
    expect((await call({}, "test-tokex")).status).toBe(401);
    expect((await handle("", undefined, {}, db)).status).toBe(503);
  });

  it("valida el pedido y descarta productos rotos", async () => {
    expect((await call({ action: "products", store: "otro", syncedAt: T1, products: [item("1")] })).status).toBe(400);
    expect((await call({ action: "products", store: "mas", syncedAt: "x", products: [item("1")] })).status).toBe(400);
    const r = await call({
      action: "products", store: "mas", syncedAt: T1,
      products: [item("1"), item("1"), item("2", { price: null }), item("3", { image: "javascript:alert(1)", unitPrice: { price: 1, unit: "x" } })],
    });
    expect(r.body.saved).toBe(2);
    expect(rows.get("mas:1")).toMatchObject({ search_text: " limon 1", unit: "kg" });
    expect(rows.get("mas:3")).toMatchObject({ image_url: null, unit: null, unit_price: null });
  });

  it("al terminar borra lo que ya no está, solo de ese súper", async () => {
    await send("mas", T1, ["1", "2", "3"]);
    await send("mercadona", T1, ["9"]);
    await call({ action: "finish", store: "mas", syncedAt: T1 });
    await send("mas", T2, ["1", "2"]);
    expect((await call({ action: "finish", store: "mas", syncedAt: T2 })).status).toBe(200);
    expect([...rows.keys()].sort()).toEqual(["mas:1", "mas:2", "mercadona:9"]);
  });

  it("no borra nada si la lectura vino muy incompleta", async () => {
    await send("mas", T1, ["1", "2", "3"]);
    await call({ action: "finish", store: "mas", syncedAt: T1 });
    await send("mas", T2, ["1"]);
    expect((await call({ action: "finish", store: "mas", syncedAt: T2 })).status).toBe(409);
    expect(rows.size).toBe(3);
  });
});
