import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import { ChevronRight, Loader2, Search, X } from "lucide-react";
import { TopNav } from "@/components/TopNav";
import { ShopTabs } from "@/components/catalog/ShopTabs";
import { ListSummary, ProductCard, ProductGrid } from "@/components/catalog/ProductCard";
import { Input } from "@/components/ui/input";
import { useDepartmentProducts, useProductSearch, useStoreSyncs } from "@/hooks/useProductSearch";
import { useShoppingList } from "@/hooks/useShoppingList";
import { useStorePrefs } from "@/hooks/useStorePrefs";
import { DEPARTMENTS, aisleOf, departmentById } from "@/lib/departments";
import { interleaveStores, rankProducts, sortProducts, type Product, type ProductSort } from "@/lib/productSearch";
import { STORES, storeLabel, type StoreId } from "@/lib/stores";
import { cn } from "@/lib/utils";

const PAGE = 48;
const SHELF = 4;

const SORTS: { value: ProductSort; label: string }[] = [
  { value: "relevance", label: "Destacados" },
  { value: "unitPrice", label: "Más baratos por kg/L" },
  { value: "price", label: "Menor precio" },
];

const chip = (active: boolean) =>
  cn(
    "inline-flex min-h-[36px] shrink-0 items-center rounded-full border px-3 text-sm font-medium transition-colors",
    active
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
  );

const countBy = (products: Product[], key: (p: Product) => string | undefined) => {
  const out = new Map<string, number>();
  for (const p of products) {
    const k = key(p);
    if (k) out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
};

/** Catálogo de todos los súper juntos. Todo el estado vive en la URL, así "atrás" funciona. */
export default function Catalog() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const department = departmentById(params.get("pasillo"));
  const section = department?.sections.find((s) => s.id === params.get("seccion"));
  const sort = SORTS.find((s) => s.value === params.get("orden"))?.value ?? "relevance";
  const shown = Number(params.get("ver")) || PAGE;

  const { enabled, loading: prefsLoading } = useStorePrefs();
  /** Súper elegidos en el filtro; ninguno = todos. */
  const picked = params.get("super") ?? "";
  const stores = useMemo(() => enabled.filter((s) => picked.split(",").includes(s)), [enabled, picked]);
  const syncs = useStoreSyncs();
  const list = useShoppingList();

  const searching = query.trim() !== "";
  const search = useProductSearch(query, enabled);
  const browse = useDepartmentProducts(searching ? undefined : department, enabled);

  /** Link a esta misma página cambiando filtros; siempre vuelve al principio del listado. */
  const hrefWith = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    next.delete("ver");
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    return `/super/productos?${next}`;
  };

  const replaceWith = (changes: Record<string, string | undefined>) =>
    setParams(hrefWith(changes).split("?")[1], { replace: true });

  const toggleStore = (id: StoreId) => {
    const next = enabled.filter((s) => (s === id) !== stores.includes(s));
    // Todos prendidos es lo mismo que no filtrar.
    replaceWith({ super: next.length === enabled.length ? undefined : next.join(",") });
  };

  const onType = (value: string) => {
    const next = new URLSearchParams(params);
    for (const k of ["ver", "pasillo", "seccion"]) next.delete(k);
    if (value) next.set("q", value);
    else next.delete("q");
    // Una sola entrada de historial por búsqueda, no una por letra.
    setParams(next, { replace: searching });
  };

  const { settledQuery, products: found } = search;
  const inStore = useMemo(() => {
    const base = searching ? rankProducts(settledQuery, found, sort) : browse.products;
    return stores.length > 0 ? base.filter((p) => stores.some((s) => s === p.store)) : base;
  }, [searching, settledQuery, found, sort, browse.products, stores]);

  const perDepartment = useMemo(() => countBy(inStore, (p) => aisleOf(p)?.department.id), [inStore]);
  const inDepartment = useMemo(
    () => (department ? inStore.filter((p) => aisleOf(p)?.department === department) : inStore),
    [inStore, department]
  );
  const perSection = useMemo(() => countBy(inDepartment, (p) => aisleOf(p)?.section.id), [inDepartment]);
  const results = useMemo(() => {
    const filtered = section ? inDepartment.filter((p) => aisleOf(p)?.section === section) : inDepartment;
    return searching ? filtered : sortProducts(filtered, sort);
  }, [inDepartment, section, searching, sort]);

  const loading = searching ? search.loading && search.active : browse.loading;
  const failed = searching ? search.failed : browse.failed;
  const home = !searching && !department;
  const shelves = !searching && department && !section && sort === "relevance";

  const updated = enabled
    .filter((s) => syncs[s])
    .map((s) => `${storeLabel(s)} ${format(syncs[s].syncedAt, "dd/MM")}`)
    .join(" · ");

  const message =
    prefsLoading ? null
    : enabled.length === 0 ? (
      <>Todos los súper están apagados. Prendé alguno en <Link to="/ajustes" className="underline">Ajustes</Link>.</>
    ) : home ? null
    : failed ? "No se pudieron cargar los productos. Probá de nuevo en un rato."
    : searching && !search.active ? "Escribí al menos 3 letras."
    : results.length > 0 ? null
    : loading ? "Buscando productos…"
    : searching ? "No encontré productos con ese nombre."
    : "Todavía no hay productos en este pasillo.";

  const departments = searching ? DEPARTMENTS.filter((d) => perDepartment.has(d.id) || d === department) : DEPARTMENTS;
  const sections = department?.sections.filter((s) => perSection.has(s.id) || s === section) ?? [];

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <ShopTabs />
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-8">
        <h1 className="sr-only">Productos</h1>
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => onType(e.target.value)}
            placeholder="Leche, tomate, pan rallado…"
            aria-label="Buscar productos"
            className="h-12 rounded-xl bg-card pl-11 pr-11 text-base"
          />
          {query && (
            <button
              onClick={() => onType("")}
              aria-label="Borrar búsqueda"
              className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />}
            </button>
          )}
        </div>
        {updated && <p className="mt-2 text-xs text-muted-foreground">Precios actualizados: {updated}</p>}

        {home && !message && (
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {DEPARTMENTS.map((d) => (
              <li key={d.id}>
                <Link
                  to={hrefWith({ pasillo: d.id })}
                  className="flex h-full min-h-[72px] items-center gap-3 rounded-xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/5"
                >
                  <span className="text-3xl leading-none" aria-hidden>{d.emoji}</span>
                  <span className="text-sm font-medium leading-snug text-foreground">{d.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {!home && (
          <div className="mt-5 gap-8 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]">
            <nav aria-label="Pasillos" className="hidden lg:block">
              <ul className="sticky top-16 space-y-0.5">
                <li>
                  <Link
                    to={hrefWith({ pasillo: undefined, seccion: undefined })}
                    className={cn("block rounded-lg px-3 py-2 text-sm hover:bg-muted", !department ? "font-semibold text-foreground" : "text-muted-foreground")}
                  >
                    {searching ? "Todos los resultados" : "Todos los pasillos"}
                  </Link>
                </li>
                {departments.map((d) => (
                  <li key={d.id}>
                    <Link
                      to={hrefWith({ pasillo: d.id, seccion: undefined })}
                      aria-current={d === department ? "true" : undefined}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted",
                        d === department ? "bg-muted font-semibold text-foreground" : "text-muted-foreground"
                      )}
                    >
                      <span aria-hidden>{d.emoji}</span>
                      <span className="flex-1">{d.label}</span>
                      {searching && !department && <span className="text-xs tabular-nums">{perDepartment.get(d.id)}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <main className="min-w-0">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to={hrefWith(section ? { seccion: undefined } : { pasillo: undefined })}
                    className={cn("text-xs text-muted-foreground hover:underline", !department && "hidden", !section && "lg:hidden")}
                  >
                    ← {section ? department?.label : searching ? "Todos los resultados" : "Todos los pasillos"}
                  </Link>
                  <h2 className="text-xl font-semibold tracking-tight text-foreground">
                    {section?.label ?? department?.label ?? `“${query.trim()}”`}
                  </h2>
                </div>
                {results.length > 0 && (
                  <span className="shrink-0 text-xs text-muted-foreground">{results.length} productos</span>
                )}
              </div>

              {/* En pantallas chicas los pasillos de una búsqueda van como filtros; en grandes, al costado. */}
              {searching && !department && departments.length > 1 && (
                <ChipRow label="Pasillos" className="lg:hidden">
                  {departments.map((d) => (
                    <Link key={d.id} to={hrefWith({ pasillo: d.id })} className={chip(false)}>
                      {d.emoji} {d.label}
                    </Link>
                  ))}
                </ChipRow>
              )}
              {department && sections.length > 1 && (
                <ChipRow label="Secciones">
                  <Link to={hrefWith({ seccion: undefined })} className={chip(!section)}>Todo</Link>
                  {sections.map((s) => (
                    <Link key={s.id} to={hrefWith({ seccion: s.id })} className={chip(s === section)}>{s.label}</Link>
                  ))}
                </ChipRow>
              )}

              <div className="mb-4 flex flex-wrap items-center gap-2">
                {enabled.length > 1 && (
                  <div role="group" aria-label="Filtrar por supermercado" className="flex flex-wrap gap-2">
                    {STORES.filter((s) => enabled.includes(s.id)).map((s) => {
                      const active = stores.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          onClick={() => toggleStore(s.id)}
                          aria-pressed={active}
                          aria-label={s.label}
                          title={s.label}
                          className={cn(
                            "grid h-11 min-w-[4.5rem] place-items-center rounded-xl border-2 bg-white px-3 transition",
                            active ? "border-primary" : "border-border hover:border-primary/40",
                            stores.length > 0 && !active && "opacity-50 hover:opacity-100"
                          )}
                        >
                          <img src={s.logo} alt="" className="max-h-7 max-w-[6rem] object-contain" />
                        </button>
                      );
                    })}
                  </div>
                )}
                <select
                  value={sort}
                  onChange={(e) => replaceWith({ orden: e.target.value })}
                  aria-label="Orden"
                  className="h-11 rounded-xl border border-border bg-card px-3 text-sm text-foreground"
                >
                  {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>

              {message ? (
                <p className="py-16 text-center text-sm text-muted-foreground">{message}</p>
              ) : shelves ? (
                <div className="space-y-8">
                  {sections.map((s) => {
                    const items = interleaveStores(inDepartment.filter((p) => aisleOf(p)?.section === s));
                    return (
                      <section key={s.id} aria-label={s.label}>
                        <div className="mb-3 flex items-baseline justify-between gap-3">
                          <h3 className="text-base font-semibold text-foreground">{s.label}</h3>
                          {items.length > SHELF && (
                            <Link to={hrefWith({ seccion: s.id })} className="inline-flex shrink-0 items-center py-1 text-sm font-medium text-primary hover:underline">
                              Ver {items.length} <ChevronRight size={14} />
                            </Link>
                          )}
                        </div>
                        <ProductGrid>
                          {items.slice(0, SHELF).map((p) => <ProductCard key={`${p.store}:${p.product_id}`} product={p} list={list} />)}
                        </ProductGrid>
                      </section>
                    );
                  })}
                </div>
              ) : (
                <>
                  <ProductGrid>
                    {results.slice(0, shown).map((p) => <ProductCard key={`${p.store}:${p.product_id}`} product={p} list={list} />)}
                  </ProductGrid>
                  {results.length > shown && (
                    <button
                      onClick={() => {
                        const next = new URLSearchParams(params);
                        next.set("ver", String(shown + PAGE));
                        setParams(next, { replace: true, preventScrollReset: true });
                      }}
                      className="mt-5 h-11 w-full rounded-xl border border-border bg-card text-sm font-medium text-foreground hover:bg-muted"
                    >
                      Ver más ({results.length - shown})
                    </button>
                  )}
                </>
              )}
            </main>
          </div>
        )}
        {home && message && <p className="py-16 text-center text-sm text-muted-foreground">{message}</p>}
      </div>
      <ListSummary list={list} />
    </div>
  );
}

function ChipRow({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <nav aria-label={label} className={cn("-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0", className)}>
      {children}
    </nav>
  );
}
