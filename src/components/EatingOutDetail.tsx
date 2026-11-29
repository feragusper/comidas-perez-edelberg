import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Campo de texto libre para precisar qué comemos en un delivery, takeaway o
 * restaurante (ej. "Sushi de Nikkei"). Guarda al salir del campo o con Enter.
 */
export function EatingOutDetail({
  value, onChange, className,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);

  const commit = () => {
    const v = draft.trim();
    if (v !== value) onChange(v);
  };

  return (
    <input
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") { setDraft(value); (e.target as HTMLInputElement).blur(); }
      }}
      onClick={(e) => e.stopPropagation()}
      placeholder="¿Qué comemos? (ej. sushi)"
      className={cn(
        "w-full rounded-lg border border-border/60 bg-background/60 px-2 py-1 text-xs text-foreground",
        "placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-warning/50",
        className,
      )}
    />
  );
}
