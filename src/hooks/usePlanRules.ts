import { useAppSettings } from "@/hooks/useAppSettings";
import { DEFAULT_PLAN_RULES, normalizePlanRules, type PlanRules } from "@/lib/planRules";

/** Reglas del plan guardadas en `app_settings.settings.planRules`. */
export function usePlanRules() {
  const { settings, loading, saving, patchSettings } = useAppSettings();
  return {
    rules: settings ? normalizePlanRules(settings.planRules) : DEFAULT_PLAN_RULES,
    loading,
    saving,
    saveRules: (rules: PlanRules) => patchSettings({ planRules: rules }),
  };
}
