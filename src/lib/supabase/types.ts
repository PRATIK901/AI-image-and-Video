export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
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
          status: Database["public"]["Enums"]["project_status"]
          template: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          brand_kit_id?: string | null
          created_at?: string
          created_by?: string | null
          hook_style?: string | null
          id?: string
          name: string
          product_id?: string | null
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
          status?: Database["public"]["Enums"]["project_status"]
          template?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      ad_variants: {
        Row: {
          ai_label_embedded: boolean
          created_at: string
          created_by: string | null
          duration_seconds: number | null
          error: string | null
          formats: Database["public"]["Enums"]["ad_format"][]
          hook_text: string | null
          id: string
          kind: Database["public"]["Enums"]["variant_kind"]
          language: Database["public"]["Enums"]["ad_language"]
          outputs: Json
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
        Insert: {
          ai_label_embedded?: boolean
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          error?: string | null
          formats?: Database["public"]["Enums"]["ad_format"][]
          hook_text?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["variant_kind"]
          language?: Database["public"]["Enums"]["ad_language"]
          outputs?: Json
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
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          error?: string | null
          formats?: Database["public"]["Enums"]["ad_format"][]
          hook_text?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["variant_kind"]
          language?: Database["public"]["Enums"]["ad_language"]
          outputs?: Json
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
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json
          id: number
          ip_address: string | null
          target_id: string | null
          target_table: string | null
          workspace_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          ip_address?: string | null
          target_id?: string | null
          target_table?: string | null
          workspace_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          ip_address?: string | null
          target_id?: string | null
          target_table?: string | null
          workspace_id?: string | null
        }
        Relationships: []
      }
      brand_kits: {
        Row: {
          created_at: string
          default_language: Database["public"]["Enums"]["ad_language"]
          end_card_text: string | null
          font: string | null
          id: string
          is_default: boolean
          logo_key: string | null
          name: string
          primary_color: string | null
          secondary_color: string | null
          tone_of_voice: string | null
          updated_at: string
          website_url: string | null
          workspace_id: string
        }
        Insert: {
          created_at?: string
          default_language?: Database["public"]["Enums"]["ad_language"]
          end_card_text?: string | null
          font?: string | null
          id?: string
          is_default?: boolean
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
          created_at?: string
          default_language?: Database["public"]["Enums"]["ad_language"]
          end_card_text?: string | null
          font?: string | null
          id?: string
          is_default?: boolean
          logo_key?: string | null
          name?: string
          primary_color?: string | null
          secondary_color?: string | null
          tone_of_voice?: string | null
          updated_at?: string
          website_url?: string | null
          workspace_id?: string
        }
        Relationships: []
      }
      credit_ledger: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          job_id: string | null
          note: string | null
          payment_id: string | null
          type: Database["public"]["Enums"]["credit_entry_type"]
          workspace_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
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
          id?: string
          job_id?: string | null
          note?: string | null
          payment_id?: string | null
          type?: Database["public"]["Enums"]["credit_entry_type"]
          workspace_id?: string
        }
        Relationships: []
      }
      declarations: {
        Row: {
          accepted_at: string
          id: string
          ip_address: string | null
          kind: string
          user_agent: string | null
          user_id: string
          version: string
        }
        Insert: {
          accepted_at?: string
          id?: string
          ip_address?: string | null
          kind?: string
          user_agent?: string | null
          user_id: string
          version: string
        }
        Update: {
          accepted_at?: string
          id?: string
          ip_address?: string | null
          kind?: string
          user_agent?: string | null
          user_id?: string
          version?: string
        }
        Relationships: []
      }
      jobs: {
        Row: {
          ad_variant_id: string | null
          cost_usd: number | null
          created_at: string
          credits_reserved: number
          error: string | null
          finished_at: string | null
          id: string
          input: Json
          kind: Database["public"]["Enums"]["job_kind"]
          model_id: string
          output: Json | null
          provider: Database["public"]["Enums"]["ai_provider"]
          provider_request_id: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          updated_at: string
          workspace_id: string
        }
        Insert: {
          ad_variant_id?: string | null
          cost_usd?: number | null
          created_at?: string
          credits_reserved?: number
          error?: string | null
          finished_at?: string | null
          id?: string
          input?: Json
          kind: Database["public"]["Enums"]["job_kind"]
          model_id: string
          output?: Json | null
          provider: Database["public"]["Enums"]["ai_provider"]
          provider_request_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          ad_variant_id?: string | null
          cost_usd?: number | null
          created_at?: string
          credits_reserved?: number
          error?: string | null
          finished_at?: string | null
          id?: string
          input?: Json
          kind?: Database["public"]["Enums"]["job_kind"]
          model_id?: string
          output?: Json | null
          provider?: Database["public"]["Enums"]["ai_provider"]
          provider_request_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      models: {
        Row: {
          badge: string | null
          cost_usd_per_unit: number
          created_at: string
          credits: number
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
        Insert: {
          badge?: string | null
          cost_usd_per_unit: number
          created_at?: string
          credits: number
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
        Relationships: []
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
          provider_plan_ids: Json
          sort_order: number
          updated_at: string
        }
        Insert: {
          billing_interval?: string
          created_at?: string
          credits_per_period: number
          enabled?: boolean
          id: string
          name: string
          price_inr_paise: number
          price_usd_cents: number
          provider_plan_ids?: Json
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
          provider_plan_ids?: Json
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      presenters: {
        Row: {
          age_range: string | null
          consent_document_key: string | null
          created_at: string
          description: string | null
          enabled: boolean
          gender: string | null
          id: string
          is_ai_generated: boolean
          languages: Database["public"]["Enums"]["ad_language"][]
          name: string
          preview_image_key: string | null
          preview_video_key: string | null
          slug: string
          sort_order: number
          source_image_key: string
          updated_at: string
        }
        Insert: {
          age_range?: string | null
          consent_document_key?: string | null
          created_at?: string
          description?: string | null
          enabled?: boolean
          gender?: string | null
          id?: string
          is_ai_generated?: boolean
          languages?: Database["public"]["Enums"]["ad_language"][]
          name: string
          preview_image_key?: string | null
          preview_video_key?: string | null
          slug: string
          sort_order?: number
          source_image_key: string
          updated_at?: string
        }
        Update: {
          age_range?: string | null
          consent_document_key?: string | null
          created_at?: string
          description?: string | null
          enabled?: boolean
          gender?: string | null
          id?: string
          is_ai_generated?: boolean
          languages?: Database["public"]["Enums"]["ad_language"][]
          name?: string
          preview_image_key?: string | null
          preview_video_key?: string | null
          slug?: string
          sort_order?: number
          source_image_key?: string
          updated_at?: string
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
          storage_key: string
          width: number | null
          workspace_id: string
        }
        Insert: {
          created_at?: string
          height?: number | null
          id?: string
          is_ai_generated?: boolean
          product_id: string
          sort_order?: number
          source: string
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
          storage_key?: string
          width?: number | null
          workspace_id?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string | null
          created_at: string
          created_by: string | null
          currency: string | null
          description: string | null
          details: Json
          id: string
          name: string
          price: number | null
          source_url: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          description?: string | null
          details?: Json
          id?: string
          name: string
          price?: number | null
          source_url?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          description?: string | null
          details?: Json
          id?: string
          name?: string
          price?: number | null
          source_url?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          default_workspace_id: string | null
          email: string | null
          full_name: string | null
          id: string
          job_role: Database["public"]["Enums"]["job_role"] | null
          onboarded_at: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          default_workspace_id?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          job_role?: Database["public"]["Enums"]["job_role"] | null
          onboarded_at?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          default_workspace_id?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          job_role?: Database["public"]["Enums"]["job_role"] | null
          onboarded_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      render_tasks: {
        Row: {
          ad_variant_id: string
          attempts: number
          created_at: string
          error: string | null
          finished_at: string | null
          format: Database["public"]["Enums"]["ad_format"]
          id: string
          input: Json
          output_key: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          updated_at: string
          worker_id: string | null
          workspace_id: string
        }
        Insert: {
          ad_variant_id: string
          attempts?: number
          created_at?: string
          error?: string | null
          finished_at?: string | null
          format: Database["public"]["Enums"]["ad_format"]
          id?: string
          input?: Json
          output_key?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          worker_id?: string | null
          workspace_id: string
        }
        Update: {
          ad_variant_id?: string
          attempts?: number
          created_at?: string
          error?: string | null
          finished_at?: string | null
          format?: Database["public"]["Enums"]["ad_format"]
          id?: string
          input?: Json
          output_key?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          updated_at?: string
          worker_id?: string | null
          workspace_id?: string
        }
        Relationships: []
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
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["report_status"]
          updated_at: string
          workspace_id: string | null
        }
        Insert: {
          ad_variant_id?: string | null
          content_url?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_email?: string | null
          reporter_id?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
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
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          updated_at?: string
          workspace_id?: string | null
        }
        Relationships: []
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
        Relationships: []
      }
      voices: {
        Row: {
          accent: string | null
          created_at: string
          enabled: boolean
          gender: string | null
          id: string
          language: Database["public"]["Enums"]["ad_language"]
          name: string
          preview_audio_key: string | null
          provider: string
          provider_voice_id: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          accent?: string | null
          created_at?: string
          enabled?: boolean
          gender?: string | null
          id?: string
          language: Database["public"]["Enums"]["ad_language"]
          name: string
          preview_audio_key?: string | null
          provider: string
          provider_voice_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          accent?: string | null
          created_at?: string
          enabled?: boolean
          gender?: string | null
          id?: string
          language?: Database["public"]["Enums"]["ad_language"]
          name?: string
          preview_audio_key?: string | null
          provider?: string
          provider_voice_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      workspace_members: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["workspace_role"]
          updated_at: string
          user_id: string
          workspace_id: string
        }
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
        Relationships: []
      }
      workspaces: {
        Row: {
          category: string | null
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
        Insert: {
          category?: string | null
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
        Relationships: []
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
        Relationships: []
      }
    }
    Functions: {
      complete_onboarding: {
        Args: {
          p_user_id: string
          p_full_name: string
          p_job_role: Database["public"]["Enums"]["job_role"]
          p_workspace_name: string
          p_country: string
          p_currency: string
          p_category: string
          p_declarations: Json
          p_trial_credits: number
          p_ip?: string
          p_user_agent?: string
        }
        Returns: string
      }
      has_workspace_role: {
        Args: {
          ws: string
          roles: Database["public"]["Enums"]["workspace_role"][]
        }
        Returns: boolean
      }
      is_workspace_member: {
        Args: {
          ws: string
        }
        Returns: boolean
      }
    }
    Enums: {
      ad_format: "9:16" | "4:5" | "1:1"
      ad_language: "english" | "hindi" | "hinglish" | "tamil" | "telugu" | "bengali" | "marathi"
      ad_tier: "standard" | "hd" | "premium"
      ai_provider: "fal" | "prodia" | "openrouter"
      credit_entry_type: "topup" | "reserve" | "commit" | "refund" | "trial" | "grant"
      job_kind: "script" | "voice" | "avatar" | "broll" | "lipsync" | "image"
      job_role: "brand_owner" | "marketer" | "agency"
      job_status: "queued" | "running" | "succeeded" | "failed"
      model_type: "avatar" | "lipsync" | "voice" | "video" | "image" | "text"
      model_unit: "second" | "character" | "image" | "request" | "token"
      payment_status: "pending" | "succeeded" | "failed" | "refunded"
      project_status: "draft" | "active" | "archived"
      report_reason: "impersonation" | "misleading_claims" | "hate_or_harassment" | "sexual_content" | "copyright" | "other"
      report_status: "open" | "reviewing" | "resolved" | "dismissed"
      subscription_status: "trialing" | "active" | "past_due" | "canceled" | "expired"
      variant_kind: "original" | "hook" | "translation"
      variant_status: "draft" | "queued" | "generating" | "rendering" | "ready" | "failed"
      workspace_role: "owner" | "admin" | "member"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
