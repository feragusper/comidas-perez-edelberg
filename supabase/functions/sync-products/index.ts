import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { handle, type Db } from "./handler.ts";

// Server to server only (GitHub Actions and the Mac job), so no CORS headers.

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const db: Db = {
  async upsertProducts(rows) {
    const { error } = await supabase.from("products").upsert(rows, { onConflict: "store,product_id" });
    if (error) throw error;
  },
  async countSynced(store, syncedAt) {
    const { count, error } = await supabase
      .from("products")
      .select("product_id", { count: "exact", head: true })
      .eq("store", store)
      .eq("synced_at", syncedAt);
    if (error) throw error;
    return count ?? 0;
  },
  async previousCount(store) {
    const { data, error } = await supabase.from("store_syncs").select("product_count").eq("store", store).maybeSingle();
    if (error) throw error;
    return data?.product_count ?? 0;
  },
  async deleteOlder(store, syncedAt) {
    const { error } = await supabase.from("products").delete().eq("store", store).lt("synced_at", syncedAt);
    if (error) throw error;
  },
  async saveSync(store, syncedAt, count) {
    const { error } = await supabase
      .from("store_syncs")
      .upsert({ store, synced_at: syncedAt, product_count: count }, { onConflict: "store" });
    if (error) throw error;
  },
};

Deno.serve(async (req) => {
  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });
  try {
    const body = await req.json().catch(() => null);
    const result = await handle(req.headers.get("x-sync-token") ?? "", Deno.env.get("SYNC_TOKEN"), body, db);
    return reply(result.status, result.body);
  } catch (error) {
    console.error("Error in sync-products:", error);
    return reply(500, { error: "Internal error" });
  }
});
