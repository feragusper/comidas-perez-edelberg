export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      allowed_emails: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          env: string
          settings: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          env: string
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          env?: string
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      custom_meals: {
        Row: {
          baby_note: string | null
          baby_safety: string
          category: string
          created_at: string
          emoji: string
          id: string
          is_keto: boolean
          is_side: boolean
          meal_id: string
          name: string
          tags: string[]
        }
        ComputedFields: never
        Insert: {
          baby_note?: string | null
          baby_safety?: string
          category?: string
          created_at?: string
          emoji?: string
          id?: string
          is_keto?: boolean
          is_side?: boolean
          meal_id: string
          name: string
          tags?: string[]
        }
        Update: {
          baby_note?: string | null
          baby_safety?: string
          category?: string
          created_at?: string
          emoji?: string
          id?: string
          is_keto?: boolean
          is_side?: boolean
          meal_id?: string
          name?: string
          tags?: string[]
        }
        Relationships: []
      }
      ingredients: {
        Row: {
          baby_note: string | null
          baby_safety: string
          created_at: string
          emoji: string
          id: string
          ingredient_id: string
          is_keto: boolean
          name: string
          tags: string[]
        }
        ComputedFields: never
        Insert: {
          baby_note?: string | null
          baby_safety?: string
          created_at?: string
          emoji?: string
          id?: string
          ingredient_id: string
          is_keto?: boolean
          name: string
          tags?: string[]
        }
        Update: {
          baby_note?: string | null
          baby_safety?: string
          created_at?: string
          emoji?: string
          id?: string
          ingredient_id?: string
          is_keto?: boolean
          name?: string
          tags?: string[]
        }
        Relationships: []
      }
      meal_plan: {
        Row: {
          id: string
          plan: NonNullable<Json>
          updated_at: string
          week_key: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          plan?: NonNullable<Json>
          updated_at?: string
          week_key: string
        }
        Update: {
          id?: string
          plan?: NonNullable<Json>
          updated_at?: string
          week_key?: string
        }
        Relationships: []
      }
      meals: {
        Row: {
          baby_note: string | null
          baby_safety: string
          category: string
          created_at: string
          emoji: string
          id: string
          ingredient_ids: string[]
          is_keto: boolean
          is_side: boolean
          meal_id: string
          name: string
          tags: string[]
        }
        ComputedFields: never
        Insert: {
          baby_note?: string | null
          baby_safety?: string
          category?: string
          created_at?: string
          emoji?: string
          id?: string
          ingredient_ids?: string[]
          is_keto?: boolean
          is_side?: boolean
          meal_id: string
          name: string
          tags?: string[]
        }
        Update: {
          baby_note?: string | null
          baby_safety?: string
          category?: string
          created_at?: string
          emoji?: string
          id?: string
          ingredient_ids?: string[]
          is_keto?: boolean
          is_side?: boolean
          meal_id?: string
          name?: string
          tags?: string[]
        }
        Relationships: []
      }
      pantry: {
        Row: {
          env: string
          items: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          env: string
          items?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          env?: string
          items?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          image_url: string | null
          name: string
          price: number
          product_id: string
          search_text: string
          store: string
          synced_at: string
          unit: string | null
          unit_price: number | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          image_url?: string | null
          name: string
          price: number
          product_id: string
          search_text: string
          store: string
          synced_at: string
          unit?: string | null
          unit_price?: number | null
          url?: string | null
        }
        Update: {
          category?: string
          image_url?: string | null
          name?: string
          price?: number
          product_id?: string
          search_text?: string
          store?: string
          synced_at?: string
          unit?: string | null
          unit_price?: number | null
          url?: string | null
        }
        Relationships: []
      }
      store_syncs: {
        Row: {
          product_count: number
          store: string
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          product_count: number
          store: string
          synced_at: string
        }
        Update: {
          product_count?: number
          store?: string
          synced_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_allowed_user: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
