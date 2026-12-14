export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      account_lockouts: {
        Row: {
          email: string;
          locked_until: string;
          reason: string | null;
        };
        ComputedFields: never;
        Insert: {
          email: string;
          locked_until: string;
          reason?: string | null;
        };
        Update: {
          email?: string;
          locked_until?: string;
          reason?: string | null;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          actor_role: string | null;
          created_at: string;
          id: number;
          ip_address: unknown;
          new_data: Json | null;
          old_data: Json | null;
          record_id: string | null;
          table_name: string;
          user_agent: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          actor_role?: string | null;
          created_at?: string;
          id?: never;
          ip_address?: unknown;
          new_data?: Json | null;
          old_data?: Json | null;
          record_id?: string | null;
          table_name: string;
          user_agent?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          actor_role?: string | null;
          created_at?: string;
          id?: never;
          ip_address?: unknown;
          new_data?: Json | null;
          old_data?: Json | null;
          record_id?: string | null;
          table_name?: string;
          user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      customers: {
        Row: {
          account_status: string;
          address: string;
          birth_date: string;
          contact_email: string | null;
          contact_phone: string;
          created_at: string;
          customer_code: string;
          first_name: string;
          id: string;
          id_number: string;
          id_type: string;
          last_name: string;
          license_expiry: string;
          license_image_path: string | null;
          license_number: string;
          profile_id: string | null;
          updated_at: string;
          verification_status: string;
          verified_at: string | null;
          verified_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_status?: string;
          address: string;
          birth_date: string;
          contact_email?: string | null;
          contact_phone: string;
          created_at?: string;
          customer_code?: string;
          first_name: string;
          id?: string;
          id_number: string;
          id_type: string;
          last_name: string;
          license_expiry: string;
          license_image_path?: string | null;
          license_number: string;
          profile_id?: string | null;
          updated_at?: string;
          verification_status?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Update: {
          account_status?: string;
          address?: string;
          birth_date?: string;
          contact_email?: string | null;
          contact_phone?: string;
          created_at?: string;
          customer_code?: string;
          first_name?: string;
          id?: string;
          id_number?: string;
          id_type?: string;
          last_name?: string;
          license_expiry?: string;
          license_image_path?: string | null;
          license_number?: string;
          profile_id?: string | null;
          updated_at?: string;
          verification_status?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "customers_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "customers_verified_by_fkey";
            columns: ["verified_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      damage_photos: {
        Row: {
          caption: string | null;
          damage_report_id: string;
          id: string;
          storage_path: string;
          uploaded_at: string | null;
          uploaded_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          damage_report_id: string;
          id?: string;
          storage_path: string;
          uploaded_at?: string | null;
          uploaded_by?: string | null;
        };
        Update: {
          caption?: string | null;
          damage_report_id?: string;
          id?: string;
          storage_path?: string;
          uploaded_at?: string | null;
          uploaded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "damage_photos_damage_report_id_fkey";
            columns: ["damage_report_id"];
            isOneToOne: false;
            referencedRelation: "damage_reports";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "damage_photos_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      damage_reports: {
        Row: {
          created_at: string;
          description: string;
          estimated_cost: number | null;
          id: string;
          inspection_id: string | null;
          rental_id: string;
          report_code: string;
          responsible_employee: string;
          severity: string;
          status: string;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description: string;
          estimated_cost?: number | null;
          id?: string;
          inspection_id?: string | null;
          rental_id: string;
          report_code: string;
          responsible_employee: string;
          severity: string;
          status?: string;
          vehicle_id: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          estimated_cost?: number | null;
          id?: string;
          inspection_id?: string | null;
          rental_id?: string;
          report_code?: string;
          responsible_employee?: string;
          severity?: string;
          status?: string;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "damage_reports_inspection_id_fkey";
            columns: ["inspection_id"];
            isOneToOne: false;
            referencedRelation: "vehicle_inspections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "damage_reports_rental_id_fkey";
            columns: ["rental_id"];
            isOneToOne: false;
            referencedRelation: "rentals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "damage_reports_responsible_employee_fkey";
            columns: ["responsible_employee"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "damage_reports_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "damage_reports_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "damage_reports_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      inspection_items: {
        Row: {
          condition: string;
          id: string;
          inspection_id: string;
          item: string | null;
          remarks: string | null;
        };
        ComputedFields: never;
        Insert: {
          condition: string;
          id?: string;
          inspection_id: string;
          item?: string | null;
          remarks?: string | null;
        };
        Update: {
          condition?: string;
          id?: string;
          inspection_id?: string;
          item?: string | null;
          remarks?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "inspection_items_inspection_id_fkey";
            columns: ["inspection_id"];
            isOneToOne: false;
            referencedRelation: "vehicle_inspections";
            referencedColumns: ["id"];
          },
        ];
      };
      invoice_items: {
        Row: {
          description: string;
          id: string;
          invoice_id: string;
          item_type: string;
          line_total: number;
          penalty_id: string | null;
          quantity: number;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          description: string;
          id?: string;
          invoice_id: string;
          item_type: string;
          line_total: number;
          penalty_id?: string | null;
          quantity: number;
          unit_price: number;
        };
        Update: {
          description?: string;
          id?: string;
          invoice_id?: string;
          item_type?: string;
          line_total?: number;
          penalty_id?: string | null;
          quantity?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoice_items_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "v_outstanding_balances";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoice_items_penalty_id_fkey";
            columns: ["penalty_id"];
            isOneToOne: false;
            referencedRelation: "penalties";
            referencedColumns: ["id"];
          },
        ];
      };
      invoices: {
        Row: {
          amount_paid: number;
          balance_due: number;
          created_at: string;
          created_by: string;
          customer_id: string;
          discount_amount: number;
          due_date: string | null;
          id: string;
          invoice_number: string;
          issued_at: string | null;
          penalty_total: number;
          rental_id: string;
          status: string;
          subtotal: number;
          tax_amount: number;
          taxable_subtotal: number;
          total_amount: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_paid?: number;
          balance_due: number;
          created_at?: string;
          created_by: string;
          customer_id: string;
          discount_amount?: number;
          due_date?: string | null;
          id?: string;
          invoice_number: string;
          issued_at?: string | null;
          penalty_total?: number;
          rental_id: string;
          status?: string;
          subtotal: number;
          tax_amount?: number;
          taxable_subtotal?: number;
          total_amount: number;
          updated_at?: string;
        };
        Update: {
          amount_paid?: number;
          balance_due?: number;
          created_at?: string;
          created_by?: string;
          customer_id?: string;
          discount_amount?: number;
          due_date?: string | null;
          id?: string;
          invoice_number?: string;
          issued_at?: string | null;
          penalty_total?: number;
          rental_id?: string;
          status?: string;
          subtotal?: number;
          tax_amount?: number;
          taxable_subtotal?: number;
          total_amount?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "v_customers_masked";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_rental_id_fkey";
            columns: ["rental_id"];
            isOneToOne: false;
            referencedRelation: "rentals";
            referencedColumns: ["id"];
          },
        ];
      };
      login_attempts: {
        Row: {
          attempted_at: string;
          email: string;
          id: string;
          ip_address: unknown;
          success: boolean;
        };
        ComputedFields: never;
        Insert: {
          attempted_at?: string;
          email: string;
          id?: string;
          ip_address?: unknown;
          success: boolean;
        };
        Update: {
          attempted_at?: string;
          email?: string;
          id?: string;
          ip_address?: unknown;
          success?: boolean;
        };
        Relationships: [];
      };
      maintenance_history: {
        Row: {
          changed_at: string;
          changed_by: string;
          id: string;
          maintenance_id: string;
          new_status: string;
          note: string | null;
          old_status: string | null;
        };
        ComputedFields: never;
        Insert: {
          changed_at?: string;
          changed_by: string;
          id?: string;
          maintenance_id: string;
          new_status: string;
          note?: string | null;
          old_status?: string | null;
        };
        Update: {
          changed_at?: string;
          changed_by?: string;
          id?: string;
          maintenance_id?: string;
          new_status?: string;
          note?: string | null;
          old_status?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "maintenance_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "maintenance_history_maintenance_id_fkey";
            columns: ["maintenance_id"];
            isOneToOne: false;
            referencedRelation: "maintenance_records";
            referencedColumns: ["id"];
          },
        ];
      };
      maintenance_records: {
        Row: {
          assigned_mechanic: string | null;
          completed_at: string | null;
          cost: number | null;
          created_at: string;
          description: string | null;
          id: string;
          maintenance_type: string;
          notes: string | null;
          odometer_km: number | null;
          record_code: string;
          requested_by: string;
          schedule_id: string | null;
          scheduled_date: string;
          service_provider: string | null;
          started_at: string | null;
          status: string;
          title: string;
          updated_at: string;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_mechanic?: string | null;
          completed_at?: string | null;
          cost?: number | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          maintenance_type: string;
          notes?: string | null;
          odometer_km?: number | null;
          record_code: string;
          requested_by: string;
          schedule_id?: string | null;
          scheduled_date: string;
          service_provider?: string | null;
          started_at?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
          vehicle_id: string;
        };
        Update: {
          assigned_mechanic?: string | null;
          completed_at?: string | null;
          cost?: number | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          maintenance_type?: string;
          notes?: string | null;
          odometer_km?: number | null;
          record_code?: string;
          requested_by?: string;
          schedule_id?: string | null;
          scheduled_date?: string;
          service_provider?: string | null;
          started_at?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "maintenance_records_assigned_mechanic_fkey";
            columns: ["assigned_mechanic"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "maintenance_records_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "maintenance_records_schedule_id_fkey";
            columns: ["schedule_id"];
            isOneToOne: false;
            referencedRelation: "maintenance_schedules";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "maintenance_records_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "maintenance_records_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "maintenance_records_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      maintenance_schedules: {
        Row: {
          active: boolean;
          id: string;
          interval_days: number | null;
          interval_km: number | null;
          last_done_at: string | null;
          last_done_km: number | null;
          next_due_date: string | null;
          task: string;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          id?: string;
          interval_days?: number | null;
          interval_km?: number | null;
          last_done_at?: string | null;
          last_done_km?: number | null;
          next_due_date?: string | null;
          task: string;
          vehicle_id: string;
        };
        Update: {
          active?: boolean;
          id?: string;
          interval_days?: number | null;
          interval_km?: number | null;
          last_done_at?: string | null;
          last_done_km?: number | null;
          next_due_date?: string | null;
          task?: string;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "maintenance_schedules_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "maintenance_schedules_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "maintenance_schedules_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          id: string;
          is_read: boolean;
          related_id: string | null;
          related_table: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          related_id?: string | null;
          related_table?: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          related_id?: string | null;
          related_table?: string | null;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          invoice_id: string;
          method: string;
          paid_at: string;
          payment_code: string;
          recorded_by: string;
          reference_number: string | null;
          status: string;
          void_reason: string | null;
          voided_at: string | null;
          voided_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          invoice_id: string;
          method: string;
          paid_at: string;
          payment_code: string;
          recorded_by: string;
          reference_number?: string | null;
          status?: string;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          invoice_id?: string;
          method?: string;
          paid_at?: string;
          payment_code?: string;
          recorded_by?: string;
          reference_number?: string | null;
          status?: string;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "v_outstanding_balances";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_voided_by_fkey";
            columns: ["voided_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      penalties: {
        Row: {
          amount: number;
          created_at: string;
          created_by: string;
          damage_report_id: string | null;
          description: string | null;
          id: string;
          invoice_id: string | null;
          penalty_type: string;
          rental_id: string;
          status: string;
          waive_reason: string | null;
          waived_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          created_by: string;
          damage_report_id?: string | null;
          description?: string | null;
          id?: string;
          invoice_id?: string | null;
          penalty_type: string;
          rental_id: string;
          status?: string;
          waive_reason?: string | null;
          waived_by?: string | null;
        };
        Update: {
          amount?: number;
          created_at?: string;
          created_by?: string;
          damage_report_id?: string | null;
          description?: string | null;
          id?: string;
          invoice_id?: string | null;
          penalty_type?: string;
          rental_id?: string;
          status?: string;
          waive_reason?: string | null;
          waived_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "penalties_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "penalties_damage_report_id_fkey";
            columns: ["damage_report_id"];
            isOneToOne: false;
            referencedRelation: "damage_reports";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "penalties_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "penalties_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "v_outstanding_balances";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "penalties_rental_id_fkey";
            columns: ["rental_id"];
            isOneToOne: false;
            referencedRelation: "rentals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "penalties_waived_by_fkey";
            columns: ["waived_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          last_login_at: string | null;
          phone: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          email: string;
          full_name: string;
          id: string;
          last_login_at?: string | null;
          phone?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          last_login_at?: string | null;
          phone?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      public_vehicle_catalog: {
        Row: {
          availability_label: string;
          brand: string;
          created_at: string;
          daily_rate: number;
          fuel_type: string;
          id: string;
          is_published: boolean;
          model: string;
          seating_capacity: number;
          transmission: string;
          updated_at: string;
          vehicle_type: string;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          availability_label: string;
          brand: string;
          created_at?: string;
          daily_rate: number;
          fuel_type: string;
          id: string;
          is_published?: boolean;
          model: string;
          seating_capacity: number;
          transmission: string;
          updated_at?: string;
          vehicle_type: string;
          year: number;
        };
        Update: {
          availability_label?: string;
          brand?: string;
          created_at?: string;
          daily_rate?: number;
          fuel_type?: string;
          id?: string;
          is_published?: boolean;
          model?: string;
          seating_capacity?: number;
          transmission?: string;
          updated_at?: string;
          vehicle_type?: string;
          year?: number;
        };
        Relationships: [
          {
            foreignKeyName: "public_vehicle_catalog_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "public_vehicle_catalog_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "public_vehicle_catalog_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      public_vehicle_catalog_photos: {
        Row: {
          caption: string | null;
          catalog_id: string;
          created_at: string;
          id: string;
          sort_order: number;
          storage_path: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          catalog_id: string;
          created_at?: string;
          id: string;
          sort_order?: number;
          storage_path: string;
          updated_at?: string;
        };
        Update: {
          caption?: string | null;
          catalog_id?: string;
          created_at?: string;
          id?: string;
          sort_order?: number;
          storage_path?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "public_vehicle_catalog_photos_catalog_id_fkey";
            columns: ["catalog_id"];
            isOneToOne: false;
            referencedRelation: "public_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "public_vehicle_catalog_photos_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "vehicle_images";
            referencedColumns: ["id"];
          },
        ];
      };
      rental_agreements: {
        Row: {
          agreed_daily_rate: number;
          agreement_number: string;
          created_at: string;
          customer_snapshot: NonNullable<Json>;
          deposit_amount: number;
          end_at: string;
          id: string;
          issued_by: string | null;
          reservation_id: string;
          signature_path: string | null;
          signed_at: string | null;
          signed_by: string | null;
          start_at: string;
          status: string;
          terms_snapshot: string;
          terms_version: string;
          vehicle_snapshot: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          agreed_daily_rate: number;
          agreement_number: string;
          created_at?: string;
          customer_snapshot: NonNullable<Json>;
          deposit_amount?: number;
          end_at: string;
          id?: string;
          issued_by?: string | null;
          reservation_id: string;
          signature_path?: string | null;
          signed_at?: string | null;
          signed_by?: string | null;
          start_at: string;
          status?: string;
          terms_snapshot: string;
          terms_version: string;
          vehicle_snapshot: NonNullable<Json>;
        };
        Update: {
          agreed_daily_rate?: number;
          agreement_number?: string;
          created_at?: string;
          customer_snapshot?: NonNullable<Json>;
          deposit_amount?: number;
          end_at?: string;
          id?: string;
          issued_by?: string | null;
          reservation_id?: string;
          signature_path?: string | null;
          signed_at?: string | null;
          signed_by?: string | null;
          start_at?: string;
          status?: string;
          terms_snapshot?: string;
          terms_version?: string;
          vehicle_snapshot?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "rental_agreements_issued_by_fkey";
            columns: ["issued_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rental_agreements_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: true;
            referencedRelation: "reservations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rental_agreements_signed_by_fkey";
            columns: ["signed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      rental_pickups: {
        Row: {
          checklist_completed: boolean;
          customer_acknowledged: boolean;
          fuel_level: string;
          id: string;
          notes: string | null;
          odometer_start: number;
          picked_up_at: string;
          released_by: string;
          rental_id: string;
        };
        ComputedFields: never;
        Insert: {
          checklist_completed?: boolean;
          customer_acknowledged: boolean;
          fuel_level: string;
          id?: string;
          notes?: string | null;
          odometer_start: number;
          picked_up_at: string;
          released_by: string;
          rental_id: string;
        };
        Update: {
          checklist_completed?: boolean;
          customer_acknowledged?: boolean;
          fuel_level?: string;
          id?: string;
          notes?: string | null;
          odometer_start?: number;
          picked_up_at?: string;
          released_by?: string;
          rental_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rental_pickups_released_by_fkey";
            columns: ["released_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rental_pickups_rental_id_fkey";
            columns: ["rental_id"];
            isOneToOne: true;
            referencedRelation: "rentals";
            referencedColumns: ["id"];
          },
        ];
      };
      rental_returns: {
        Row: {
          damage_found: boolean;
          fuel_level: string;
          id: string;
          late_minutes: number;
          notes: string | null;
          odometer_end: number;
          received_by: string;
          rental_id: string;
          returned_at: string;
        };
        ComputedFields: never;
        Insert: {
          damage_found?: boolean;
          fuel_level: string;
          id?: string;
          late_minutes?: number;
          notes?: string | null;
          odometer_end: number;
          received_by: string;
          rental_id: string;
          returned_at: string;
        };
        Update: {
          damage_found?: boolean;
          fuel_level?: string;
          id?: string;
          late_minutes?: number;
          notes?: string | null;
          odometer_end?: number;
          received_by?: string;
          rental_id?: string;
          returned_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rental_returns_received_by_fkey";
            columns: ["received_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rental_returns_rental_id_fkey";
            columns: ["rental_id"];
            isOneToOne: true;
            referencedRelation: "rentals";
            referencedColumns: ["id"];
          },
        ];
      };
      rentals: {
        Row: {
          actual_return_at: string | null;
          agreement_id: string;
          created_at: string;
          customer_id: string;
          expected_return_at: string;
          handled_by: string | null;
          id: string;
          rental_code: string;
          reservation_id: string;
          status: string;
          updated_at: string;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          actual_return_at?: string | null;
          agreement_id: string;
          created_at?: string;
          customer_id: string;
          expected_return_at: string;
          handled_by?: string | null;
          id?: string;
          rental_code: string;
          reservation_id: string;
          status?: string;
          updated_at?: string;
          vehicle_id: string;
        };
        Update: {
          actual_return_at?: string | null;
          agreement_id?: string;
          created_at?: string;
          customer_id?: string;
          expected_return_at?: string;
          handled_by?: string | null;
          id?: string;
          rental_code?: string;
          reservation_id?: string;
          status?: string;
          updated_at?: string;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rentals_agreement_id_fkey";
            columns: ["agreement_id"];
            isOneToOne: true;
            referencedRelation: "rental_agreements";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rentals_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rentals_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "v_customers_masked";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rentals_handled_by_fkey";
            columns: ["handled_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rentals_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: true;
            referencedRelation: "reservations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rentals_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rentals_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rentals_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      reservation_status_history: {
        Row: {
          changed_at: string;
          changed_by: string | null;
          id: string;
          new_status: string;
          old_status: string | null;
          reason: string | null;
          reservation_id: string;
        };
        ComputedFields: never;
        Insert: {
          changed_at?: string;
          changed_by?: string | null;
          id?: string;
          new_status: string;
          old_status?: string | null;
          reason?: string | null;
          reservation_id: string;
        };
        Update: {
          changed_at?: string;
          changed_by?: string | null;
          id?: string;
          new_status?: string;
          old_status?: string | null;
          reason?: string | null;
          reservation_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reservation_status_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservation_status_history_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: false;
            referencedRelation: "reservations";
            referencedColumns: ["id"];
          },
        ];
      };
      reservations: {
        Row: {
          created_at: string;
          created_by: string;
          customer_id: string;
          daily_rate_snapshot: number;
          decision_at: string | null;
          decision_by: string | null;
          decision_reason: string | null;
          estimated_total: number;
          id: string;
          notes: string | null;
          pickup_at: string;
          rental_days: number;
          reservation_code: string;
          return_at: string;
          source: string;
          status: string;
          updated_at: string;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          customer_id: string;
          daily_rate_snapshot: number;
          decision_at?: string | null;
          decision_by?: string | null;
          decision_reason?: string | null;
          estimated_total: number;
          id?: string;
          notes?: string | null;
          pickup_at: string;
          rental_days: number;
          reservation_code: string;
          return_at: string;
          source: string;
          status?: string;
          updated_at?: string;
          vehicle_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          customer_id?: string;
          daily_rate_snapshot?: number;
          decision_at?: string | null;
          decision_by?: string | null;
          decision_reason?: string | null;
          estimated_total?: number;
          id?: string;
          notes?: string | null;
          pickup_at?: string;
          rental_days?: number;
          reservation_code?: string;
          return_at?: string;
          source?: string;
          status?: string;
          updated_at?: string;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reservations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "v_customers_masked";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_decision_by_fkey";
            columns: ["decision_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      roles: {
        Row: {
          code: string;
          description: string | null;
          id: number;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          description?: string | null;
          id: number;
          name: string;
        };
        Update: {
          code?: string;
          description?: string | null;
          id?: number;
          name?: string;
        };
        Relationships: [];
      };
      system_settings: {
        Row: {
          description: string | null;
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value: NonNullable<Json>;
        };
        Update: {
          description?: string | null;
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "system_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          assigned_at: string;
          assigned_by: string | null;
          role_id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_at?: string;
          assigned_by?: string | null;
          role_id: number;
          user_id: string;
        };
        Update: {
          assigned_at?: string;
          assigned_by?: string | null;
          role_id?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_roles_assigned_by_fkey";
            columns: ["assigned_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_roles_role_id_fkey";
            columns: ["role_id"];
            isOneToOne: false;
            referencedRelation: "roles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_roles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      vehicle_documents: {
        Row: {
          created_at: string;
          doc_number: string | null;
          doc_type: string;
          expiry_date: string | null;
          id: string;
          storage_path: string;
          uploaded_by: string | null;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          doc_number?: string | null;
          doc_type: string;
          expiry_date?: string | null;
          id?: string;
          storage_path: string;
          uploaded_by?: string | null;
          vehicle_id: string;
        };
        Update: {
          created_at?: string;
          doc_number?: string | null;
          doc_type?: string;
          expiry_date?: string | null;
          id?: string;
          storage_path?: string;
          uploaded_by?: string | null;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vehicle_documents_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_documents_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_documents_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_documents_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      vehicle_images: {
        Row: {
          caption: string | null;
          created_at: string;
          id: string;
          is_primary: boolean;
          sort_order: number;
          storage_path: string;
          uploaded_by: string | null;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          created_at?: string;
          id?: string;
          is_primary?: boolean;
          sort_order?: number;
          storage_path: string;
          uploaded_by?: string | null;
          vehicle_id: string;
        };
        Update: {
          caption?: string | null;
          created_at?: string;
          id?: string;
          is_primary?: boolean;
          sort_order?: number;
          storage_path?: string;
          uploaded_by?: string | null;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vehicle_images_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_images_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_images_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_images_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      vehicle_inspections: {
        Row: {
          fuel_level: string;
          id: string;
          inspected_at: string;
          inspected_by: string;
          inspection_type: string;
          odometer_km: number;
          overall_condition: string | null;
          remarks: string | null;
          rental_id: string;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          fuel_level: string;
          id?: string;
          inspected_at?: string;
          inspected_by: string;
          inspection_type: string;
          odometer_km: number;
          overall_condition?: string | null;
          remarks?: string | null;
          rental_id: string;
          vehicle_id: string;
        };
        Update: {
          fuel_level?: string;
          id?: string;
          inspected_at?: string;
          inspected_by?: string;
          inspection_type?: string;
          odometer_km?: number;
          overall_condition?: string | null;
          remarks?: string | null;
          rental_id?: string;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vehicle_inspections_inspected_by_fkey";
            columns: ["inspected_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_inspections_rental_id_fkey";
            columns: ["rental_id"];
            isOneToOne: false;
            referencedRelation: "rentals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_inspections_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_inspections_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_inspections_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      vehicle_status_history: {
        Row: {
          changed_at: string;
          changed_by: string | null;
          id: string;
          new_status: string;
          old_status: string | null;
          reason: string | null;
          vehicle_id: string;
        };
        ComputedFields: never;
        Insert: {
          changed_at?: string;
          changed_by?: string | null;
          id?: string;
          new_status: string;
          old_status?: string | null;
          reason?: string | null;
          vehicle_id: string;
        };
        Update: {
          changed_at?: string;
          changed_by?: string | null;
          id?: string;
          new_status?: string;
          old_status?: string | null;
          reason?: string | null;
          vehicle_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vehicle_status_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_status_history_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_status_history_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicle_status_history_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      vehicles: {
        Row: {
          brand: string;
          created_at: string;
          created_by: string | null;
          daily_rate: number;
          fuel_type: string;
          id: string;
          model: string;
          notes: string | null;
          odometer_km: number;
          plate_number: string;
          primary_image_path: string | null;
          seating_capacity: number;
          status: string;
          transmission: string;
          updated_at: string;
          vehicle_type: string;
          vin: string | null;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          brand: string;
          created_at?: string;
          created_by?: string | null;
          daily_rate: number;
          fuel_type: string;
          id?: string;
          model: string;
          notes?: string | null;
          odometer_km?: number;
          plate_number: string;
          primary_image_path?: string | null;
          seating_capacity: number;
          status?: string;
          transmission: string;
          updated_at?: string;
          vehicle_type: string;
          vin?: string | null;
          year: number;
        };
        Update: {
          brand?: string;
          created_at?: string;
          created_by?: string | null;
          daily_rate?: number;
          fuel_type?: string;
          id?: string;
          model?: string;
          notes?: string | null;
          odometer_km?: number;
          plate_number?: string;
          primary_image_path?: string | null;
          seating_capacity?: number;
          status?: string;
          transmission?: string;
          updated_at?: string;
          vehicle_type?: string;
          vin?: string | null;
          year?: number;
        };
        Relationships: [
          {
            foreignKeyName: "vehicles_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      v_customers_masked: {
        Row: {
          account_status: string | null;
          contact_email: string | null;
          contact_phone: string | null;
          created_at: string | null;
          customer_code: string | null;
          first_name: string | null;
          id: string | null;
          id_number_masked: string | null;
          id_type: string | null;
          last_name: string | null;
          license_expiry: string | null;
          license_number_masked: string | null;
          verification_status: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_status?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          created_at?: string | null;
          customer_code?: string | null;
          first_name?: string | null;
          id?: string | null;
          id_number_masked?: never;
          id_type?: string | null;
          last_name?: string | null;
          license_expiry?: string | null;
          license_number_masked?: never;
          verification_status?: string | null;
        };
        Update: {
          account_status?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          created_at?: string | null;
          customer_code?: string | null;
          first_name?: string | null;
          id?: string | null;
          id_number_masked?: never;
          id_type?: string | null;
          last_name?: string | null;
          license_expiry?: string | null;
          license_number_masked?: never;
          verification_status?: string | null;
        };
        Relationships: [];
      };
      v_dashboard_counts: {
        Row: {
          active_rentals: number | null;
          active_reservations: number | null;
          available_vehicles: number | null;
          maintenance_vehicles: number | null;
          pending_returns: number | null;
          rented_vehicles: number | null;
          total_customers: number | null;
          total_vehicles: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_fleet_status: {
        Row: {
          status: string | null;
          vehicles: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_maintenance_alerts: {
        Row: {
          next_due_date: string | null;
          plate_number: string | null;
          task: string | null;
          vehicle_id: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "maintenance_schedules_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "maintenance_schedules_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "v_vehicle_utilization";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "maintenance_schedules_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
        ];
      };
      v_outstanding_balances: {
        Row: {
          amount_paid: number | null;
          balance_due: number | null;
          customer: string | null;
          customer_code: string | null;
          due_date: string | null;
          id: string | null;
          invoice_number: string | null;
          total_amount: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_revenue_monthly: {
        Row: {
          collected: number | null;
          method: string | null;
          month: string | null;
          payments: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_vehicle_catalog: {
        Row: {
          brand: string | null;
          daily_rate: number | null;
          fuel_type: string | null;
          id: string | null;
          model: string | null;
          primary_image_path: string | null;
          seating_capacity: number | null;
          status: string | null;
          transmission: string | null;
          vehicle_type: string | null;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          brand?: string | null;
          daily_rate?: number | null;
          fuel_type?: string | null;
          id?: string | null;
          model?: string | null;
          primary_image_path?: string | null;
          seating_capacity?: number | null;
          status?: string | null;
          transmission?: string | null;
          vehicle_type?: string | null;
          year?: number | null;
        };
        Update: {
          brand?: string | null;
          daily_rate?: number | null;
          fuel_type?: string | null;
          id?: string | null;
          model?: string | null;
          primary_image_path?: string | null;
          seating_capacity?: number | null;
          status?: string | null;
          transmission?: string | null;
          vehicle_type?: string | null;
          year?: number | null;
        };
        Relationships: [];
      };
      v_vehicle_utilization: {
        Row: {
          id: string | null;
          plate_number: string | null;
          rentals: number | null;
          rented_days: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      admin_update_account: {
        Args: {
          p_id: string;
          p_reason: string;
          p_roles: string[];
          p_status: string;
        };
        Returns: undefined;
      };
      apply_invoice_discount: {
        Args: { p_amount: number; p_invoice: string; p_reason: string };
        Returns: undefined;
      };
      approve_reservation: { Args: { p_id: string }; Returns: undefined };
      calculate_invoice_amounts: {
        Args: {
          p_base: number;
          p_discount: number;
          p_paid?: number;
          p_penalties: number;
        };
        Returns: {
          balance_due: number;
          tax_amount: number;
          taxable_subtotal: number;
          total_amount: number;
        }[];
      };
      calculate_late_fee: {
        Args: { p_actual: string; p_expected: string };
        Returns: {
          chargeable_minutes: number;
          late_fee: number;
        }[];
      };
      calculate_quote: {
        Args: { p_pickup: string; p_return: string; p_vehicle: string };
        Returns: {
          daily_rate: number;
          rental_days: number;
          subtotal: number;
        }[];
      };
      cancel_reservation: {
        Args: { p_id: string; p_reason: string };
        Returns: undefined;
      };
      complete_maintenance: {
        Args: { p_cost: number; p_id: string; p_notes: string };
        Returns: undefined;
      };
      complete_returned_rental: { Args: { p_id: string }; Returns: undefined };
      confirm_pickup: {
        Args: {
          p_checklist: Json;
          p_fuel: string;
          p_odometer: number;
          p_reservation: string;
        };
        Returns: string;
      };
      confirm_return: {
        Args: {
          p_checklist: Json;
          p_damage: Json;
          p_fuel: string;
          p_odometer: number;
          p_rental: string;
          p_returned_at?: string;
        };
        Returns: string;
      };
      correct_maintenance: {
        Args: { p_changes: Json; p_id: string; p_reason: string };
        Returns: undefined;
      };
      create_customer_reservation: {
        Args: {
          p_notes?: string;
          p_pickup: string;
          p_return: string;
          p_vehicle: string;
        };
        Returns: string;
      };
      create_reservation: {
        Args: {
          p_customer: string;
          p_notes?: string;
          p_pickup: string;
          p_return: string;
          p_vehicle: string;
        };
        Returns: string;
      };
      expire_pending_reservations: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      fn_check_login_allowed: { Args: { p_email: string }; Returns: boolean };
      get_assignable_mechanics: {
        Args: Record<PropertyKey, never>;
        Returns: {
          full_name: string;
          id: string;
        }[];
      };
      get_my_booking_vehicles: {
        Args: { p_ids: string[] };
        Returns: {
          brand: string;
          id: string;
          model: string;
        }[];
      };
      has_any_role: { Args: { _roles: string[] }; Returns: boolean };
      has_role: { Args: { _role: string }; Returns: boolean };
      is_vehicle_available: {
        Args: {
          p_exclude?: string;
          p_pickup: string;
          p_return: string;
          p_vehicle: string;
        };
        Returns: boolean;
      };
      list_masked_customers: {
        Args: { p_page?: number; p_search?: string; p_size?: number };
        Returns: {
          customer_code: string;
          full_name: string;
          id: string;
          id_last_four: string;
          license_last_four: string;
          total_count: number;
          verification_status: string;
        }[];
      };
      maintenance_correction_actor: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      mark_notification_read: { Args: { p_id: string }; Returns: undefined };
      mark_overdue_rentals: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      my_customer_id: { Args: Record<PropertyKey, never>; Returns: string };
      prepare_rental_agreement: {
        Args: { p_deposit: number; p_reservation: string };
        Returns: string;
      };
      quote_customer_reservation: {
        Args: { p_pickup: string; p_return: string; p_vehicle: string };
        Returns: {
          available: boolean;
          daily_rate: number;
          rental_days: number;
          subtotal: number;
        }[];
      };
      recalc_invoice: { Args: { p_invoice: string }; Returns: undefined };
      record_login_outcome: {
        Args: { p_email: string; p_success: boolean };
        Returns: undefined;
      };
      record_payment: {
        Args: {
          p_amount: number;
          p_invoice: string;
          p_method: string;
          p_paid_at: string;
          p_reference: string;
        };
        Returns: string;
      };
      reject_reservation: {
        Args: { p_id: string; p_reason: string };
        Returns: undefined;
      };
      remove_vehicle_photo: {
        Args: { p_photo: string; p_vehicle: string };
        Returns: undefined;
      };
      review_customer: {
        Args: {
          p_account: string;
          p_id: string;
          p_reason: string;
          p_verification: string;
        };
        Returns: undefined;
      };
      save_customer_license_path: {
        Args: { p_path: string };
        Returns: string;
      };
      save_customer_profile: { Args: { p_details: Json }; Returns: string };
      save_maintenance_schedule: {
        Args: {
          p_active: boolean;
          p_days: number;
          p_due: string;
          p_id: string;
          p_km: number;
          p_task: string;
          p_vehicle: string;
        };
        Returns: string;
      };
      save_maintenance_work: {
        Args: {
          p_date: string;
          p_description: string;
          p_id: string;
          p_mechanic: string;
          p_notes: string;
          p_status: string;
          p_title: string;
          p_type: string;
          p_vehicle: string;
        };
        Returns: string;
      };
      save_own_profile: {
        Args: { p_name: string; p_phone: string };
        Returns: undefined;
      };
      save_system_terms: {
        Args: { p_reason: string; p_terms: string };
        Returns: undefined;
      };
      save_vehicle: { Args: { p_details: Json; p_id: string }; Returns: string };
      save_vehicle_photo: {
        Args: {
          p_caption: string;
          p_path: string;
          p_primary: boolean;
          p_vehicle: string;
        };
        Returns: string;
      };
      select_vehicle_photo: {
        Args: { p_photo: string; p_vehicle: string };
        Returns: undefined;
      };
      set_vehicle_availability: {
        Args: { p_reason: string; p_status: string; p_vehicle: string };
        Returns: undefined;
      };
      set_vehicle_publication: {
        Args: { p_photo_ids?: string[]; p_publish: boolean; p_vehicle: string };
        Returns: undefined;
      };
      sign_rental_agreement: {
        Args: {
          p_agreement: string;
          p_consent: boolean;
          p_signature_path: string;
        };
        Returns: undefined;
      };
      system_check: { Args: Record<PropertyKey, never>; Returns: Json };
      system_ping: { Args: Record<PropertyKey, never>; Returns: string };
      validate_rental_period: {
        Args: { p_pickup: string; p_return: string };
        Returns: undefined;
      };
      void_payment: {
        Args: { p_id: string; p_reason: string };
        Returns: undefined;
      };
      waive_penalty: {
        Args: { p_id: string; p_reason: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
