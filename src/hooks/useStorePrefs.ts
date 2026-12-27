import { useMemo } from "react";
import { useAppSettings } from "@/hooks/useAppSettings";
import { STORES, normalizeStorePrefs, type StorePrefs } from "@/lib/stores";

/** Qué supermercados se usan al buscar, guardado en `app_settings.settings.stores`. */
export function useStorePrefs() {
  const { settings, loading, patchSettings } = useAppSettings();
  const prefs = useMemo(() => normalizeStorePrefs(settings?.stores), [settings]);
  const enabled = useMemo(() => STORES.filter((s) => prefs[s.id]).map((s) => s.id), [prefs]);
  return {
    prefs,
    enabled,
    loading,
    savePrefs: (next: StorePrefs) => patchSettings({ stores: next }),
  };
}
