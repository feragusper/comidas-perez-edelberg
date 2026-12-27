import { useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import { formatPrice, formatUnitPrice, type Product } from "@/lib/productSearch";
import { storeLabel } from "@/lib/stores";
import type { ShoppingList } from "@/hooks/useShoppingList";
import { cn } from "@/lib/utils";

export const productPath = (p: Product) => `/super/productos/${p.store}/${encodeURIComponent(p.product_id)}`;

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

export function StoreBadge({ store }: { store: string }) {
  return (
    <span className="inline-block rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
      {storeLabel(store)}
    </span>
  );
}

interface StepperProps {
  name: string;
  quantity: number;
  onChange: (quantity: number) => void;
  className?: string;
}

export function QuantityStepper({ name, quantity, onChange, className }: StepperProps) {
  const button = "grid h-9 w-9 shrink-0 place-items-center rounded-full text-primary transition-colors hover:bg-primary/15";
  return (
    <div className={cn("inline-flex shrink-0 items-center justify-between rounded-full bg-primary/10", className)}>
      <button
        onClick={() => onChange(quantity - 1)}
        className={button}
        aria-label={quantity === 1 ? `Quitar ${name} de la lista` : `Uno menos de ${name}`}
      >
        {quantity === 1 ? <Trash2 size={14} /> : <Minus size={14} />}
      </button>
      <span aria-live="polite" className="min-w-[1.25rem] text-center text-sm font-semibold tabular-nums text-foreground">
        {quantity}
      </span>
      <button onClick={() => onChange(quantity + 1)} className={button} aria-label={`Uno más de ${name}`}>
        <Plus size={14} />
      </button>
    </div>
  );
}

/** Botón de agregar que pasa a selector de cantidad una vez que está en la lista. */
export function AddToList({ product, list, className }: { product: Product; list: ShoppingList; className?: string }) {
  const quantity = list.productQuantity(product);
  const set = (n: number) => list.setProductQuantity(product, n);
  if (quantity > 0) return <QuantityStepper name={product.name} quantity={quantity} onChange={set} className={className} />;
  return (
    <button
      onClick={() => set(1)}
      aria-label={`Agregar ${product.name} a la lista`}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-primary/40 px-3 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground",
        className
      )}
    >
      <Plus size={14} /> Agregar
    </button>
  );
}

export function ProductCard({ product, list, note }: { product: Product; list: ShoppingList; note?: string }) {
  return (
    <li className="flex flex-col rounded-xl border bg-card p-3 shadow-sm">
      <Link to={productPath(product)} className="group flex flex-1 flex-col">
        <ProductThumb src={product.image_url} className="mb-3 aspect-square w-full" />
        <span className="mb-1.5"><StoreBadge store={product.store} /></span>
        <span className="mb-2 line-clamp-3 text-sm leading-snug text-foreground group-hover:underline">{product.name}</span>
        <span className="mt-auto text-lg font-semibold leading-tight text-foreground">{formatPrice(product.price)}</span>
        <span className="text-xs text-muted-foreground">{formatUnitPrice(product) ?? "\u00a0"}</span>
        {note && <span className="mt-0.5 text-xs font-medium text-primary">{note}</span>}
      </Link>
      <AddToList product={product} list={list} className="mt-3 w-full" />
    </li>
  );
}

export function ProductGrid({ children }: { children: React.ReactNode }) {
  return <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{children}</ul>;
}

/** Resumen fijo de los productos elegidos, como el carrito de una tienda. */
export function ListSummary({ list }: { list: ShoppingList }) {
  const items = list.manual.filter((m) => m.product && !list.have[m.id]);
  if (items.length === 0) return null;
  const units = items.reduce((sum, m) => sum + (m.quantity ?? 1), 0);
  const total = items.reduce((sum, m) => sum + m.product!.price * (m.quantity ?? 1), 0);
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{formatPrice(total)}</span> · {units} producto{units === 1 ? "" : "s"}
        </p>
        <Link to="/super" className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Ver mi lista
        </Link>
      </div>
    </div>
  );
}
