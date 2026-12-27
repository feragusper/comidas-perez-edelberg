import { TopNav } from "@/components/TopNav";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { usePlanRules } from "@/hooks/usePlanRules";
import { useStorePrefs } from "@/hooks/useStorePrefs";
import { useStoreSyncs } from "@/hooks/useProductSearch";
import { STORES, type StoreId } from "@/lib/stores";
import { format } from "date-fns";
import type { PlanRules } from "@/lib/planRules";
import { toast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface RuleDef<K extends keyof PlanRules> {
  key: K;
  title: string;
  description: string;
  options: { value: PlanRules[K]; label: string }[];
}

type SlotToggleKey = "showBreakfast" | "showSnack";

const SLOT_TOGGLES: { key: SlotToggleKey; label: string }[] = [
  { key: "showBreakfast", label: "Desayuno · Nico" },
  { key: "showSnack", label: "Merienda · Nico" },
];

const RULES: [RuleDef<"lunch">, RuleDef<"babyLunch">, RuleDef<"babyDinner">] = [
  {
    key: "lunch",
    title: "Nuestro almuerzo",
    description: "Se completa solo; siempre se puede cambiar a mano en el menú.",
    options: [
      { value: "prevDinner", label: "Es nuestra cena del día anterior" },
      { value: "none", label: "No sugerir nada" },
    ],
  },
  {
    key: "babyLunch",
    title: "Almuerzo de Nico",
    description: "Solo se copian comidas caseras aptas para Nico.",
    options: [
      { value: "prevDinner", label: "Es nuestra cena del día anterior" },
      { value: "none", label: "No sugerir nada" },
    ],
  },
  {
    key: "babyDinner",
    title: "Cena de Nico",
    description: "Solo se copian comidas caseras aptas para Nico.",
    options: [
      { value: "sameDinner", label: "Es nuestra cena del mismo día" },
      { value: "prevDinner", label: "Es nuestra cena del día anterior" },
      { value: "none", label: "No sugerir nada" },
    ],
  },
];

export default function Settings() {
  const { rules, loading, saving, saveRules } = usePlanRules();

  const change = async <K extends keyof PlanRules>(key: K, value: PlanRules[K]) => {
    try {
      await saveRules({ ...rules, [key]: value });
    } catch (e) {
      console.error(e);
      toast({ title: "No se pudo guardar la regla", variant: "destructive" });
    }
  };

  const { prefs, savePrefs } = useStorePrefs();
  const syncs = useStoreSyncs();
  const toggleStore = async (id: StoreId, on: boolean) => {
    try {
      await savePrefs({ ...prefs, [id]: on });
    } catch (e) {
      console.error(e);
      toast({ title: "No se pudo guardar el cambio", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="max-w-2xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            Ajustes {saving && <Loader2 size={16} className="animate-spin text-muted-foreground" />}
          </h1>
          <p className="text-sm text-muted-foreground">
            Qué comidas mostrar, reglas que completan el menú automáticamente y supermercados. Las
            reglas aplican a todas las semanas en los lugares que no editaste a mano.
          </p>
        </header>

        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="animate-spin text-muted-foreground" /></div>
        ) : (
          <>
          <section className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Comidas que se muestran</h2>
              <p className="text-xs text-muted-foreground">
                Ocultar una comida no borra lo que ya estaba cargado: vuelve a aparecer al activarla
                y sigue contando en los reportes.
              </p>
            </div>
            {SLOT_TOGGLES.map((t) => (
              <div key={t.key} className="flex items-center justify-between gap-2 min-h-[36px]">
                <Label htmlFor={t.key} className="font-normal cursor-pointer">{t.label}</Label>
                <Switch id={t.key} checked={rules[t.key]} onCheckedChange={(v) => change(t.key, v)} />
              </div>
            ))}
          </section>
          {RULES.map((rule) => (
            <section key={rule.key} className="rounded-lg border border-border bg-card p-4 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">{rule.title}</h2>
                <p className="text-xs text-muted-foreground">{rule.description}</p>
              </div>
              <RadioGroup
                value={rules[rule.key]}
                onValueChange={(v) => change(rule.key, v as PlanRules[typeof rule.key])}
                className="gap-2"
              >
                {rule.options.map((opt) => {
                  const id = `${rule.key}-${opt.value}`;
                  return (
                    <div key={opt.value} className="flex items-center gap-2 min-h-[36px]">
                      <RadioGroupItem value={opt.value} id={id} />
                      <Label htmlFor={id} className="font-normal cursor-pointer">{opt.label}</Label>
                    </div>
                  );
                })}
              </RadioGroup>
            </section>
          ))}
          <section className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Supermercados</h2>
              <p className="text-xs text-muted-foreground">De cuáles mostrar productos y precios en la lista del súper.</p>
            </div>
            {STORES.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 min-h-[36px]">
                <Label htmlFor={`store-${s.id}`} className="font-normal cursor-pointer">
                  {s.label}
                  <span className="block pt-0.5 text-xs text-muted-foreground">
                    {syncs[s.id]
                      ? `${syncs[s.id].count.toLocaleString("es-ES")} productos · actualizado el ${format(syncs[s.id].syncedAt, "dd/MM/yyyy")}`
                      : "Todavía sin precios cargados"}
                  </span>
                </Label>
                <Switch id={`store-${s.id}`} checked={prefs[s.id]} onCheckedChange={(v) => toggleStore(s.id, v)} />
              </div>
            ))}
          </section>
          </>
        )}
      </main>
    </div>
  );
}
