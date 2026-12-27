import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { Check, Loader2, Plus, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useProductSearch, useStoreSyncs } from "@/hooks/useProductSearch";
import { useStorePrefs } from "@/hooks/useStorePrefs";
import { formatPrice, formatUnitPrice, rankProducts, type Product, type ProductSort } from "@/lib/productSearch";
import { storeLabel } from "@/lib/stores";
import { cn } from "@/lib/utils";

const PAGE = 40;

const SORTS: { value: ProductSort; label: string }[] = [
  { value: "relevance", label: "Más parecidos" },
  { value: "unitPrice", label: "Más baratos por kg/L" },
];

export function ProductThumb({ src, className }: { src: string | null; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return <span className={cn("grid place-items-center rounded-md bg-muted text-lg", className)}>🛒</span>;
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className={cn("rounded-md bg-white object-contain", className)}
    />
  );
}

interface Props {
  initialQuery?: string;
  /** Sin esto la búsqueda es solo para comparar precios. */
  onAdd?: (product: Product) => void;
  isAdded?: (product: Product) => boolean;
  onClose: () => void;
}

/** Buscador de productos de los súper prendidos en Ajustes. */
export function ProductSearch({ initialQuery = "", onAdd, isAdded, onClose }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<ProductSort>("relevance");
  const [shown, setShown] = useState(PAGE);
  const { enabled } = useStorePrefs();
  const syncs = useStoreSyncs();
  const { settledQuery, active, products, loading, failed } = useProductSearch(query, enabled);

  const ranked = useMemo(() => rankProducts(settledQuery, products, sort), [settledQuery, products, sort]);
  useEffect(() => setShown(PAGE), [settledQuery, sort]);

  const updated = enabled
    .filter((s) => syncs[s])
    .map((s) => `${storeLabel(s)} ${format(syncs[s].syncedAt, "dd/MM")}`)
    .join(" · ");

  const message =
    enabled.length === 0 ? (
      <>Todos los súper están apagados. Prendé alguno en <Link to="/ajustes" className="underline">Ajustes</Link>.</>
    ) : failed ? (
      "No se pudieron cargar los precios. Probá de nuevo en un rato."
    ) : !active ? (
      "Escribí al menos 3 letras."
    ) : ranked.length === 0 && !loading ? (
      "No encontré productos con ese nombre."
    ) : ranked.length === 0 ? (
      "Buscando…"
    ) : null;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="top-4 translate-y-0 flex h-[85dvh] max-w-lg flex-col gap-3 p-4">
        <DialogHeader className="text-left">
          <DialogTitle>{onAdd ? "Buscar productos" : "Comparar precios"}</DialogTitle>
          <DialogDescription className="text-xs">
            {updated ? `Precios actualizados: ${updated}` : "Precios de los súper prendidos en Ajustes."}
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus={!initialQuery}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Leche, tomate, pan rallado…"
            aria-label="Buscar productos"
            className="pl-9 pr-9"
          />
          {loading && active && (
            <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>

        <div className="flex gap-2" role="group" aria-label="Orden">
          {SORTS.map((s) => (
            <button
              key={s.value}
              onClick={() => setSort(s.value)}
              aria-pressed={sort === s.value}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                sort === s.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:bg-muted"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="-mx-4 flex-1 overflow-y-auto px-4">
          {message ? (
            <p className="py-10 text-center text-sm text-muted-foreground">{message}</p>
          ) : (
            <ul className="divide-y divide-border">
              {ranked.slice(0, shown).map((p) => {
                const added = isAdded?.(p) ?? false;
                return (
                  <li key={`${p.store}:${p.product_id}`} className="flex items-center gap-3 py-2.5">
                    <ProductThumb src={p.image_url} className="h-14 w-14 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium text-foreground">
                        {p.url ? (
                          <a href={p.url} target="_blank" rel="noreferrer" className="hover:underline">{p.name}</a>
                        ) : p.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{storeLabel(p.store)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-foreground">{formatPrice(p.price)}</p>
                      <p className="text-xs text-muted-foreground">{formatUnitPrice(p)}</p>
                    </div>
                    {onAdd && (
                      <button
                        onClick={() => onAdd(p)}
                        disabled={added}
                        aria-label={added ? `${p.name} ya está en la lista` : `Agregar ${p.name}`}
                        className={cn(
                          "grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-colors",
                          added
                            ? "border-primary/30 bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:bg-primary/10 hover:text-primary"
                        )}
                      >
                        {added ? <Check size={16} /> : <Plus size={16} />}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {!message && ranked.length > shown && (
            <button
              onClick={() => setShown((n) => n + PAGE)}
              className="w-full py-3 text-center text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Ver más ({ranked.length - shown})
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
