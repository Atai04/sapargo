export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: "tourist" | "driver" | "host" | "admin";
          full_name: string | null;
          phone: string | null;
          telegram_chat_id: string | null;
          preferred_locale: string;
          preferred_currency: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: "tourist" | "driver" | "host" | "admin";
          full_name?: string | null;
          phone?: string | null;
          telegram_chat_id?: string | null;
          preferred_locale?: string;
          preferred_currency?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          role?: "tourist" | "driver" | "host" | "admin";
          full_name?: string | null;
          phone?: string | null;
          telegram_chat_id?: string | null;
          preferred_locale?: string;
          preferred_currency?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      destinations: {
        Row: {
          id: string;
          slug: string;
          name_i18n: Json;
          summary_i18n: Json;
          region: string | null;
          requires_border_permit: boolean;
          permit_zone_code: string | null;
          vehicle_requirement: "4x4_required" | "sedan_ok" | "hiking_only" | null;
          road_status: "open" | "caution" | "closed_snow";
          best_months: number[] | null;
          latitude: number | null;
          longitude: number | null;
          offline_bundle_url: string | null;
          offline_bundle_size_mb: number | null;
          fair_prices_json: Json | null;
          cover_image_url: string | null;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name_i18n: Json;
          summary_i18n: Json;
          region?: string | null;
          requires_border_permit?: boolean;
          permit_zone_code?: string | null;
          vehicle_requirement?: "4x4_required" | "sedan_ok" | "hiking_only" | null;
          road_status?: "open" | "caution" | "closed_snow";
          best_months?: number[] | null;
          latitude?: number | null;
          longitude?: number | null;
          offline_bundle_url?: string | null;
          offline_bundle_size_mb?: number | null;
          fair_prices_json?: Json | null;
          cover_image_url?: string | null;
          is_published?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["destinations"]["Insert"]>;
        Relationships: [];
      };
      border_permit_requests: {
        Row: {
          id: string;
          user_id: string;
          zone_code: string;
          entry_date: string;
          exit_date: string;
          travelers_count: number;
          travelers_data: Json;
          passport_storage_paths: string[];
          status: "draft" | "paid" | "submitted_to_agency" | "approved" | "rejected";
          approved_pdf_path: string | null;
          approved_at: string | null;
          passports_purged_at: string | null;
          total_amount_usd: number | null;
          agency_cost_usd: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          zone_code: string;
          entry_date: string;
          exit_date: string;
          travelers_count: number;
          travelers_data: Json;
          passport_storage_paths?: string[];
          status?: "draft" | "paid" | "submitted_to_agency" | "approved" | "rejected";
          approved_pdf_path?: string | null;
          approved_at?: string | null;
          passports_purged_at?: string | null;
          total_amount_usd?: number | null;
          agency_cost_usd?: number | null;
        };
        Update: Partial<Database["public"]["Tables"]["border_permit_requests"]["Insert"]>;
        Relationships: [];
      };
      drivers: {
        Row: {
          id: string;
          profile_id: string;
          vehicle_model: string;
          vehicle_plate: string;
          seat_capacity: number;
          languages: string[];
          vehicle_photos: string[];
          is_verified: boolean;
          rating_avg: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          vehicle_model: string;
          vehicle_plate: string;
          seat_capacity: number;
          languages?: string[];
          vehicle_photos?: string[];
          is_verified?: boolean;
          rating_avg?: number;
        };
        Update: Partial<Database["public"]["Tables"]["drivers"]["Insert"]>;
        Relationships: [];
      };
      shared_rides: {
        Row: {
          id: string;
          destination_id: string;
          driver_id: string | null;
          created_by: string;
          departure_city: string;
          departure_date: string;
          return_date: string | null;
          total_seats: number;
          booked_seats: number;
          total_vehicle_price_usd: number;
          price_per_seat_usd: number;
          commission_rate: number;
          status: "open" | "confirmed" | "full" | "in_progress" | "completed" | "cancelled";
          notes_i18n: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          destination_id: string;
          driver_id?: string | null;
          created_by: string;
          departure_city: string;
          departure_date: string;
          return_date?: string | null;
          total_seats: number;
          booked_seats?: number;
          total_vehicle_price_usd: number;
          price_per_seat_usd: number;
          commission_rate?: number;
          status?: "open" | "confirmed" | "full" | "in_progress" | "completed" | "cancelled";
          notes_i18n?: Json | null;
        };
        Update: Partial<Database["public"]["Tables"]["shared_rides"]["Insert"]>;
        Relationships: [];
      };
      ride_bookings: {
        Row: {
          id: string;
          ride_id: string;
          user_id: string;
          seats_booked: number;
          deposit_paid_usd: number;
          remaining_cash_usd: number;
          status: "pending_payment" | "paid" | "driver_confirmed" | "cancelled" | "refunded";
          contact_unlocked: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          ride_id: string;
          user_id: string;
          seats_booked: number;
          deposit_paid_usd: number;
          remaining_cash_usd: number;
          status?: "pending_payment" | "paid" | "driver_confirmed" | "cancelled" | "refunded";
          contact_unlocked?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["ride_bookings"]["Insert"]>;
        Relationships: [];
      };
      stays_and_experiences: {
        Row: {
          id: string;
          host_id: string;
          destination_id: string;
          category:
            | "yurt_camp"
            | "guesthouse"
            | "glamping"
            | "horse_trek"
            | "eagle_hunt"
            | "workshop";
          title_i18n: Json;
          description_i18n: Json;
          amenities_json: Json | null;
          price_per_person_usd: number;
          photos: string[];
          is_verified: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          host_id: string;
          destination_id: string;
          category:
            | "yurt_camp"
            | "guesthouse"
            | "glamping"
            | "horse_trek"
            | "eagle_hunt"
            | "workshop";
          title_i18n: Json;
          description_i18n: Json;
          amenities_json?: Json | null;
          price_per_person_usd: number;
          photos?: string[];
          is_verified?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["stays_and_experiences"]["Insert"]>;
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          entity_type: "border_permit" | "ride_booking" | "stay_booking" | "pro_kit";
          entity_id: string;
          provider: "sandbox" | "freedompay" | "stripe" | "revenuecat";
          provider_payment_id: string | null;
          amount_usd: number;
          platform_fee_usd: number;
          status: "pending" | "succeeded" | "failed" | "refunded";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          entity_type: "border_permit" | "ride_booking" | "stay_booking" | "pro_kit";
          entity_id: string;
          provider: "sandbox" | "freedompay" | "stripe" | "revenuecat";
          provider_payment_id?: string | null;
          amount_usd: number;
          platform_fee_usd: number;
          status?: "pending" | "succeeded" | "failed" | "refunded";
        };
        Update: Partial<Database["public"]["Tables"]["payments"]["Insert"]>;
        Relationships: [];
      };
      site_visits: {
        Row: {
          id: string;
          visitor_id: string;
          session_id: string;
          path: string;
          locale: string;
          device_type: "mobile" | "tablet" | "desktop";
          referrer: string | null;
          user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          visitor_id: string;
          session_id: string;
          path: string;
          locale?: string;
          device_type?: "mobile" | "tablet" | "desktop";
          referrer?: string | null;
          user_id?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["site_visits"]["Insert"]>;
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          user_id: string;
          target_type: "app" | "destination" | "stay" | "driver";
          target_slug: string;
          rating: number;
          comment: string;
          author_name: string;
          locale: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          target_type: "app" | "destination" | "stay" | "driver";
          target_slug: string;
          rating: number;
          comment: string;
          author_name?: string;
          locale?: string;
        };
        Update: Partial<Database["public"]["Tables"]["reviews"]["Insert"]>;
        Relationships: [];
      };
      supplier_applications: {
        Row: {
          id: string;
          role: "driver_4x4" | "yurt_host";
          full_name: string;
          phone: string;
          asset_name: string;
          region: string;
          locale: string;
          status: "pending" | "approved" | "rejected";
          admin_notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          role: "driver_4x4" | "yurt_host";
          full_name: string;
          phone: string;
          asset_name?: string;
          region?: string;
          locale?: string;
          status?: "pending" | "approved" | "rejected";
          admin_notes?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["supplier_applications"]["Insert"]>;
        Relationships: [];
      };
      airport_transfers: {
        Row: {
          id: string;
          booking_ref: string;
          traveler_name: string;
          contact_phone: string;
          contact_email: string | null;
          flight_number: string;
          arrival_datetime: string;
          passengers_count: number;
          luggage_count: number;
          hotel_name_address: string;
          vehicle_class: "sedan" | "comfort_minivan" | "vip_4x4";
          estimated_price_usd: number;
          notes: string;
          locale: string;
          status: "pending" | "confirmed" | "completed" | "cancelled";
          assigned_driver_name: string | null;
          assigned_driver_phone: string | null;
          assigned_car_brand: string | null;
          assigned_car_plate: string | null;
          assigned_car_photo_url: string | null;
          admin_note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_ref: string;
          traveler_name: string;
          contact_phone: string;
          contact_email?: string | null;
          flight_number: string;
          arrival_datetime: string;
          passengers_count?: number;
          luggage_count?: number;
          hotel_name_address: string;
          vehicle_class?: "sedan" | "comfort_minivan" | "vip_4x4";
          estimated_price_usd?: number;
          notes?: string;
          locale?: string;
          status?: "pending" | "confirmed" | "completed" | "cancelled";
          assigned_driver_name?: string | null;
          assigned_driver_phone?: string | null;
          assigned_car_brand?: string | null;
          assigned_car_plate?: string | null;
          assigned_car_photo_url?: string | null;
          admin_note?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["airport_transfers"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      get_driver_contact_for_booking: {
        Args: { p_booking_id: string };
        Returns: {
          driver_name: string | null;
          driver_phone: string | null;
          driver_telegram_chat_id: string | null;
          vehicle_model: string | null;
          vehicle_plate: string | null;
        }[];
      };
      create_ride_booking_atomic: {
        Args: {
          p_ride_id: string;
          p_seats_booked: number;
          p_deposit_paid_usd: number;
          p_remaining_cash_usd: number;
        };
        Returns: string;
      };
      confirm_sandbox_payment: {
        Args: {
          p_entity_type: string;
          p_entity_id: string;
          p_provider_payment_id: string;
          p_amount_usd: number;
          p_platform_fee_usd: number;
        };
        Returns: string;
      };
      confirm_ride_driver_sandbox: {
        Args: { p_booking_id: string };
        Returns: boolean;
      };
      record_site_visit: {
        Args: {
          p_visitor_id: string;
          p_session_id: string;
          p_path: string;
          p_locale?: string;
          p_device_type?: string;
          p_referrer?: string | null;
        };
        Returns: undefined;
      };
      get_admin_visit_stats: {
        Args: Record<string, never>;
        Returns: Json;
      };
      record_user_login: {
        Args: {
          p_locale?: string;
          p_device_type?: string;
        };
        Returns: undefined;
      };
      get_admin_user_stats: {
        Args: Record<string, never>;
        Returns: Json;
      };
      get_airport_transfer_by_ref: {
        Args: { p_ref: string };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
  };
}
