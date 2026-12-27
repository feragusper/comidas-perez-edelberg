import { NavLink } from "react-router-dom";
import { ClipboardList, Store } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/super", label: "Mi lista", icon: ClipboardList, end: true },
  { to: "/super/productos", label: "Productos", icon: Store, end: false },
];

/** Las dos mitades del módulo del súper. */
export function ShopTabs() {
  return (
    <div className="border-b border-border bg-card">
      <nav aria-label="Súper" className="mx-auto flex max-w-6xl gap-2 px-4 py-2 sm:px-8">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                "inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors sm:flex-none",
                isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )
            }
          >
            <Icon size={15} /> {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
