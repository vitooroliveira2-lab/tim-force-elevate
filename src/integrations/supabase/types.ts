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
      achievements: {
        Row: {
          code: string
          earned_at: string
          id: string
          seller_id: string
          store_id: string
          title: string
        }
        Insert: {
          code: string
          earned_at?: string
          id?: string
          seller_id: string
          store_id: string
          title: string
        }
        Update: {
          code?: string
          earned_at?: string
          id?: string
          seller_id?: string
          store_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "achievements_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "achievements_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      activities: {
        Row: {
          channel: string | null
          created_at: string
          customer_id: string | null
          id: string
          lead_id: string | null
          notes: string | null
          points: number | null
          result: string | null
          seller_id: string | null
          store_id: string
          type: string
        }
        Insert: {
          channel?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          lead_id?: string | null
          notes?: string | null
          points?: number | null
          result?: string | null
          seller_id?: string | null
          store_id?: string
          type: string
        }
        Update: {
          channel?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          lead_id?: string | null
          notes?: string | null
          points?: number | null
          result?: string | null
          seller_id?: string | null
          store_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      after_sales: {
        Row: {
          created_at: string
          customer_id: string | null
          done_at: string | null
          due_at: string
          id: string
          notes: string | null
          outcome: string | null
          sale_id: string | null
          seller_id: string | null
          store_id: string
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          done_at?: string | null
          due_at?: string
          id?: string
          notes?: string | null
          outcome?: string | null
          sale_id?: string | null
          seller_id?: string | null
          store_id?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          done_at?: string | null
          due_at?: string
          id?: string
          notes?: string | null
          outcome?: string | null
          sale_id?: string | null
          seller_id?: string | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "after_sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "after_sales_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "after_sales_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "after_sales_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_participants: {
        Row: {
          challenge_id: string
          id: string
          seller_id: string
          store_id: string
        }
        Insert: {
          challenge_id: string
          id?: string
          seller_id: string
          store_id?: string
        }
        Update: {
          challenge_id?: string
          id?: string
          seller_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_participants_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_participants_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_participants_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      challenges: {
        Row: {
          created_at: string
          description: string | null
          end_date: string
          id: string
          metric: string
          name: string
          reward_points: number
          start_date: string
          store_id: string
          target: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          end_date: string
          id?: string
          metric?: string
          name: string
          reward_points?: number
          start_date: string
          store_id?: string
          target?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string
          id?: string
          metric?: string
          name?: string
          reward_points?: number
          start_date?: string
          store_id?: string
          target?: number
        }
        Relationships: [
          {
            foreignKeyName: "challenges_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          birth_date: string | null
          city: string | null
          cpf: string | null
          created_at: string
          id: string
          interest: string | null
          last_contact: string | null
          name: string
          next_contact: string | null
          notes: string | null
          phone: string | null
          seller_id: string | null
          status: string
          store_id: string
          whatsapp: string | null
        }
        Insert: {
          birth_date?: string | null
          city?: string | null
          cpf?: string | null
          created_at?: string
          id?: string
          interest?: string | null
          last_contact?: string | null
          name: string
          next_contact?: string | null
          notes?: string | null
          phone?: string | null
          seller_id?: string | null
          status?: string
          store_id?: string
          whatsapp?: string | null
        }
        Update: {
          birth_date?: string | null
          city?: string | null
          cpf?: string | null
          created_at?: string
          id?: string
          interest?: string | null
          last_contact?: string | null
          name?: string
          next_contact?: string | null
          notes?: string | null
          phone?: string | null
          seller_id?: string | null
          status?: string
          store_id?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_ups: {
        Row: {
          created_at: string
          customer_id: string | null
          done: boolean
          due_at: string
          id: string
          lead_id: string | null
          notes: string | null
          seller_id: string | null
          store_id: string
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          done?: boolean
          due_at?: string
          id?: string
          lead_id?: string | null
          notes?: string | null
          seller_id?: string | null
          store_id?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          done?: boolean
          due_at?: string
          id?: string
          lead_id?: string | null
          notes?: string | null
          seller_id?: string | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      goal_progress: {
        Row: {
          goal_id: string
          id: string
          recorded_at: string
          seller_id: string | null
          store_id: string
          value: number
        }
        Insert: {
          goal_id: string
          id?: string
          recorded_at?: string
          seller_id?: string | null
          store_id?: string
          value?: number
        }
        Update: {
          goal_id?: string
          id?: string
          recorded_at?: string
          seller_id?: string | null
          store_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "goal_progress_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goal_progress_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goal_progress_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          created_at: string
          id: string
          period_month: string
          seller_id: string | null
          store_id: string
          target: number
          type: string
        }
        Insert: {
          created_at?: string
          id?: string
          period_month?: string
          seller_id?: string | null
          store_id?: string
          target: number
          type: string
        }
        Update: {
          created_at?: string
          id?: string
          period_month?: string
          seller_id?: string | null
          store_id?: string
          target?: number
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          created_at: string
          customer_id: string | null
          id: string
          interest: string | null
          next_contact: string | null
          notes: string | null
          origin: string | null
          seller_id: string | null
          status: string
          store_id: string
          updated_at: string
          value: number
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          id?: string
          interest?: string | null
          next_contact?: string | null
          notes?: string | null
          origin?: string | null
          seller_id?: string | null
          status?: string
          store_id?: string
          updated_at?: string
          value?: number
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          id?: string
          interest?: string | null
          next_contact?: string | null
          notes?: string | null
          origin?: string | null
          seller_id?: string | null
          status?: string
          store_id?: string
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "leads_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      missions: {
        Row: {
          active: boolean
          frequency: string
          id: string
          label: string
          points: number
          store_id: string
          target: number
          type: string
        }
        Insert: {
          active?: boolean
          frequency?: string
          id?: string
          label: string
          points?: number
          store_id?: string
          target: number
          type: string
        }
        Update: {
          active?: boolean
          frequency?: string
          id?: string
          label?: string
          points?: number
          store_id?: string
          target?: number
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "missions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          audience: string
          created_at: string
          icon: string | null
          id: string
          read: boolean
          seller_id: string | null
          store_id: string
          title: string
        }
        Insert: {
          audience?: string
          created_at?: string
          icon?: string | null
          id?: string
          read?: boolean
          seller_id?: string | null
          store_id?: string
          title: string
        }
        Update: {
          audience?: string
          created_at?: string
          icon?: string | null
          id?: string
          read?: boolean
          seller_id?: string | null
          store_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      points: {
        Row: {
          activity_id: string | null
          amount: number
          created_at: string
          id: string
          reason: string
          seller_id: string
          store_id: string
        }
        Insert: {
          activity_id?: string | null
          amount: number
          created_at?: string
          id?: string
          reason: string
          seller_id: string
          store_id: string
        }
        Update: {
          activity_id?: string | null
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          seller_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activity_history"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          store_id: string | null
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          store_id?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          amount: number
          category: string
          customer_id: string | null
          from_prospection: boolean
          id: string
          lead_id: string | null
          product: string
          seller_id: string | null
          sold_at: string
          store_id: string
        }
        Insert: {
          amount?: number
          category?: string
          customer_id?: string | null
          from_prospection?: boolean
          id?: string
          lead_id?: string | null
          product: string
          seller_id?: string | null
          sold_at?: string
          store_id?: string
        }
        Update: {
          amount?: number
          category?: string
          customer_id?: string | null
          from_prospection?: boolean
          id?: string
          lead_id?: string | null
          product?: string
          seller_id?: string | null
          sold_at?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      scoring_rules: {
        Row: {
          id: string
          label: string
          points: number
          store_id: string
          type: string
        }
        Insert: {
          id?: string
          label: string
          points: number
          store_id: string
          type: string
        }
        Update: {
          id?: string
          label?: string
          points?: number
          store_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "scoring_rules_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      sellers: {
        Row: {
          active: boolean
          avatar_color: string
          created_at: string
          daily_prospect_goal: number
          id: string
          monthly_goal: number
          name: string
          store_id: string
          user_id: string | null
        }
        Insert: {
          active?: boolean
          avatar_color?: string
          created_at?: string
          daily_prospect_goal?: number
          id?: string
          monthly_goal?: number
          name: string
          store_id: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          avatar_color?: string
          created_at?: string
          daily_prospect_goal?: number
          id?: string
          monthly_goal?: number
          name?: string
          store_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sellers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          city: string | null
          created_at: string
          id: string
          min_daily_prospects: number
          monthly_goal: number
          name: string
          working_days: number
        }
        Insert: {
          city?: string | null
          created_at?: string
          id?: string
          min_daily_prospects?: number
          monthly_goal?: number
          name: string
          working_days?: number
        }
        Update: {
          city?: string | null
          created_at?: string
          id?: string
          min_daily_prospects?: number
          monthly_goal?: number
          name?: string
          working_days?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      activity_history: {
        Row: {
          channel: string | null
          created_at: string | null
          customer_id: string | null
          id: string | null
          notes: string | null
          points: number | null
          result: string | null
          seller_id: string | null
          store_id: string | null
          type: string | null
        }
        Insert: {
          channel?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string | null
          notes?: string | null
          points?: number | null
          result?: string | null
          seller_id?: string | null
          store_id?: string | null
          type?: string | null
        }
        Update: {
          channel?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string | null
          notes?: string | null
          points?: number | null
          result?: string | null
          seller_id?: string | null
          store_id?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activities_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      challenge_progress: {
        Args: { _challenge: string }
        Returns: {
          avatar_color: string
          name: string
          progress: number
          seller_id: string
        }[]
      }
      current_seller_id: { Args: never; Returns: string }
      current_store_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_manager: { Args: never; Returns: boolean }
      register_contact: {
        Args: {
          _cpf: string
          _customer: string
          _kind: string
          _name: string
          _origin: string
          _phone: string
          _plan: string
          _seller: string
          _status: string
        }
        Returns: Json
      }
      seller_total_points: { Args: { _seller: string }; Returns: number }
      team_ranking: {
        Args: { _since: string }
        Returns: {
          avatar_color: string
          daily_prospect_goal: number
          followups: number
          last_activity: string
          monthly_goal: number
          name: string
          points: number
          pos_vendas: number
          prospeccoes: number
          revenue: number
          seller_id: string
          today_prospeccoes: number
          vendas: number
        }[]
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "diretor"
        | "coordenador"
        | "gerente"
        | "subgerente"
        | "vendedor"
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
    Enums: {
      app_role: [
        "admin",
        "diretor",
        "coordenador",
        "gerente",
        "subgerente",
        "vendedor",
      ],
    },
  },
} as const
