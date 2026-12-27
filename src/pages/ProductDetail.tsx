import { useEffect, useMemo } from "react";
import { Link, useNavigationType, useParams } from "react-router-dom";
import { format } from "date-fns";
import { ExternalLink } from "lucide-react";
import { TopNav } from "@/components/TopNav";
import { ShopTabs } from "@/components/catalog/ShopTabs";
import { AddToList, ListSummary, ProductCard, ProductGrid, ProductThumb, StoreBadge } from "@/components/catalog/ProductCard";
import { useDepartmentProducts, useProduct, useStoreSyncs } from "@/hooks/useProductSearch";
import { useShoppingList } from "@/hooks/useShoppingList";
import { useStorePrefs } from "@/hooks/useStorePrefs";
import { aisleOf } from "@/lib/departments";
import { formatPrice, formatUnitPrice, similarProducts, type Product } from "@/lib/productSearch";
import { storeLabel } from "@/lib/stores";

/** "18% más barato por kg", o nada si cuesta lo mismo o más. */
function savingNote(product: Product, other: Product): string | undefined {
  if (!product.unit_price || other.unit_price == null) return undefined;
  const percent = Math.round((1 - other.unit_price / product.unit_price) * 100);
  return percent > 0 ? `${percent}% más barato por ${other.unit === "l" ? "L" : other.unit}` : undefined;
}

export default function ProductDetail() {
  const { store = "", productId = "" } = useParams();
  const navigation = useNavigationType();
  useEffect(() => {
    if (navigation !== "POP") window.scrollTo(0, 0);
  }, [store, productId, navigation]);

  const list = useShoppingList();
  const syncs = useStoreSyncs();
  const { enabled } = useStorePrefs();
  const { product, loading, failed } = useProduct(store, productId);
  const aisle = product ? aisleOf(product) : null;
  const { products } = useDepartmentProducts(aisle?.department, enabled);
  const similar = useMemo(() => (product ? similarProducts(product, products) : []), [product, products]);

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <ShopTabs />
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-8">
        <nav aria-label="Ubicación" className="mb-4 flex flex-wrap gap-x-2 text-sm text-muted-foreground">
          <Link to="/super/productos" className="hover:underline">Productos</Link>
          {aisle && (
            <>
              <span aria-hidden>/</span>
              <Link to={`/super/productos?pasillo=${aisle.department.id}`} className="hover:underline">{aisle.department.label}</Link>
              <span aria-hidden>/</span>
              <Link to={`/super/productos?pasillo=${aisle.department.id}&seccion=${aisle.section.id}`} className="hover:underline">
                {aisle.section.label}
              </Link>
            </>
          )}
        </nav>

        {!product ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {loading ? "Cargando…" : failed ? "No se pudo cargar el producto. Probá de nuevo en un rato." : "Este producto ya no está en el catálogo."}
          </p>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:gap-10">
              <ProductThumb src={product.image_url} className="mx-auto aspect-square w-full max-w-sm rounded-xl border p-4" />
              <div>
                <StoreBadge store={product.store} />
                <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-tight text-foreground">{product.name}</h1>
                <p className="mt-4 text-3xl font-semibold text-foreground">{formatPrice(product.price)}</p>
                <p className="text-sm text-muted-foreground">{formatUnitPrice(product)}</p>
                <AddToList product={product} list={list} className="mt-5 h-11 w-full max-w-xs" />
                {product.url && (
                  <a
                    href={product.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline"
                  >
                    Ver en {storeLabel(product.store)} <ExternalLink size={13} />
                  </a>
                )}
                {syncs[product.store] && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Precio del {format(syncs[product.store].syncedAt, "dd/MM/yyyy")}
                  </p>
                )}
              </div>
            </div>

            {similar.length > 0 && (
              <section className="mt-10" aria-labelledby="alternativas">
                <h2 id="alternativas" className="text-lg font-semibold text-foreground">Alternativas</h2>
                <p className="mb-3 text-sm text-muted-foreground">
                  Parecidos por nombre, del más barato al más caro por {product.unit === "l" ? "litro" : product.unit === "ud" ? "unidad" : "kilo"}.
                </p>
                <ProductGrid>
                  {similar.map((p) => (
                    <ProductCard key={`${p.store}:${p.product_id}`} product={p} list={list} note={savingNote(product, p)} />
                  ))}
                </ProductGrid>
              </section>
            )}
          </>
        )}
      </main>
      <ListSummary list={list} />
    </div>
  );
}
