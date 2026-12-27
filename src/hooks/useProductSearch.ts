import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queryAlternatives, type Product } from "@/lib/productSearch";
import { aisleOf, departmentPrefixes, type Department } from "@/lib/departments";
import type { StoreId } from "@/lib/stores";

const COLUMNS = "store, product_id, name, category, image_url, url, price, unit_price, unit";
const HOUR = 60 * 60 * 1000;
/** Tope de filas por respuesta de la API. */
const ROWS = 1000;

const NO_PRODUCTS: Product[] = [];

async function fetchProducts(alternatives: string[][], stores: StoreId[]): Promise<Product[]> {
  const pages = await Promise.all(
    stores.flatMap((store) =>
      alternatives.map(async (words) => {
        let q = supabase.from("products").select(COLUMNS).eq("store", store);
        // `search_text` empieza con espacio: "% lech%" busca comienzos de palabra.
        for (const w of words) q = q.like("search_text", `% ${w}%`);
        const { data, error } = await q.order("product_id").limit(ROWS);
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
    products: result.data ?? NO_PRODUCTS,
    loading: result.isFetching || settled !== query,
    failed: result.isError,
  };
}

async function fetchDepartment(department: Department, store: StoreId): Promise<Product[]> {
  const prefixes = departmentPrefixes(department, store);
  if (prefixes.length === 0) return [];
  const filter = prefixes.map((p) => `category.like."${p}%"`).join(",");
  const out: Product[] = [];
  for (let from = 0; ; from += ROWS) {
    const { data, error } = await supabase
      .from("products")
      .select(COLUMNS)
      .eq("store", store)
      .or(filter)
      .order("product_id")
      .range(from, from + ROWS - 1);
    if (error) throw error;
    out.push(...data);
    if (data.length < ROWS) return out.filter((p) => aisleOf(p)?.department === department);
  }
}

/** Todos los productos de un pasillo en los súper dados. */
export function useDepartmentProducts(department: Department | undefined, stores: StoreId[]) {
  const result = useQuery({
    queryKey: ["department", department?.id, stores],
    queryFn: async () => (await Promise.all(stores.map((s) => fetchDepartment(department!, s)))).flat(),
    enabled: !!department && stores.length > 0,
    staleTime: HOUR,
    retry: 1,
  });
  return { products: result.data ?? NO_PRODUCTS, loading: result.isLoading, failed: result.isError };
}

/** Un producto puntual; `null` si ese súper ya no lo vende. */
export function useProduct(store: string, productId: string) {
  const result = useQuery({
    queryKey: ["product", store, productId],
    queryFn: async (): Promise<Product | null> => {
      const { data, error } = await supabase
        .from("products")
        .select(COLUMNS)
        .eq("store", store)
        .eq("product_id", productId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: HOUR,
    retry: 1,
  });
  return { product: result.data, loading: result.isLoading, failed: result.isError };
}

/** Última sincronización completa de cada súper (vacío si todavía no hubo ninguna). */
export function useStoreSyncs() {
  const { data } = useQuery({
    queryKey: ["store-syncs"],
    queryFn: async () => {
      const { data, error } = await supabase.from("store_syncs").select("store, synced_at, product_count");
      if (error) throw error;
      return Object.fromEntries(data.map((r) => [r.store, { syncedAt: new Date(r.synced_at), count: r.product_count }]));
    },
    staleTime: HOUR,
    retry: 1,
  });
  return data ?? {};
}
