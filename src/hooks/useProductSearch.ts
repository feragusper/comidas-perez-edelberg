import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { queryAlternatives, type Product } from "@/lib/productSearch";
import type { StoreId } from "@/lib/stores";

// Las tablas del catálogo todavía no están en los tipos generados por Lovable.
const db = supabase as unknown as SupabaseClient;

const COLUMNS = "store, product_id, name, category, image_url, url, price, unit_price, unit";
const HOUR = 60 * 60 * 1000;

async function fetchProducts(alternatives: string[][], stores: StoreId[]): Promise<Product[]> {
  const pages = await Promise.all(
    stores.flatMap((store) =>
      alternatives.map(async (words) => {
        let q = db.from("products").select(COLUMNS).eq("store", store);
        // `search_text` empieza con espacio: "% lech%" busca comienzos de palabra.
        for (const w of words) q = q.like("search_text", `% ${w}%`);
        const { data, error } = await q.order("product_id").limit(1000);
        if (error) throw error;
        return data as Product[];
      })
    )
  );
  return [...new Map(pages.flat().map((p) => [`${p.store}:${p.product_id}`, p])).values()];
}

/** Productos que coinciden con la búsqueda en los súper dados, sin ordenar. */
export function useProductSearch(query: string, stores: StoreId[]) {
  const [settled, setSettled] = useState(query);
  useEffect(() => {
    const t = setTimeout(() => setSettled(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const alternatives = queryAlternatives(settled);
  const result = useQuery({
    queryKey: ["products", alternatives, stores],
    queryFn: () => fetchProducts(alternatives, stores),
    enabled: alternatives.length > 0 && stores.length > 0,
    staleTime: HOUR,
    placeholderData: keepPreviousData,
    retry: false,
  });
  return {
    settledQuery: settled,
    active: alternatives.length > 0,
    products: result.data ?? [],
    loading: result.isFetching || settled !== query,
    failed: result.isError,
  };
}

/** Última sincronización completa de cada súper (vacío si todavía no hubo ninguna). */
export function useStoreSyncs() {
  const { data } = useQuery({
    queryKey: ["store-syncs"],
    queryFn: async () => {
      const { data, error } = await db.from("store_syncs").select("store, synced_at, product_count");
      if (error) throw error;
      const rows = data as { store: string; synced_at: string; product_count: number }[];
      return Object.fromEntries(rows.map((r) => [r.store, { syncedAt: new Date(r.synced_at), count: r.product_count }]));
    },
    staleTime: HOUR,
    retry: 1,
  });
  return data ?? {};
}
