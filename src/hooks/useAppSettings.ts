import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { isStageEnv } from "@/lib/env";

/**
 * Ajustes compartidos de la familia: `app_settings.settings`, una fila por entorno.
 * Cada feature guarda lo suyo bajo una clave propia (`planRules`, `stores`…).
 */
export type AppSettings = Record<string, unknown>;

const envKey = () => (isStageEnv() ? "stage" : "prod");
const queryKey = () => ["app-settings", envKey()] as const;

async function fetchSettings(): Promise<AppSettings> {
  const { data, error } = await supabase
    .from("app_settings")
    .select("settings")
    .eq("env", envKey())
    .maybeSingle();
  if (error) throw error;
  return (data?.settings as AppSettings) ?? {};
}

export function useAppSettings() {
  const qc = useQueryClient();
  const { data: settings, isLoading } = useQuery({
    queryKey: queryKey(),
    queryFn: fetchSettings,
    staleTime: Infinity,
    retry: 1,
  });

  // Si otro dispositivo cambia los ajustes, refrescar.
  useEffect(() => {
    const channel = supabase
      .channel(`app_settings_${envKey()}_${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings", filter: `env=eq.${envKey()}` },
        (payload) => {
          const next = (payload.new as { settings?: AppSettings } | null)?.settings;
          if (next) qc.setQueryData(queryKey(), next);
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  const mutation = useMutation({
    // De a un guardado por vez, y siempre sobre lo que hay en la base: así un cambio nunca
    // pisa las claves de otras features, aunque la lectura inicial haya fallado.
    scope: { id: "app-settings" },
    mutationFn: async (patch: AppSettings) => {
      const next = { ...(await fetchSettings()), ...patch };
      const { error } = await supabase
        .from("app_settings")
        .upsert({ env: envKey(), settings: next as NonNullable<Json> }, { onConflict: "env" });
      if (error) throw error;
      return next;
    },
    onMutate: async (patch) => {
      const prev = qc.getQueryData(queryKey()) as AppSettings | undefined;
      qc.setQueryData(queryKey(), { ...(prev ?? {}), ...patch });
      return { prev };
    },
    onError: (_err, _patch, ctx) => {
      if (ctx) qc.setQueryData(queryKey(), ctx.prev);
    },
  });

  return {
    settings,
    loading: isLoading,
    saving: mutation.isPending,
    patchSettings: (patch: AppSettings) => mutation.mutateAsync(patch),
  };
}
