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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      ad_projects: {
        Row: {
          brand_kit_id: string | null
          created_at: string
          created_by: string | null
          hook_style: string | null
          id: string
          name: string
          product_id: string | null
          settings: NonNullable<Json>
          share_id: string | null
          status: Database["public"]["Enums"]["project_status"]
          template: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          brand_kit_id?: string | null
          created_at?: string
          created_by?: string | null
          hook_style?: string | null
          id?: string
          name: string
          product_id?: string | null
          settings?: NonNullable<Json>
          share_id?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          template?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          brand_kit_id?: string | null
          created_at?: string
          created_by?: string | null
          hook_style?: string | null
          id?: string
          name?: string
          product_id?: string | null
          settings?: NonNullable<Json>
          share_id?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          template?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_projects_brand_kit_id_workspace_id_fkey"
            columns: ["brand_kit_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "brand_kits"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "ad_projects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_projects_product_id_workspace_id_fkey"
            columns: ["product_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "ad_projects_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "ad_projects_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_tier_presets: {
        Row: {
          avatar_model_id: string
          broll_clip_seconds: number
          broll_clips: number
          broll_model_id: string
          created_at: string
          tier: Database["public"]["Enums"]["ad_tier"]
          updated_at: string
          voice_model_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_model_id: string
          broll_clip_seconds?: number
          broll_clips?: number
          broll_model_id: string
          created_at?: string
          tier: Database["public"]["Enums"]["ad_tier"]
          updated_at?: string
          voice_model_id: string
        }
        Update: {
          avatar_model_id?: string
          broll_clip_seconds?: number
          broll_clips?: number
          broll_model_id?: string
          created_at?: string
          tier?: Database["public"]["Enums"]["ad_tier"]
          updated_at?: string
          voice_model_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_tier_presets_avatar_model_id_fkey"
            columns: ["avatar_model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_tier_presets_broll_model_id_fkey"
            columns: ["broll_model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_tier_presets_voice_model_id_fkey"
            columns: ["voice_model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_variants: {
        Row: {
          ai_label_embedded: boolean
          caption_rerenders: number
          captions: Json | null
          created_at: string
          created_by: string | null
          duration_seconds: number | null
          error: string | null
          formats: Database["public"]["Enums"]["ad_format"][]
          hook_text: string | null
          id: string
          kind: Database["public"]["Enums"]["variant_kind"]
          language: Database["public"]["Enums"]["ad_language"]
          outputs: NonNullable<Json>
          parent_variant_id: string | null
          presenter_id: string | null
          project_id: string
          script: string | null
          status: Database["public"]["Enums"]["variant_status"]
          thumbnail_key: string | null
          tier: Database["public"]["Enums"]["ad_tier"]
          updated_at: string
          voice_id: string | null
          watermarked: boolean
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          ai_label_embedded?: boolean
          caption_rerenders?: number
          captions?: Json | null
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          error?: string | null
          formats?: Database["public"]["Enums"]["ad_format"][]
          hook_text?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["variant_kind"]
          language?: Database["public"]["Enums"]["ad_language"]
          outputs?: NonNullable<Json>
          parent_variant_id?: string | null
          presenter_id?: string | null
          project_id: string
          script?: string | null
          status?: Database["public"]["Enums"]["variant_status"]
          thumbnail_key?: string | null
          tier?: Database["public"]["Enums"]["ad_tier"]
          updated_at?: string
          voice_id?: string | null
          watermarked?: boolean
          workspace_id: string
        }
        Update: {
          ai_label_embedded?: boolean
          caption_rerenders?: number
          captions?: Json | null
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          error?: string | null
          formats?: Database["public"]["Enums"]["ad_format"][]
          hook_text?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["variant_kind"]
          language?: Database["public"]["Enums"]["ad_language"]
          outputs?: NonNullable<Json>
          parent_variant_id?: string | null
          presenter_id?: string | null
          project_id?: string
          script?: string | null
          status?: Database["public"]["Enums"]["variant_status"]
          thumbnail_key?: string | null
          tier?: Database["public"]["Enums"]["ad_tier"]
          updated_at?: string
          voice_id?: string | null
          watermarked?: boolean
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_variants_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_variants_parent_variant_id_workspace_id_fkey"
            columns: ["parent_variant_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "ad_variants"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "ad_variants_presenter_id_fkey"
            columns: ["presenter_id"]
            isOneToOne: false
            referencedRelation: "presenters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_variants_project_id_workspace_id_fkey"
            columns: ["project_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "ad_projects"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "ad_variants_voice_id_fkey"
            columns: ["voice_id"]
            isOneToOne: false
            referencedRelation: "voices"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_once: {
        Row: {
          created_at: string
          key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
        }
        Update: {
          created_at?: string
          key?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: number
          ip_address: unknown
          target_id: string | null
          target_table: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          ip_address?: unknown
          target_id?: string | null
          target_table?: string | null
          workspace_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          ip_address?: unknown
          target_id?: string | null
          target_table?: string | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "audit_log_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_kits: {
        Row: {
          accent_color: string | null
          created_at: string
          cta_text: string | null
          default_language: Database["public"]["Enums"]["ad_language"]
          end_card_style: string | null
          end_card_text: string | null
          font: string | null
          id: string
          instagram_handle: string | null
          is_default: boolean
          logo_dark_key: string | null
          logo_key: string | null
          name: string
          primary_color: string | null
          secondary_color: string | null
          tone_of_voice: string | null
          updated_at: string
          website_url: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string | null
          created_at?: string
          cta_text?: string | null
          default_language?: Database["public"]["Enums"]["ad_language"]
          end_card_style?: string | null
          end_card_text?: string | null
          font?: string | null
          id?: string
          instagram_handle?: string | null
          is_default?: boolean
          logo_dark_key?: string | null
          logo_key?: string | null
          name?: string
          primary_color?: string | null
          secondary_color?: string | null
          tone_of_voice?: string | null
          updated_at?: string
          website_url?: string | null
          workspace_id: string
        }
        Update: {
          accent_color?: string | null
          created_at?: string
          cta_text?: string | null
          default_language?: Database["public"]["Enums"]["ad_language"]
          end_card_style?: string | null
          end_card_text?: string | null
          font?: string | null
          id?: string
          instagram_handle?: string | null
          is_default?: boolean
          logo_dark_key?: string | null
          logo_key?: string | null
          name?: string
          primary_color?: string | null
          secondary_color?: string | null
          tone_of_voice?: string | null
          updated_at?: string
          website_url?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_kits_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "brand_kits_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          company: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
          topic: string
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
          topic?: string
        }
        Relationships: []
      }
      credit_ledger: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          job_id: string | null
          note: string | null
          payment_id: string | null
          type: Database["public"]["Enums"]["credit_entry_type"]
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          job_id?: string | null
          note?: string | null
          payment_id?: string | null
          type: Database["public"]["Enums"]["credit_entry_type"]
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          job_id?: string | null
          note?: string | null
          payment_id?: string | null
          type?: Database["public"]["Enums"]["credit_entry_type"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_ledger_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_ledger_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_ledger_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_ledger_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "credit_ledger_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_lot_expiries: {
        Row: {
          expire_ledger_id: string | null
          ledger_id: string
          processed_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          expire_ledger_id?: string | null
          ledger_id: string
          processed_at?: string
          workspace_id: string
        }
        Update: {
          expire_ledger_id?: string | null
          ledger_id?: string
          processed_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_lot_expiries_expire_ledger_id_fkey"
            columns: ["expire_ledger_id"]
            isOneToOne: false
            referencedRelation: "credit_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_lot_expiries_ledger_id_fkey"
            columns: ["ledger_id"]
            isOneToOne: true
            referencedRelation: "credit_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_lot_expiries_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "credit_lot_expiries_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      declarations: {
        Row: {
          accepted_at: string
          id: string
          ip_address: unknown
          kind: string
          user_agent: string | null
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          id?: string
          ip_address?: unknown
          kind?: string
          user_agent?: string | null
          user_id: string
          version: string
        }
        Update: {
          accepted_at?: string
          id?: string
          ip_address?: unknown
          kind?: string
          user_agent?: string | null
          user_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "declarations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_outbox: {
        Row: {
          attempts: number
          created_at: string
          dedupe_key: string
          id: string
          last_error: string | null
          props: NonNullable<Json>
          provider_message_id: string | null
          send_after: string
          sent_at: string | null
          status: Database["public"]["Enums"]["email_status"]
          template: string
          to_email: string
          updated_at: string
          user_id: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          dedupe_key: string
          id?: string
          last_error?: string | null
          props?: NonNullable<Json>
          provider_message_id?: string | null
          send_after?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["email_status"]
          template: string
          to_email: string
          updated_at?: string
          user_id?: string | null
          workspace_id?: string | null
        }
        Update: {
          attempts?: number
          created_at?: string
          dedupe_key?: string
          id?: string
          last_error?: string | null
          props?: NonNullable<Json>
          provider_message_id?: string | null
          send_after?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["email_status"]
          template?: string
          to_email?: string
          updated_at?: string
          user_id?: string | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_outbox_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_outbox_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "email_outbox_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      email_preferences: {
        Row: {
          ad_updates: boolean
          created_at: string
          credit_alerts: boolean
          monthly_summary: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ad_updates?: boolean
          created_at?: string
          credit_alerts?: boolean
          monthly_summary?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          ad_updates?: boolean
          created_at?: string
          credit_alerts?: boolean
          monthly_summary?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          created_at: string
          id: string
          message: string
          page: string | null
          screenshot_key: string | null
          status: string
          user_agent: string | null
          user_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          page?: string | null
          screenshot_key?: string | null
          status?: string
          user_agent?: string | null
          user_id?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          page?: string | null
          screenshot_key?: string | null
          status?: string
          user_agent?: string | null
          user_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "feedback_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          created_by: string | null
          credits: number
          expires_at: string | null
          id: string
          max_uses: number
          note: string | null
          uses: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          created_by?: string | null
          credits: number
          expires_at?: string | null
          id?: string
          max_uses: number
          note?: string | null
          uses?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          created_by?: string | null
          credits?: number
          expires_at?: string | null
          id?: string
          max_uses?: number
          note?: string | null
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "invite_codes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_redemptions: {
        Row: {
          created_at: string
          id: string
          invite_code_id: string
          ledger_id: string
          user_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invite_code_id: string
          ledger_id: string
          user_id?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invite_code_id?: string
          ledger_id?: string
          user_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invite_redemptions_invite_code_id_fkey"
            columns: ["invite_code_id"]
            isOneToOne: false
            referencedRelation: "invite_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invite_redemptions_ledger_id_fkey"
            columns: ["ledger_id"]
            isOneToOne: false
            referencedRelation: "credit_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invite_redemptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invite_redemptions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "invite_redemptions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          ad_project_id: string | null
          ad_variant_id: string | null
          cost_estimate_usd: number | null
          cost_usd: number | null
          created_at: string
          credits_reserved: number
          error: string | null
          finished_at: string | null
          id: string
          input: NonNullable<Json>
          kind: Database["public"]["Enums"]["job_kind"]
          model_id: string
          output: Json | null
          provider: Database["public"]["Enums"]["ai_provider"]
          provider_request_id: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          step: string | null
          updated_at: string
          waiting: boolean
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          ad_project_id?: string | null
          ad_variant_id?: string | null
          cost_estimate_usd?: number | null
          cost_usd?: number | null
          created_at?: string
          credits_reserved?: number
          error?: string | null
          finished_at?: string | null
          id?: string
          input?: NonNullable<Json>
          kind: Database["public"]["Enums"]["job_kind"]
          model_id: string
          output?: Json | null
          provider: Database["public"]["Enums"]["ai_provider"]
          provider_request_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          step?: string | null
          updated_at?: string
          waiting?: boolean
          workspace_id: string
        }
        Update: {
          ad_project_id?: string | null
          ad_variant_id?: string | null
          cost_estimate_usd?: number | null
          cost_usd?: number | null
          created_at?: string
          credits_reserved?: number
          error?: string | null
          finished_at?: string | null
          id?: string
          input?: NonNullable<Json>
          kind?: Database["public"]["Enums"]["job_kind"]
          model_id?: string
          output?: Json | null
          provider?: Database["public"]["Enums"]["ai_provider"]
          provider_request_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          step?: string | null
          updated_at?: string
          waiting?: boolean
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_ad_project_fk"
            columns: ["ad_project_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "ad_projects"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "jobs_ad_variant_id_workspace_id_fkey"
            columns: ["ad_variant_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "ad_variants"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "jobs_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "jobs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      models: {
        Row: {
          badge: string | null
          cost_usd_per_unit: number
          created_at: string
          credits: number
          credits_per_hook: number | null
          description: string | null
          enabled: boolean
          endpoint_id: string
          id: string
          name: string
          provider: Database["public"]["Enums"]["ai_provider"]
          slug: string
          sort_order: number
          tier: Database["public"]["Enums"]["ad_tier"] | null
          type: Database["public"]["Enums"]["model_type"]
          unit: Database["public"]["Enums"]["model_unit"]
          unit_size: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          cost_usd_per_unit: number
          created_at?: string
          credits: number
          credits_per_hook?: number | null
          description?: string | null
          enabled?: boolean
          endpoint_id: string
          id?: string
          name: string
          provider: Database["public"]["Enums"]["ai_provider"]
          slug: string
          sort_order?: number
          tier?: Database["public"]["Enums"]["ad_tier"] | null
          type: Database["public"]["Enums"]["model_type"]
          unit: Database["public"]["Enums"]["model_unit"]
          unit_size?: number
          updated_at?: string
        }
        Update: {
          badge?: string | null
          cost_usd_per_unit?: number
          created_at?: string
          credits?: number
          credits_per_hook?: number | null
          description?: string | null
          enabled?: boolean
          endpoint_id?: string
          id?: string
          name?: string
          provider?: Database["public"]["Enums"]["ai_provider"]
          slug?: string
          sort_order?: number
          tier?: Database["public"]["Enums"]["ad_tier"] | null
          type?: Database["public"]["Enums"]["model_type"]
          unit?: Database["public"]["Enums"]["model_unit"]
          unit_size?: number
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_minor: number
          created_at: string
          credits: number
          currency: string
          description: string | null
          id: string
          invoice_number: string | null
          paid_at: string | null
          provider: string
          provider_payment_id: string | null
          raw: Json | null
          status: Database["public"]["Enums"]["payment_status"]
          subscription_id: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          created_at?: string
          credits?: number
          currency: string
          description?: string | null
          id?: string
          invoice_number?: string | null
          paid_at?: string | null
          provider: string
          provider_payment_id?: string | null
          raw?: Json | null
          status?: Database["public"]["Enums"]["payment_status"]
          subscription_id?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount_minor?: number
          created_at?: string
          credits?: number
          currency?: string
          description?: string | null
          id?: string
          invoice_number?: string | null
          paid_at?: string | null
          provider?: string
          provider_payment_id?: string | null
          raw?: Json | null
          status?: Database["public"]["Enums"]["payment_status"]
          subscription_id?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "payments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          billing_interval: string
          created_at: string
          credits_per_period: number
          enabled: boolean
          id: string
          name: string
          price_inr_paise: number
          price_usd_cents: number
          provider_plan_ids: NonNullable<Json>
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_interval?: string
          created_at?: string
          credits_per_period: number
          enabled?: boolean
          id: string
          name: string
          price_inr_paise: number
          price_usd_cents: number
          provider_plan_ids?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Update: {
          billing_interval?: string
          created_at?: string
          credits_per_period?: number
          enabled?: boolean
          id?: string
          name?: string
          price_inr_paise?: number
          price_usd_cents?: number
          provider_plan_ids?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      presenter_favorites: {
        Row: {
          created_at: string
          presenter_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          presenter_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          presenter_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presenter_favorites_presenter_id_fkey"
            columns: ["presenter_id"]
            isOneToOne: false
            referencedRelation: "presenters"
            referencedColumns: ["id"]
          },
        ]
      }
      presenters: {
        Row: {
          age_range: string | null
          consent_document_key: string | null
          created_at: string
          description: string | null
          enabled: boolean
          ethnicity: string | null
          gender: string | null
          generation_prompt: string | null
          id: string
          is_ai_generated: boolean
          languages: Database["public"]["Enums"]["ad_language"][]
          name: string
          preview_image_key: string | null
          preview_video_key: string | null
          region: string | null
          setting: string | null
          slug: string
          sort_order: number
          source_image_key: string
          updated_at: string
          vibe: string[]
        }
        ComputedFields: never
        Insert: {
          age_range?: string | null
          consent_document_key?: string | null
          created_at?: string
          description?: string | null
          enabled?: boolean
          ethnicity?: string | null
          gender?: string | null
          generation_prompt?: string | null
          id?: string
          is_ai_generated?: boolean
          languages?: Database["public"]["Enums"]["ad_language"][]
          name: string
          preview_image_key?: string | null
          preview_video_key?: string | null
          region?: string | null
          setting?: string | null
          slug: string
          sort_order?: number
          source_image_key: string
          updated_at?: string
          vibe?: string[]
        }
        Update: {
          age_range?: string | null
          consent_document_key?: string | null
          created_at?: string
          description?: string | null
          enabled?: boolean
          ethnicity?: string | null
          gender?: string | null
          generation_prompt?: string | null
          id?: string
          is_ai_generated?: boolean
          languages?: Database["public"]["Enums"]["ad_language"][]
          name?: string
          preview_image_key?: string | null
          preview_video_key?: string | null
          region?: string | null
          setting?: string | null
          slug?: string
          sort_order?: number
          source_image_key?: string
          updated_at?: string
          vibe?: string[]
        }
        Relationships: []
      }
      product_images: {
        Row: {
          created_at: string
          height: number | null
          id: string
          is_ai_generated: boolean
          product_id: string
          sort_order: number
          source: string
          source_url: string | null
          storage_key: string
          width: number | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          height?: number | null
          id?: string
          is_ai_generated?: boolean
          product_id: string
          sort_order?: number
          source: string
          source_url?: string | null
          storage_key: string
          width?: number | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          height?: number | null
          id?: string
          is_ai_generated?: boolean
          product_id?: string
          sort_order?: number
          source?: string
          source_url?: string | null
          storage_key?: string
          width?: number | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_workspace_id_fkey"
            columns: ["product_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      products: {
        Row: {
          benefits: string[]
          brand: string | null
          category: string | null
          created_at: string
          created_by: string | null
          currency: string | null
          description: string | null
          details: NonNullable<Json>
          id: string
          name: string
          pain_points: string[]
          price: number | null
          source_url: string | null
          target_customer: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          benefits?: string[]
          brand?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          description?: string | null
          details?: NonNullable<Json>
          id?: string
          name: string
          pain_points?: string[]
          price?: number | null
          source_url?: string | null
          target_customer?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          benefits?: string[]
          brand?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          description?: string | null
          details?: NonNullable<Json>
          id?: string
          name?: string
          pain_points?: string[]
          price?: number | null
          source_url?: string | null
          target_customer?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "products_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          analytics_consent: string | null
          analytics_consent_at: string | null
          avatar_url: string | null
          created_at: string
          default_workspace_id: string | null
          email: string | null
          full_name: string | null
          id: string
          job_role: Database["public"]["Enums"]["job_role"] | null
          onboarded_at: string | null
          suspended_at: string | null
          suspended_reason: string | null
          updated_at: string
          whats_new_seen: string | null
        }
        ComputedFields: never
        Insert: {
          analytics_consent?: string | null
          analytics_consent_at?: string | null
          avatar_url?: string | null
          created_at?: string
          default_workspace_id?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          job_role?: Database["public"]["Enums"]["job_role"] | null
          onboarded_at?: string | null
          suspended_at?: string | null
          suspended_reason?: string | null
          updated_at?: string
          whats_new_seen?: string | null
        }
        Update: {
          analytics_consent?: string | null
          analytics_consent_at?: string | null
          avatar_url?: string | null
          created_at?: string
          default_workspace_id?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          job_role?: Database["public"]["Enums"]["job_role"] | null
          onboarded_at?: string | null
          suspended_at?: string | null
          suspended_reason?: string | null
          updated_at?: string
          whats_new_seen?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_default_workspace_id_fkey"
            columns: ["default_workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "profiles_default_workspace_id_fkey"
            columns: ["default_workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          workspace_id: string
        }
        Update: {
          code?: string
          created_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_codes_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "referral_codes_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          created_at: string
          id: string
          referred_ledger_id: string | null
          referred_user_id: string | null
          referred_workspace_id: string
          referrer_ledger_id: string | null
          referrer_workspace_id: string
          refusal: string | null
          rewarded_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          referred_ledger_id?: string | null
          referred_user_id?: string | null
          referred_workspace_id: string
          referrer_ledger_id?: string | null
          referrer_workspace_id: string
          refusal?: string | null
          rewarded_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          referred_ledger_id?: string | null
          referred_user_id?: string | null
          referred_workspace_id?: string
          referrer_ledger_id?: string | null
          referrer_workspace_id?: string
          refusal?: string | null
          rewarded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_referred_ledger_id_fkey"
            columns: ["referred_ledger_id"]
            isOneToOne: false
            referencedRelation: "credit_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referred_user_id_fkey"
            columns: ["referred_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referred_workspace_id_fkey"
            columns: ["referred_workspace_id"]
            isOneToOne: true
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "referrals_referred_workspace_id_fkey"
            columns: ["referred_workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_ledger_id_fkey"
            columns: ["referrer_ledger_id"]
            isOneToOne: false
            referencedRelation: "credit_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_workspace_id_fkey"
            columns: ["referrer_workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "referrals_referrer_workspace_id_fkey"
            columns: ["referrer_workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      render_tasks: {
        Row: {
          ad_project_id: string | null
          ad_variant_id: string
          attempts: number
          captions: Json | null
          created_at: string
          duration_seconds: number | null
          error: string | null
          finished_at: string | null
          format: Database["public"]["Enums"]["ad_format"]
          heartbeat_at: string | null
          id: string
          input: NonNullable<Json>
          kind: string
          output_key: string | null
          poster_key: string | null
          retry_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          updated_at: string
          worker_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          ad_project_id?: string | null
          ad_variant_id: string
          attempts?: number
          captions?: Json | null
          created_at?: string
          duration_seconds?: number | null
          error?: string | null
          finished_at?: string | null
          format: Database["public"]["Enums"]["ad_format"]
          heartbeat_at?: string | null
          id?: string
          input?: NonNullable<Json>
          kind?: string
          output_key?: string | null
          poster_key?: string | null
          retry_at?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          worker_id?: string | null
          workspace_id: string
        }
        Update: {
          ad_project_id?: string | null
          ad_variant_id?: string
          attempts?: number
          captions?: Json | null
          created_at?: string
          duration_seconds?: number | null
          error?: string | null
          finished_at?: string | null
          format?: Database["public"]["Enums"]["ad_format"]
          heartbeat_at?: string | null
          id?: string
          input?: NonNullable<Json>
          kind?: string
          output_key?: string | null
          poster_key?: string | null
          retry_at?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          worker_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "render_tasks_ad_project_fk"
            columns: ["ad_project_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "ad_projects"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "render_tasks_ad_variant_id_workspace_id_fkey"
            columns: ["ad_variant_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "ad_variants"
            referencedColumns: ["id", "workspace_id"]
          },
        ]
      }
      reports: {
        Row: {
          ad_variant_id: string | null
          content_url: string | null
          created_at: string
          details: string | null
          id: string
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_email: string | null
          reporter_id: string | null
          reporter_ip_hash: string | null
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          share_id: string | null
          status: Database["public"]["Enums"]["report_status"]
          updated_at: string
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          ad_variant_id?: string | null
          content_url?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_email?: string | null
          reporter_id?: string | null
          reporter_ip_hash?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          share_id?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          updated_at?: string
          workspace_id?: string | null
        }
        Update: {
          ad_variant_id?: string | null
          content_url?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason?: Database["public"]["Enums"]["report_reason"]
          reporter_email?: string | null
          reporter_id?: string | null
          reporter_ip_hash?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          share_id?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          updated_at?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_ad_variant_id_fkey"
            columns: ["ad_variant_id"]
            isOneToOne: false
            referencedRelation: "ad_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "reports_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_images: {
        Row: {
          aspect: string | null
          content_type: string | null
          created_at: string
          created_by: string | null
          duration_seconds: number | null
          error: string | null
          height: number | null
          id: string
          job_id: string | null
          kind: string
          position: number
          preset: string | null
          product_id: string | null
          ready_at: string | null
          set_id: string | null
          source_image_id: string | null
          status: string
          storage_key: string | null
          width: number | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          aspect?: string | null
          content_type?: string | null
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          error?: string | null
          height?: number | null
          id?: string
          job_id?: string | null
          kind: string
          position?: number
          preset?: string | null
          product_id?: string | null
          ready_at?: string | null
          set_id?: string | null
          source_image_id?: string | null
          status?: string
          storage_key?: string | null
          width?: number | null
          workspace_id: string
        }
        Update: {
          aspect?: string | null
          content_type?: string | null
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          error?: string | null
          height?: number | null
          id?: string
          job_id?: string | null
          kind?: string
          position?: number
          preset?: string | null
          product_id?: string | null
          ready_at?: string | null
          set_id?: string | null
          source_image_id?: string | null
          status?: string
          storage_key?: string | null
          width?: number | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_images_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_images_source_image_id_fkey"
            columns: ["source_image_id"]
            isOneToOne: false
            referencedRelation: "studio_images"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "studio_images_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "studio_images_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          canceled_at: string | null
          created_at: string
          currency: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan_id: string
          provider: string
          provider_customer_id: string | null
          provider_subscription_id: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          currency: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_id: string
          provider: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_id?: string
          provider?: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "subscriptions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      trial_claims: {
        Row: {
          created_at: string
          email_hash: string
          google_hash: string | null
          id: string
          ip_hash: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_hash: string
          google_hash?: string | null
          id?: string
          ip_hash?: string | null
          workspace_id?: string | null
        }
        Update: {
          created_at?: string
          email_hash?: string
          google_hash?: string | null
          id?: string
          ip_hash?: string | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trial_claims_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "trial_claims_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      voices: {
        Row: {
          accent: string | null
          created_at: string
          enabled: boolean
          gender: string | null
          id: string
          language: Database["public"]["Enums"]["ad_language"]
          language_boost: string
          model_id: string | null
          name: string
          preview_audio_key: string | null
          provider: string
          provider_voice_id: string
          sample_text: string | null
          sort_order: number
          style: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent?: string | null
          created_at?: string
          enabled?: boolean
          gender?: string | null
          id?: string
          language: Database["public"]["Enums"]["ad_language"]
          language_boost?: string
          model_id?: string | null
          name: string
          preview_audio_key?: string | null
          provider: string
          provider_voice_id: string
          sample_text?: string | null
          sort_order?: number
          style?: string | null
          updated_at?: string
        }
        Update: {
          accent?: string | null
          created_at?: string
          enabled?: boolean
          gender?: string | null
          id?: string
          language?: Database["public"]["Enums"]["ad_language"]
          language_boost?: string
          model_id?: string | null
          name?: string
          preview_audio_key?: string | null
          provider?: string
          provider_voice_id?: string
          sample_text?: string | null
          sort_order?: number
          style?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "voices_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["workspace_role"]
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspace_credit_balance"
            referencedColumns: ["workspace_id"]
          },
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          category: string | null
          closed_at: string | null
          country: string | null
          created_at: string
          created_by: string | null
          currency: string
          gstin: string | null
          id: string
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          closed_at?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          gstin?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          closed_at?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          gstin?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      workspace_credit_balance: {
        Row: {
          balance: number | null
          last_change_at: string | null
          reserved: number | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      admin_daily_stats: {
        Args: { p_from: string; p_to: string }
        Returns: {
          ads_ready: number
          day: string
          jobs_failed: number
          jobs_finished: number
          provider_cost_usd: number
          revenue_inr_minor: number
          revenue_usd_minor: number
          signups: number
        }[]
      }
      admin_model_stats: {
        Args: { p_since: string }
        Returns: {
          cost_usd: number
          failed: number
          finished: number
          model_id: string
          name: string
          slug: string
          type: Database["public"]["Enums"]["model_type"]
        }[]
      }
      admin_refund_job: {
        Args: { p_actor_id: string; p_job_id: string; p_note: string }
        Returns: {
          balance: number
          ledger_id: string
          refunded: number
        }[]
      }
      admin_totals: {
        Args: { p_now: string; p_stuck_minutes?: number }
        Returns: {
          active_workspaces_30d: number
          active_workspaces_7d: number
          open_reports: number
          paying_workspaces: number
          stuck_jobs: number
          suspended_users: number
          users: number
          workspaces: number
        }[]
      }
      cancel_subscription: {
        Args: {
          p_actor?: string
          p_immediately: boolean
          p_workspace_id: string
        }
        Returns: {
          cancel_at_period_end: boolean
          current_period_end: string
          status: Database["public"]["Enums"]["subscription_status"]
          subscription_id: string
        }[]
      }
      claim_email: {
        Args: { p_id: string; p_max_attempts?: number }
        Returns: {
          attempts: number
          created_at: string
          dedupe_key: string
          id: string
          last_error: string | null
          props: NonNullable<Json>
          provider_message_id: string | null
          send_after: string
          sent_at: string | null
          status: Database["public"]["Enums"]["email_status"]
          template: string
          to_email: string
          updated_at: string
          user_id: string | null
          workspace_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "email_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_render_task: {
        Args: {
          p_max_attempts?: number
          p_stale_after?: string
          p_worker_id: string
        }
        Returns: {
          ad_project_id: string | null
          ad_variant_id: string
          attempts: number
          captions: Json | null
          created_at: string
          duration_seconds: number | null
          error: string | null
          finished_at: string | null
          format: Database["public"]["Enums"]["ad_format"]
          heartbeat_at: string | null
          id: string
          input: NonNullable<Json>
          kind: string
          output_key: string | null
          poster_key: string | null
          retry_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          updated_at: string
          worker_id: string | null
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "render_tasks"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      close_ended_subscriptions: {
        Args: { p_grace_days: number; p_now?: string }
        Returns: {
          status: Database["public"]["Enums"]["subscription_status"]
          subscription_id: string
          workspace_id: string
        }[]
      }
      commit_credits: {
        Args: { p_job_id: string }
        Returns: {
          already_committed: boolean
          balance: number
          ledger_id: string
        }[]
      }
      complete_onboarding: {
        Args: {
          p_category: string
          p_country: string
          p_currency: string
          p_declarations: Json
          p_email_hash: string
          p_full_name: string
          p_google_hash: string
          p_ip?: unknown
          p_ip_hash: string
          p_job_role: Database["public"]["Enums"]["job_role"]
          p_max_trials_per_ip: number
          p_trial_credits: number
          p_user_agent?: string
          p_user_id: string
          p_workspace_name: string
        }
        Returns: {
          trial_granted: boolean
          trial_refusal: string
          workspace_id: string
        }[]
      }
      delete_account: {
        Args: { p_actor?: string; p_user_id: string }
        Returns: {
          closed: boolean
          workspace_id: string
        }[]
      }
      due_emails: {
        Args: { p_limit?: number; p_max_attempts?: number }
        Returns: {
          id: string
        }[]
      }
      email_monthly_usage: {
        Args: { p_from: string; p_to: string }
        Returns: {
          ads_ready: number
          balance: number
          credits_added: number
          credits_used: number
          images_ready: number
          workspace_id: string
        }[]
      }
      ensure_referral_code: {
        Args: { p_candidate: string; p_workspace_id: string }
        Returns: string
      }
      expire_credits: {
        Args: { p_now?: string; p_workspace_id: string }
        Returns: number
      }
      expire_due_credits: {
        Args: { p_now?: string }
        Returns: {
          expired: number
          workspace_id: string
        }[]
      }
      file_ad_report: {
        Args: {
          p_content_url?: string
          p_details: string
          p_email: string
          p_ip_hash: string
          p_reason: Database["public"]["Enums"]["report_reason"]
          p_share_id: string
          p_variant_id: string
        }
        Returns: string
      }
      finish_email: {
        Args: {
          p_error?: string
          p_id: string
          p_message_id?: string
          p_status: Database["public"]["Enums"]["email_status"]
        }
        Returns: undefined
      }
      finish_job: {
        Args: {
          p_cost_usd?: number
          p_error?: string
          p_job_id: string
          p_output?: Json
          p_succeeded: boolean
        }
        Returns: {
          changed: boolean
          credits: number
          status: Database["public"]["Enums"]["job_status"]
        }[]
      }
      finish_render_task: {
        Args: {
          p_captions?: Json
          p_duration_seconds?: number
          p_error?: string
          p_max_attempts?: number
          p_ok: boolean
          p_output_key?: string
          p_poster_key?: string
          p_task_id: string
          p_worker_id: string
        }
        Returns: {
          changed: boolean
          status: Database["public"]["Enums"]["job_status"]
          will_retry: boolean
        }[]
      }
      get_balance: { Args: { p_workspace_id: string }; Returns: number }
      grant_credits: {
        Args: {
          p_amount: number
          p_note: string
          p_payment_id?: string
          p_type: Database["public"]["Enums"]["credit_entry_type"]
          p_workspace_id: string
        }
        Returns: {
          already_granted: boolean
          balance: number
          ledger_id: string
        }[]
      }
      has_trial_only: { Args: { p_workspace_id: string }; Returns: boolean }
      has_workspace_role: {
        Args: {
          roles: Database["public"]["Enums"]["workspace_role"][]
          ws: string
        }
        Returns: boolean
      }
      heartbeat_render_task: {
        Args: { p_task_id: string; p_worker_id: string }
        Returns: boolean
      }
      is_workspace_member: { Args: { ws: string }; Returns: boolean }
      record_plan_payment: {
        Args: {
          p_actor?: string
          p_amount_minor: number
          p_credits: number
          p_credits_expire_at: string
          p_currency: string
          p_note: string
          p_period_end: string
          p_period_start: string
          p_plan_id: string
          p_provider: string
          p_provider_payment_id: string
          p_provider_subscription_id: string
          p_workspace_id: string
        }
        Returns: {
          already_recorded: boolean
          balance: number
          ledger_id: string
          payment_id: string
          subscription_id: string
        }[]
      }
      record_referral: {
        Args: {
          p_code: string
          p_referred_user_id: string
          p_referred_workspace_id: string
        }
        Returns: string
      }
      record_topup_payment: {
        Args: {
          p_actor?: string
          p_amount_minor: number
          p_credits: number
          p_credits_expire_at: string
          p_currency: string
          p_note: string
          p_provider: string
          p_provider_payment_id: string
          p_workspace_id: string
        }
        Returns: {
          already_recorded: boolean
          balance: number
          ledger_id: string
          payment_id: string
        }[]
      }
      redeem_invite_code: {
        Args: { p_code: string; p_user_id: string; p_workspace_id: string }
        Returns: {
          balance: number
          credits: number
        }[]
      }
      refund_credits: {
        Args: { p_job_id: string; p_reason: string }
        Returns: {
          already_refunded: boolean
          balance: number
          ledger_id: string
          refunded: number
        }[]
      }
      release_render_task: {
        Args: { p_task_id: string; p_worker_id: string }
        Returns: boolean
      }
      rerender_ad_captions: {
        Args: { p_cues: Json; p_max_rerenders: number; p_variant_id: string }
        Returns: number
      }
      reserve_credits: {
        Args: { p_amount: number; p_job_id: string; p_workspace_id: string }
        Returns: {
          balance: number
          ledger_id: string
          watermark: boolean
        }[]
      }
      reward_referral: {
        Args: {
          p_credits: number
          p_max_rewards: number
          p_referred_workspace_id: string
        }
        Returns: boolean
      }
      save_product_images: {
        Args: { p_image_ids: string[]; p_product_id: string }
        Returns: string[]
      }
      set_default_brand_kit: { Args: { p_kit_id: string }; Returns: undefined }
      start_job: {
        Args: { p_job_id: string; p_provider_request_id: string }
        Returns: {
          status: Database["public"]["Enums"]["job_status"]
        }[]
      }
      studio_size: { Args: { value: Json }; Returns: number }
    }
    Enums: {
      ad_format: "9:16" | "4:5" | "1:1"
      ad_language:
        | "english"
        | "hindi"
        | "hinglish"
        | "tamil"
        | "telugu"
        | "bengali"
        | "marathi"
      ad_tier: "standard" | "hd" | "premium"
      ai_provider: "fal" | "prodia" | "openrouter"
      credit_entry_type:
        | "topup"
        | "reserve"
        | "commit"
        | "refund"
        | "trial"
        | "grant"
        | "expire"
        | "bonus"
      email_status: "pending" | "sending" | "sent" | "failed" | "skipped"
      job_kind:
        | "script"
        | "voice"
        | "avatar"
        | "broll"
        | "lipsync"
        | "image"
        | "transcript"
      job_role: "brand_owner" | "marketer" | "agency"
      job_status: "queued" | "running" | "succeeded" | "failed"
      model_type:
        | "avatar"
        | "lipsync"
        | "voice"
        | "video"
        | "image"
        | "text"
        | "transcription"
        | "background_removal"
        | "upscale"
        | "animation"
        | "safety_check"
        | "frame_extract"
      model_unit: "second" | "character" | "image" | "request" | "token"
      payment_status: "pending" | "succeeded" | "failed" | "refunded"
      project_status: "draft" | "active" | "archived"
      report_reason:
        | "impersonation"
        | "misleading_claims"
        | "hate_or_harassment"
        | "sexual_content"
        | "copyright"
        | "other"
      report_status: "open" | "reviewing" | "resolved" | "dismissed"
      subscription_status:
        | "trialing"
        | "active"
        | "past_due"
        | "canceled"
        | "expired"
      variant_kind: "original" | "hook" | "translation"
      variant_status:
        | "draft"
        | "queued"
        | "generating"
        | "rendering"
        | "ready"
        | "failed"
      workspace_role: "owner" | "admin" | "member"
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
      ad_format: ["9:16", "4:5", "1:1"],
      ad_language: [
        "english",
        "hindi",
        "hinglish",
        "tamil",
        "telugu",
        "bengali",
        "marathi",
      ],
      ad_tier: ["standard", "hd", "premium"],
      ai_provider: ["fal", "prodia", "openrouter"],
      credit_entry_type: [
        "topup",
        "reserve",
        "commit",
        "refund",
        "trial",
        "grant",
        "expire",
        "bonus",
      ],
      email_status: ["pending", "sending", "sent", "failed", "skipped"],
      job_kind: [
        "script",
        "voice",
        "avatar",
        "broll",
        "lipsync",
        "image",
        "transcript",
      ],
      job_role: ["brand_owner", "marketer", "agency"],
      job_status: ["queued", "running", "succeeded", "failed"],
      model_type: [
        "avatar",
        "lipsync",
        "voice",
        "video",
        "image",
        "text",
        "transcription",
        "background_removal",
        "upscale",
        "animation",
        "safety_check",
        "frame_extract",
      ],
      model_unit: ["second", "character", "image", "request", "token"],
      payment_status: ["pending", "succeeded", "failed", "refunded"],
      project_status: ["draft", "active", "archived"],
      report_reason: [
        "impersonation",
        "misleading_claims",
        "hate_or_harassment",
        "sexual_content",
        "copyright",
        "other",
      ],
      report_status: ["open", "reviewing", "resolved", "dismissed"],
      subscription_status: [
        "trialing",
        "active",
        "past_due",
        "canceled",
        "expired",
      ],
      variant_kind: ["original", "hook", "translation"],
      variant_status: [
        "draft",
        "queued",
        "generating",
        "rendering",
        "ready",
        "failed",
      ],
      workspace_role: ["owner", "admin", "member"],
    },
  },
} as const
