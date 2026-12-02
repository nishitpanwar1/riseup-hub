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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      accountability_rooms: {
        Row: {
          challenge_days: number | null
          created_at: string | null
          creator_id: string
          description: string | null
          id: string
          is_active: boolean | null
          max_members: number | null
          member_count: number | null
          title: string
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          challenge_days?: number | null
          created_at?: string | null
          creator_id: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          max_members?: number | null
          member_count?: number | null
          title: string
          video_id?: string | null
        }
        Update: {
          challenge_days?: number | null
          created_at?: string | null
          creator_id?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          max_members?: number | null
          member_count?: number | null
          title?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accountability_rooms_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accountability_rooms_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      digital_products: {
        Row: {
          accepts_money: boolean
          accepts_tokens: boolean
          category: string | null
          cover_url: string | null
          created_at: string
          currency: string
          description: string | null
          external_buy_url: string | null
          file_path: string | null
          id: string
          payment_gateway_id: string | null
          price_cents: number
          sold_count: number
          status: string
          tags: string[]
          title: string
          token_price: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepts_money?: boolean
          accepts_tokens?: boolean
          category?: string | null
          cover_url?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          external_buy_url?: string | null
          file_path?: string | null
          id?: string
          payment_gateway_id?: string | null
          price_cents?: number
          sold_count?: number
          status?: string
          tags?: string[]
          title: string
          token_price?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          accepts_money?: boolean
          accepts_tokens?: boolean
          category?: string | null
          cover_url?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          external_buy_url?: string | null
          file_path?: string | null
          id?: string
          payment_gateway_id?: string | null
          price_cents?: number
          sold_count?: number
          status?: string
          tags?: string[]
          title?: string
          token_price?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "digital_products_payment_gateway_id_fkey"
            columns: ["payment_gateway_id"]
            isOneToOne: false
            referencedRelation: "user_payment_gateways"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_products_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      focus_tasks: {
        Row: {
          category: string | null
          completed_at: string | null
          created_at: string
          id: string
          minutes_done: number
          target_minutes: number
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          minutes_done?: number
          target_minutes?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          minutes_done?: number
          target_minutes?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "focus_tasks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string | null
          follower_id: string
          following_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string | null
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          is_read: boolean | null
          message: string
          related_id: string | null
          title: string
          type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          related_id?: string | null
          title: string
          type?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          related_id?: string | null
          title?: string
          type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_purchases: {
        Row: {
          amount_cents: number
          buyer_id: string | null
          created_at: string
          currency: string
          id: string
          metadata: NonNullable<Json>
          product_id: string
          seller_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          buyer_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: NonNullable<Json>
          product_id: string
          seller_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          buyer_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: NonNullable<Json>
          product_id?: string
          seller_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_purchases_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_purchases_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "digital_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_purchases_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          category_focus: string[] | null
          created_at: string | null
          creator_tier: string | null
          display_name: string
          follower_count: number | null
          following_count: number | null
          id: string
          is_creator: boolean | null
          total_views: number | null
          trust_score: number | null
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          category_focus?: string[] | null
          created_at?: string | null
          creator_tier?: string | null
          display_name: string
          follower_count?: number | null
          following_count?: number | null
          id: string
          is_creator?: boolean | null
          total_views?: number | null
          trust_score?: number | null
          username: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          category_focus?: string[] | null
          created_at?: string | null
          creator_tier?: string | null
          display_name?: string
          follower_count?: number | null
          following_count?: number | null
          id?: string
          is_creator?: boolean | null
          total_views?: number | null
          trust_score?: number | null
          username?: string
        }
        Relationships: []
      }
      room_checkins: {
        Row: {
          content: string
          created_at: string | null
          day_number: number | null
          id: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          day_number?: number | null
          id?: string
          room_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          day_number?: number | null
          id?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_checkins_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "accountability_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_checkins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      room_members: {
        Row: {
          check_in_count: number | null
          completed: boolean | null
          id: string
          joined_at: string | null
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          check_in_count?: number | null
          completed?: boolean | null
          id?: string
          joined_at?: string | null
          room_id: string
          user_id: string
        }
        Update: {
          check_in_count?: number | null
          completed?: boolean | null
          id?: string
          joined_at?: string | null
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_members_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "accountability_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      streaks: {
        Row: {
          current_streak: number | null
          id: string
          last_upload_date: string | null
          last_watch_date: string | null
          longest_streak: number | null
          total_watch_days: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_streak?: number | null
          id?: string
          last_upload_date?: string | null
          last_watch_date?: string | null
          longest_streak?: number | null
          total_watch_days?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          current_streak?: number | null
          id?: string
          last_upload_date?: string | null
          last_watch_date?: string | null
          longest_streak?: number | null
          total_watch_days?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streaks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      token_transactions: {
        Row: {
          amount: number
          created_at: string | null
          from_user_id: string | null
          id: string
          status: string | null
          to_user_id: string | null
          type: string | null
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          from_user_id?: string | null
          id?: string
          status?: string | null
          to_user_id?: string | null
          type?: string | null
          video_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          from_user_id?: string | null
          id?: string
          status?: string | null
          to_user_id?: string | null
          type?: string | null
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "token_transactions_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "token_transactions_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "token_transactions_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_goals: {
        Row: {
          categories: string[] | null
          id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[] | null
          id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          categories?: string[] | null
          id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_intent: {
        Row: {
          categories: string[]
          created_at: string
          id: string
          intent_date: string
          minutes_budget: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[]
          created_at?: string
          id?: string
          intent_date?: string
          minutes_budget?: number
          user_id: string
        }
        Update: {
          categories?: string[]
          created_at?: string
          id?: string
          intent_date?: string
          minutes_budget?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_intent_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_payment_gateways: {
        Row: {
          account_identifier: string
          created_at: string
          display_name: string | null
          id: string
          is_active: boolean
          provider: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_identifier: string
          created_at?: string
          display_name?: string | null
          id?: string
          is_active?: boolean
          provider: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_identifier?: string
          created_at?: string
          display_name?: string | null
          id?: string
          is_active?: boolean
          provider?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_payment_gateways_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_tokens: {
        Row: {
          balance: number | null
          id: string
          total_earned: number | null
          total_spent: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number | null
          id?: string
          total_earned?: number | null
          total_spent?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          balance?: number | null
          id?: string
          total_earned?: number | null
          total_spent?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      video_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
          video_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_comments_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_likes: {
        Row: {
          created_at: string | null
          id: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_likes_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_saves: {
        Row: {
          created_at: string | null
          id: string
          note: string | null
          playlist_name: string | null
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          note?: string | null
          playlist_name?: string | null
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          note?: string | null
          playlist_name?: string | null
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_saves_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_saves_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_views: {
        Row: {
          completion_rate: number | null
          created_at: string | null
          id: string
          seconds_watched: number
          total_seconds: number
          user_id: string | null
          video_id: string
        }
        ComputedFields: never
        Insert: {
          completion_rate?: number | null
          created_at?: string | null
          id?: string
          seconds_watched: number
          total_seconds: number
          user_id?: string | null
          video_id: string
        }
        Update: {
          completion_rate?: number | null
          created_at?: string | null
          id?: string
          seconds_watched?: number
          total_seconds?: number
          user_id?: string | null
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_views_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_views_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          audio_source_id: string | null
          captions: NonNullable<Json>
          captions_status: string
          category: string
          comment_count: number | null
          created_at: string | null
          description: string | null
          duration: number
          id: string
          is_short: boolean | null
          like_count: number | null
          remix_of: string | null
          renditions: NonNullable<Json>
          save_count: number | null
          share_count: number | null
          status: string | null
          tags: string[] | null
          thumbnail_url: string
          title: string
          user_id: string
          video_url: string
          view_count: number | null
        }
        ComputedFields: never
        Insert: {
          audio_source_id?: string | null
          captions?: NonNullable<Json>
          captions_status?: string
          category: string
          comment_count?: number | null
          created_at?: string | null
          description?: string | null
          duration: number
          id?: string
          is_short?: boolean | null
          like_count?: number | null
          remix_of?: string | null
          renditions?: NonNullable<Json>
          save_count?: number | null
          share_count?: number | null
          status?: string | null
          tags?: string[] | null
          thumbnail_url: string
          title: string
          user_id: string
          video_url: string
          view_count?: number | null
        }
        Update: {
          audio_source_id?: string | null
          captions?: NonNullable<Json>
          captions_status?: string
          category?: string
          comment_count?: number | null
          created_at?: string | null
          description?: string | null
          duration?: number
          id?: string
          is_short?: boolean | null
          like_count?: number | null
          remix_of?: string | null
          renditions?: NonNullable<Json>
          save_count?: number | null
          share_count?: number | null
          status?: string | null
          tags?: string[] | null
          thumbnail_url?: string
          title?: string
          user_id?: string
          video_url?: string
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "videos_audio_source_id_fkey"
            columns: ["audio_source_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "videos_remix_of_fkey"
            columns: ["remix_of"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "videos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_in_streak: {
        Args: Record<PropertyKey, never>
        Returns: {
          current_streak: number
          longest_streak: number
          total_watch_days: number
        }[]
      }
      redeem_product_with_tokens: {
        Args: { _product_id: string }
        Returns: {
          purchase_id: string
          remaining_balance: number
        }[]
      }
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
