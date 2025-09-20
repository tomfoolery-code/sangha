import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Client-side Supabase client
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey)

// Database types (will be updated as we build the schema)
export type Database = {
  public: {
    Tables: {
      check_ins: {
        Row: {
          id: string
          user_id: string
          group_id: string | null
          check_in_type: 'am' | 'pm'
          mental_rating: number
          mental_note: string | null
          emotional_rating: number
          emotional_note: string | null
          physical_rating: number
          physical_note: string | null
          social_rating: number
          social_note: string | null
          spiritual_rating: number
          spiritual_note: string | null
          journal_entry: string
          is_private: boolean
          reaction_count: number
          comment_count: number
          status: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          group_id?: string | null
          check_in_type: 'am' | 'pm'
          mental_rating: number
          mental_note?: string | null
          emotional_rating: number
          emotional_note?: string | null
          physical_rating: number
          physical_note?: string | null
          social_rating: number
          social_note?: string | null
          spiritual_rating: number
          spiritual_note?: string | null
          journal_entry: string
          is_private?: boolean
          reaction_count?: number
          comment_count?: number
          status?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          group_id?: string | null
          check_in_type?: 'am' | 'pm'
          mental_rating?: number
          mental_note?: string | null
          emotional_rating?: number
          emotional_note?: string | null
          physical_rating?: number
          physical_note?: string | null
          social_rating?: number
          social_note?: string | null
          spiritual_rating?: number
          spiritual_note?: string | null
          journal_entry?: string
          is_private?: boolean
          reaction_count?: number
          comment_count?: number
          status?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      user_profiles: {
        Row: {
          id: string
          email: string
          first_name: string | null
          last_name: string | null
          sobriety_date: string | null
          treatment_start_date: string | null
          treatment_end_date: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          phone_number: string | null
          profile_picture_url: string | null
          days_sober: number
          login_streak: number
          last_login: string | null
          is_online: boolean
          onboarding_completed: boolean
          facility_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          first_name?: string | null
          last_name?: string | null
          sobriety_date?: string | null
          treatment_start_date?: string | null
          treatment_end_date?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          phone_number?: string | null
          profile_picture_url?: string | null
          days_sober?: number
          login_streak?: number
          last_login?: string | null
          is_online?: boolean
          onboarding_completed?: boolean
          facility_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          first_name?: string | null
          last_name?: string | null
          sobriety_date?: string | null
          treatment_start_date?: string | null
          treatment_end_date?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          phone_number?: string | null
          profile_picture_url?: string | null
          days_sober?: number
          login_streak?: number
          last_login?: string | null
          is_online?: boolean
          onboarding_completed?: boolean
          facility_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
