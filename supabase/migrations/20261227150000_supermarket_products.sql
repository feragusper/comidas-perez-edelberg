-- ============================================================
-- Supermarket catalog: products with photo and price, per store.
-- Shared by stage and prod (it is public store data, not family data).
-- Written only by the sync-products edge function (service role).
-- ============================================================

CREATE TABLE public.products (
  store text NOT NULL,
  product_id text NOT NULL,
  name text NOT NULL,
  category text NOT NULL DEFAULT '',
  image_url text,
  url text,
  price numeric(10, 2) NOT NULL,
  -- Price per kg / l / ud, to compare different pack sizes.
  unit_price numeric(12, 3),
  unit text CHECK (unit IN ('kg', 'l', 'ud')),
  -- Lowercase name without accents, with a leading space so '% word%' matches word starts.
  search_text text NOT NULL,
  synced_at timestamptz NOT NULL,
  PRIMARY KEY (store, product_id)
);

-- One row per store: when its last complete sync finished.
CREATE TABLE public.store_syncs (
  store text NOT NULL PRIMARY KEY,
  synced_at timestamptz NOT NULL,
  product_count integer NOT NULL
);

GRANT SELECT ON public.products, public.store_syncs TO authenticated;
GRANT ALL ON public.products, public.store_syncs TO service_role;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_syncs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allowed read products" ON public.products
  FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Allowed read store_syncs" ON public.store_syncs
  FOR SELECT TO authenticated USING (public.is_allowed_user());
