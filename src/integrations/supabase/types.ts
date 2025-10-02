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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      advertisements: {
        Row: {
          created_at: string | null
          created_by: string
          description: string
          end_date: string
          id: string
          image_url: string | null
          location: string | null
          society_id: string
          start_date: string
          status: string
          target_audience: string
          title: string
          updated_at: string | null
          website_url: string | null
        }
        Insert: {
          created_at?: string | null
          created_by: string
          description: string
          end_date: string
          id?: string
          image_url?: string | null
          location?: string | null
          society_id: string
          start_date: string
          status?: string
          target_audience: string
          title: string
          updated_at?: string | null
          website_url?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string
          description?: string
          end_date?: string
          id?: string
          image_url?: string | null
          location?: string | null
          society_id?: string
          start_date?: string
          status?: string
          target_audience?: string
          title?: string
          updated_at?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      annual_maintenance_contracts: {
        Row: {
          contact_email: string | null
          contact_person: string | null
          contact_phone: string | null
          contract_value: number
          created_at: string | null
          created_by: string
          description: string
          document_url: string | null
          end_date: string
          id: string
          payment_terms: string | null
          service_type: string
          society_id: string
          start_date: string
          status: string
          updated_at: string | null
          vendor_name: string
        }
        Insert: {
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          contract_value: number
          created_at?: string | null
          created_by: string
          description: string
          document_url?: string | null
          end_date: string
          id?: string
          payment_terms?: string | null
          service_type: string
          society_id: string
          start_date: string
          status: string
          updated_at?: string | null
          vendor_name: string
        }
        Update: {
          contact_email?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          contract_value?: number
          created_at?: string | null
          created_by?: string
          description?: string
          document_url?: string | null
          end_date?: string
          id?: string
          payment_terms?: string | null
          service_type?: string
          society_id?: string
          start_date?: string
          status?: string
          updated_at?: string | null
          vendor_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "annual_maintenance_contracts_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          clock_in: string | null
          clock_out: string | null
          created_at: string | null
          date: string
          id: string
          notes: string | null
          status: string
          user_id: string
        }
        Insert: {
          clock_in?: string | null
          clock_out?: string | null
          created_at?: string | null
          date: string
          id?: string
          notes?: string | null
          status?: string
          user_id: string
        }
        Update: {
          clock_in?: string | null
          clock_out?: string | null
          created_at?: string | null
          date?: string
          id?: string
          notes?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_regularization: {
        Row: {
          check_in: string
          check_out: string
          created_at: string
          date: string
          reason: string
          requested_at: string
          status: string
          user_id: string
        }
        Insert: {
          check_in?: string
          check_out?: string
          created_at?: string
          date: string
          reason?: string
          requested_at?: string
          status: string
          user_id: string
        }
        Update: {
          check_in?: string
          check_out?: string
          created_at?: string
          date?: string
          reason?: string
          requested_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_regularization_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_users: {
        Row: {
          active: boolean | null
          branch_id: number | null
          created_at: string | null
          email: string
          id: string
          last_login: string | null
          name: string
          password_hash: string
          phone: string | null
          role: string
        }
        Insert: {
          active?: boolean | null
          branch_id?: number | null
          created_at?: string | null
          email: string
          id?: string
          last_login?: string | null
          name: string
          password_hash: string
          phone?: string | null
          role: string
        }
        Update: {
          active?: boolean | null
          branch_id?: number | null
          created_at?: string | null
          email?: string
          id?: string
          last_login?: string | null
          name?: string
          password_hash?: string
          phone?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "auth_users_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_generated_bill_charges: {
        Row: {
          amount: number
          bill_id: string
          calculation_basis: string | null
          calculation_value: number | null
          charge_name: string
          charge_type: string
          created_at: string
          id: string
          notes: string | null
        }
        Insert: {
          amount: number
          bill_id: string
          calculation_basis?: string | null
          calculation_value?: number | null
          charge_name: string
          charge_type: string
          created_at?: string
          id?: string
          notes?: string | null
        }
        Update: {
          amount?: number
          bill_id?: string
          calculation_basis?: string | null
          calculation_value?: number | null
          charge_name?: string
          charge_type?: string
          created_at?: string
          id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "auto_generated_bill_charges_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "auto_generated_bills"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_generated_bills: {
        Row: {
          balance_amount: number | null
          bill_date: string
          bill_number: string
          created_at: string
          custom_charges: Json | null
          due_date: string
          fine_charge: number | null
          flat_number: string
          generated_by: string
          generation_batch_id: string | null
          generation_month: string
          generation_settings_id: string | null
          id: string
          interest_amount: number | null
          maintenance_charge: number | null
          member_id: string
          metadata: Json | null
          notes: string | null
          outstanding_amount: number | null
          paid_amount: number | null
          paid_at: string | null
          parking_charge: number | null
          payment_reference: string | null
          payment_status: string | null
          repairing_charge: number | null
          sent_at: string | null
          sinking_charge: number | null
          society_id: string
          status: string
          stilt_charge: number | null
          total_amount: number
          updated_at: string
          wing_building_no: string | null
        }
        Insert: {
          balance_amount?: number | null
          bill_date: string
          bill_number: string
          created_at?: string
          custom_charges?: Json | null
          due_date: string
          fine_charge?: number | null
          flat_number: string
          generated_by: string
          generation_batch_id?: string | null
          generation_month: string
          generation_settings_id?: string | null
          id?: string
          interest_amount?: number | null
          maintenance_charge?: number | null
          member_id: string
          metadata?: Json | null
          notes?: string | null
          outstanding_amount?: number | null
          paid_amount?: number | null
          paid_at?: string | null
          parking_charge?: number | null
          payment_reference?: string | null
          payment_status?: string | null
          repairing_charge?: number | null
          sent_at?: string | null
          sinking_charge?: number | null
          society_id: string
          status?: string
          stilt_charge?: number | null
          total_amount: number
          updated_at?: string
          wing_building_no?: string | null
        }
        Update: {
          balance_amount?: number | null
          bill_date?: string
          bill_number?: string
          created_at?: string
          custom_charges?: Json | null
          due_date?: string
          fine_charge?: number | null
          flat_number?: string
          generated_by?: string
          generation_batch_id?: string | null
          generation_month?: string
          generation_settings_id?: string | null
          id?: string
          interest_amount?: number | null
          maintenance_charge?: number | null
          member_id?: string
          metadata?: Json | null
          notes?: string | null
          outstanding_amount?: number | null
          paid_amount?: number | null
          paid_at?: string | null
          parking_charge?: number | null
          payment_reference?: string | null
          payment_status?: string | null
          repairing_charge?: number | null
          sent_at?: string | null
          sinking_charge?: number | null
          society_id?: string
          status?: string
          stilt_charge?: number | null
          total_amount?: number
          updated_at?: string
          wing_building_no?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_auto_generated_bills_generated_by"
            columns: ["generated_by"]
            isOneToOne: false
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_auto_generated_bills_member"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "society_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_auto_generated_bills_settings"
            columns: ["generation_settings_id"]
            isOneToOne: false
            referencedRelation: "bill_generation_settings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_auto_generated_bills_society"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_generation_batches: {
        Row: {
          batch_name: string
          completed_at: string | null
          created_at: string
          error_message: string | null
          generated_by: string
          generation_month: string
          generation_settings_id: string | null
          id: string
          metadata: Json | null
          society_id: string
          started_at: string
          status: string
          total_amount: number | null
          total_bills_generated: number | null
        }
        Insert: {
          batch_name: string
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          generated_by: string
          generation_month: string
          generation_settings_id?: string | null
          id?: string
          metadata?: Json | null
          society_id: string
          started_at?: string
          status?: string
          total_amount?: number | null
          total_bills_generated?: number | null
        }
        Update: {
          batch_name?: string
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          generated_by?: string
          generation_month?: string
          generation_settings_id?: string | null
          id?: string
          metadata?: Json | null
          society_id?: string
          started_at?: string
          status?: string
          total_amount?: number | null
          total_bills_generated?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bill_generation_batches_generated_by_fkey"
            columns: ["generated_by"]
            isOneToOne: false
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_generation_batches_generation_settings_id_fkey"
            columns: ["generation_settings_id"]
            isOneToOne: false
            referencedRelation: "bill_generation_settings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_generation_batches_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_generation_settings: {
        Row: {
          billing_date: string
          billing_head: string
          category: string
          counter: number
          created_at: string | null
          created_by: string
          credit_terms: string
          custom_due_date: string | null
          end_date: string
          grace_period: number | null
          id: string
          is_active: boolean | null
          period: string
          prefix: string | null
          society_id: string
          start_date: string
          suffix: string | null
          treatment_of_interest: string
          updated_at: string | null
          year: string
        }
        Insert: {
          billing_date: string
          billing_head: string
          category?: string
          counter?: number
          created_at?: string | null
          created_by: string
          credit_terms?: string
          custom_due_date?: string | null
          end_date: string
          grace_period?: number | null
          id?: string
          is_active?: boolean | null
          period: string
          prefix?: string | null
          society_id: string
          start_date: string
          suffix?: string | null
          treatment_of_interest: string
          updated_at?: string | null
          year: string
        }
        Update: {
          billing_date?: string
          billing_head?: string
          category?: string
          counter?: number
          created_at?: string | null
          created_by?: string
          credit_terms?: string
          custom_due_date?: string | null
          end_date?: string
          grace_period?: number | null
          id?: string
          is_active?: boolean | null
          period?: string
          prefix?: string | null
          society_id?: string
          start_date?: string
          suffix?: string | null
          treatment_of_interest?: string
          updated_at?: string | null
          year?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_generation_settings_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          client_name: string
          expiry_date: string
          features: Json | null
          id: number
          name: string
          package: string[] | null
          purchase_date: string
          status: string
          user_types: Json | null
        }
        Insert: {
          client_name: string
          expiry_date: string
          features?: Json | null
          id: number
          name: string
          package?: string[] | null
          purchase_date: string
          status?: string
          user_types?: Json | null
        }
        Update: {
          client_name?: string
          expiry_date?: string
          features?: Json | null
          id?: number
          name?: string
          package?: string[] | null
          purchase_date?: string
          status?: string
          user_types?: Json | null
        }
        Relationships: []
      }
      collection_report: {
        Row: {
          amount: number
          collection_date: string
          collection_type: string
          created_at: string
          description: string
          flat_number: string
          id: number
          member_name: string
          payment_method: string
          reference: string
          society_id: string
        }
        Insert: {
          amount: number
          collection_date: string
          collection_type?: string
          created_at?: string
          description?: string
          flat_number?: string
          id?: number
          member_name?: string
          payment_method?: string
          reference?: string
          society_id: string
        }
        Update: {
          amount?: number
          collection_date?: string
          collection_type?: string
          created_at?: string
          description?: string
          flat_number?: string
          id?: number
          member_name?: string
          payment_method?: string
          reference?: string
          society_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_report_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          address: string | null
          created_at: string | null
          created_by: string | null
          designation: string | null
          id: string
          is_emergency: boolean | null
          name: string
          phone: string
          society_id: string | null
          type: string
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          created_by?: string | null
          designation?: string | null
          id?: string
          is_emergency?: boolean | null
          name: string
          phone: string
          society_id?: string | null
          type: string
        }
        Update: {
          address?: string | null
          created_at?: string | null
          created_by?: string | null
          designation?: string | null
          id?: string
          is_emergency?: boolean | null
          name?: string
          phone?: string
          society_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      document_ranges: {
        Row: {
          created_at: string | null
          document_type: string
          end_number: string
          id: string
          society_id: string | null
          start_number: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          document_type: string
          end_number: string
          id?: string
          society_id?: string | null
          start_number: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          document_type?: string
          end_number?: string
          id?: string
          society_id?: string | null
          start_number?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_ranges_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      document_verification: {
        Row: {
          comments: string | null
          created_at: string | null
          document_number: string | null
          document_type: string
          id: string
          society_member_id: string | null
          updated_at: string | null
          verification_date: string | null
          verified: boolean | null
          verified_by: string | null
        }
        Insert: {
          comments?: string | null
          created_at?: string | null
          document_number?: string | null
          document_type: string
          id?: string
          society_member_id?: string | null
          updated_at?: string | null
          verification_date?: string | null
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          comments?: string | null
          created_at?: string | null
          document_number?: string | null
          document_type?: string
          id?: string
          society_member_id?: string | null
          updated_at?: string | null
          verification_date?: string | null
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_verification_society_member_id_fkey"
            columns: ["society_member_id"]
            isOneToOne: false
            referencedRelation: "society_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_verification_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_contacts: {
        Row: {
          address: string | null
          contact_type: string | null
          created_at: string
          designation: string | null
          emergency_contact: boolean | null
          id: number
          name: string | null
          phone: number | null
          society_name: string
        }
        Insert: {
          address?: string | null
          contact_type?: string | null
          created_at?: string
          designation?: string | null
          emergency_contact?: boolean | null
          id?: number
          name?: string | null
          phone?: number | null
          society_name: string
        }
        Update: {
          address?: string | null
          contact_type?: string | null
          created_at?: string
          designation?: string | null
          emergency_contact?: boolean | null
          id?: number
          name?: string | null
          phone?: number | null
          society_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_contacts_society_name_fkey"
            columns: ["society_name"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string | null
          created_by: string
          description: string
          end_date: string
          flat_member_ids: string | null
          id: string
          location: string
          recipients: string[] | null
          society_id: string | null
          start_date: string
          status: string
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by: string
          description: string
          end_date: string
          flat_member_ids?: string | null
          id?: string
          location: string
          recipients?: string[] | null
          society_id?: string | null
          start_date: string
          status?: string
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string
          description?: string
          end_date?: string
          flat_member_ids?: string | null
          id?: string
          location?: string
          recipients?: string[] | null
          society_id?: string | null
          start_date?: string
          status?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      family_members: {
        Row: {
          age: number
          created_at: string | null
          id: string
          name: string
          relation: string
          sex: string
          society_member_id: string
        }
        Insert: {
          age: number
          created_at?: string | null
          id?: string
          name: string
          relation: string
          sex: string
          society_member_id: string
        }
        Update: {
          age?: number
          created_at?: string | null
          id?: string
          name?: string
          relation?: string
          sex?: string
          society_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_members_society_member_id_fkey"
            columns: ["society_member_id"]
            isOneToOne: false
            referencedRelation: "society_members"
            referencedColumns: ["id"]
          },
        ]
      }
      fd_details_report: {
        Row: {
          account_number: string
          amount: number | null
          bank_name: string
          comments: string | null
          created_at: string
          description: string
          fd_date: string
          id: number
          interest_rate: number
          maturity_date: string
          reference_number: string
          society_id: string
          source_of_funds: string
        }
        Insert: {
          account_number?: string
          amount?: number | null
          bank_name?: string
          comments?: string | null
          created_at?: string
          description?: string
          fd_date: string
          id?: number
          interest_rate: number
          maturity_date: string
          reference_number?: string
          society_id?: string
          source_of_funds?: string
        }
        Update: {
          account_number?: string
          amount?: number | null
          bank_name?: string
          comments?: string | null
          created_at?: string
          description?: string
          fd_date?: string
          id?: number
          interest_rate?: number
          maturity_date?: string
          reference_number?: string
          society_id?: string
          source_of_funds?: string
        }
        Relationships: [
          {
            foreignKeyName: "fd_deatils_report_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_in_out: {
        Row: {
          amount: number | null
          category: string | null
          created_at: string
          date: string | null
          description: string | null
          id: number
          maintenance_bill_id: string | null
          payment_method: string | null
          reference_number: string | null
          society_id: string
          status: string | null
        }
        Insert: {
          amount?: number | null
          category?: string | null
          created_at?: string
          date?: string | null
          description?: string | null
          id?: number
          maintenance_bill_id?: string | null
          payment_method?: string | null
          reference_number?: string | null
          society_id: string
          status?: string | null
        }
        Update: {
          amount?: number | null
          category?: string | null
          created_at?: string
          date?: string | null
          description?: string | null
          id?: number
          maintenance_bill_id?: string | null
          payment_method?: string | null
          reference_number?: string | null
          society_id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "finance_in_out_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_finance_maintenance_bill"
            columns: ["maintenance_bill_id"]
            isOneToOne: false
            referencedRelation: "maintenance_bills"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_bills: {
        Row: {
          amount: number
          bill_date: string
          bill_number: string
          bill_type: string | null
          category: string
          created_at: string | null
          created_by: string
          description: string | null
          due_date: string
          flat_number: string | null
          id: string
          interest_amount_brought_forward: number | null
          interest_on_principal: number | null
          member_id: string | null
          month_id: string
          outstanding_amount: number | null
          paid_amount: number | null
          particulars: string
          resolved_at: string | null
          society_id: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          bill_date: string
          bill_number: string
          bill_type?: string | null
          category?: string
          created_at?: string | null
          created_by: string
          description?: string | null
          due_date: string
          flat_number?: string | null
          id?: string
          interest_amount_brought_forward?: number | null
          interest_on_principal?: number | null
          member_id?: string | null
          month_id: string
          outstanding_amount?: number | null
          paid_amount?: number | null
          particulars?: string
          resolved_at?: string | null
          society_id: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          bill_date?: string
          bill_number?: string
          bill_type?: string | null
          category?: string
          created_at?: string | null
          created_by?: string
          description?: string | null
          due_date?: string
          flat_number?: string | null
          id?: string
          interest_amount_brought_forward?: number | null
          interest_on_principal?: number | null
          member_id?: string | null
          month_id?: string
          outstanding_amount?: number | null
          paid_amount?: number | null
          particulars?: string
          resolved_at?: string | null
          society_id?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_bills_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_flat_bill: {
        Row: {
          additional_notes: string | null
          amount: number
          bill_date: string
          bill_month: string | null
          bill_number: string
          category: string
          created_at: string
          created_by: string
          due_date: string | null
          flat_number: string
          id: string
          maintenance_bill_id: string | null
          particulars: string
          society_id: string
          status: string | null
          updated_at: string
          wing_building_no: string | null
        }
        Insert: {
          additional_notes?: string | null
          amount?: number
          bill_date: string
          bill_month?: string | null
          bill_number: string
          category: string
          created_at?: string
          created_by: string
          due_date?: string | null
          flat_number: string
          id?: string
          maintenance_bill_id?: string | null
          particulars: string
          society_id: string
          status?: string | null
          updated_at?: string
          wing_building_no?: string | null
        }
        Update: {
          additional_notes?: string | null
          amount?: number
          bill_date?: string
          bill_month?: string | null
          bill_number?: string
          category?: string
          created_at?: string
          created_by?: string
          due_date?: string | null
          flat_number?: string
          id?: string
          maintenance_bill_id?: string | null
          particulars?: string
          society_id?: string
          status?: string | null
          updated_at?: string
          wing_building_no?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_flat_bill_maintenance_bill_id_fkey"
            columns: ["maintenance_bill_id"]
            isOneToOne: false
            referencedRelation: "maintenance_bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_flat_bill_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_requests: {
        Row: {
          assigned_to: string | null
          completion_date: string | null
          created_at: string | null
          created_by: string
          description: string
          flat_number: string | null
          id: string
          location_of_issue: string | null
          priority: string
          society_id: string | null
          status: string
          title: string
          type: string
          updated_at: string | null
          wing_building_no: string | null
        }
        Insert: {
          assigned_to?: string | null
          completion_date?: string | null
          created_at?: string | null
          created_by: string
          description: string
          flat_number?: string | null
          id?: string
          location_of_issue?: string | null
          priority: string
          society_id?: string | null
          status: string
          title: string
          type: string
          updated_at?: string | null
          wing_building_no?: string | null
        }
        Update: {
          assigned_to?: string | null
          completion_date?: string | null
          created_at?: string | null
          created_by?: string
          description?: string
          flat_number?: string | null
          id?: string
          location_of_issue?: string | null
          priority?: string
          society_id?: string | null
          status?: string
          title?: string
          type?: string
          updated_at?: string | null
          wing_building_no?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_requests_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_society_bill: {
        Row: {
          amount: number
          bill_date: string
          bill_month: string | null
          bill_number: string | null
          category: string
          created_at: string
          created_by: string
          description: string
          due_date: string | null
          id: string
          maintenance_bill_id: string | null
          month_id: string
          particulars: string
          society_id: string
          status: string | null
          updated_at: string
        }
        Insert: {
          amount?: number
          bill_date: string
          bill_month?: string | null
          bill_number?: string | null
          category: string
          created_at?: string
          created_by: string
          description: string
          due_date?: string | null
          id?: string
          maintenance_bill_id?: string | null
          month_id: string
          particulars: string
          society_id: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          bill_date?: string
          bill_month?: string | null
          bill_number?: string | null
          category?: string
          created_at?: string
          created_by?: string
          description?: string
          due_date?: string | null
          id?: string
          maintenance_bill_id?: string | null
          month_id?: string
          particulars?: string
          society_id?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_society_bill_maintenance_bill_id_fkey"
            columns: ["maintenance_bill_id"]
            isOneToOne: false
            referencedRelation: "maintenance_bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_society_bill_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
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
          metadata: Json | null
          target_roles: string[] | null
          target_users: string[] | null
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          metadata?: Json | null
          target_roles?: string[] | null
          target_users?: string[] | null
          title: string
          type: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          metadata?: Json | null
          target_roles?: string[] | null
          target_users?: string[] | null
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      outstanding_bills: {
        Row: {
          bill_month: string
          bill_type: string
          created_at: string
          due_date: string
          flat_number: string
          id: string
          interest_on_principal: number | null
          member_id: string
          month_id: string | null
          original_bill_id: string
          outstanding_amount: number
          resolved_at: string | null
          society_id: string
          status: string
          updated_at: string
          wing_building_no: string | null
        }
        Insert: {
          bill_month: string
          bill_type: string
          created_at?: string
          due_date: string
          flat_number: string
          id?: string
          interest_on_principal?: number | null
          member_id: string
          month_id?: string | null
          original_bill_id: string
          outstanding_amount: number
          resolved_at?: string | null
          society_id: string
          status?: string
          updated_at?: string
          wing_building_no?: string | null
        }
        Update: {
          bill_month?: string
          bill_type?: string
          created_at?: string
          due_date?: string
          flat_number?: string
          id?: string
          interest_on_principal?: number | null
          member_id?: string
          month_id?: string | null
          original_bill_id?: string
          outstanding_amount?: number
          resolved_at?: string | null
          society_id?: string
          status?: string
          updated_at?: string
          wing_building_no?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_outstanding_bills_member"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "society_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_outstanding_bills_society"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      ownership_history: {
        Row: {
          buying_date: string
          created_at: string | null
          has_documents: boolean
          id: string
          owner_name: string
          society_member_id: string
          transfer_date: string | null
        }
        Insert: {
          buying_date: string
          created_at?: string | null
          has_documents?: boolean
          id?: string
          owner_name: string
          society_member_id: string
          transfer_date?: string | null
        }
        Update: {
          buying_date?: string
          created_at?: string | null
          has_documents?: boolean
          id?: string
          owner_name?: string
          society_member_id?: string
          transfer_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ownership_history_society_member_id_fkey"
            columns: ["society_member_id"]
            isOneToOne: false
            referencedRelation: "society_members"
            referencedColumns: ["id"]
          },
        ]
      }
      role_history: {
        Row: {
          created_at: string | null
          date: string
          id: string
          remarks: string | null
          role: string
          society_member_id: string
        }
        Insert: {
          created_at?: string | null
          date?: string
          id?: string
          remarks?: string | null
          role: string
          society_member_id: string
        }
        Update: {
          created_at?: string | null
          date?: string
          id?: string
          remarks?: string | null
          role?: string
          society_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_history_society_member_id_fkey"
            columns: ["society_member_id"]
            isOneToOne: false
            referencedRelation: "society_members"
            referencedColumns: ["id"]
          },
        ]
      }
      security_audit_log: {
        Row: {
          action: string
          details: Json | null
          id: string
          ip_address: unknown | null
          resource_id: string | null
          resource_type: string | null
          timestamp: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          details?: Json | null
          id?: string
          ip_address?: unknown | null
          resource_id?: string | null
          resource_type?: string | null
          timestamp?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          details?: Json | null
          id?: string
          ip_address?: unknown | null
          resource_id?: string | null
          resource_type?: string | null
          timestamp?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      societies: {
        Row: {
          address: string
          branch_id: number | null
          created_at: string | null
          id: string
          manager_id: string | null
          name: string
          registration_no: string | null
          status: string
          wings: Json[] | null
        }
        Insert: {
          address: string
          branch_id?: number | null
          created_at?: string | null
          id?: string
          manager_id?: string | null
          name: string
          registration_no?: string | null
          status?: string
          wings?: Json[] | null
        }
        Update: {
          address?: string
          branch_id?: number | null
          created_at?: string | null
          id?: string
          manager_id?: string | null
          name?: string
          registration_no?: string | null
          status?: string
          wings?: Json[] | null
        }
        Relationships: [
          {
            foreignKeyName: "societies_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "societies_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
        ]
      }
      society_bank_accounts: {
        Row: {
          account_holder_name: string
          account_number: string
          account_type: string
          bank_name: string
          barcode_image: string | null
          branch_name: string
          created_at: string
          id: string
          ifsc_code: string
          is_primary: boolean | null
          society_id: string
          updated_at: string
          upi_id: string | null
        }
        Insert: {
          account_holder_name: string
          account_number: string
          account_type: string
          bank_name: string
          barcode_image?: string | null
          branch_name: string
          created_at?: string
          id?: string
          ifsc_code: string
          is_primary?: boolean | null
          society_id: string
          updated_at?: string
          upi_id?: string | null
        }
        Update: {
          account_holder_name?: string
          account_number?: string
          account_type?: string
          bank_name?: string
          barcode_image?: string | null
          branch_name?: string
          created_at?: string
          id?: string
          ifsc_code?: string
          is_primary?: boolean | null
          society_id?: string
          updated_at?: string
          upi_id?: string | null
        }
        Relationships: []
      }
      society_charges: {
        Row: {
          charge_patterns: Json | null
          created_at: string | null
          custom_charges: Json | null
          fine_charge: number | null
          id: string
          interest_rate: number | null
          outstanding_charge: number | null
          parking_charge: number | null
          repairing_charge: number | null
          sinking_charge: number | null
          society_id: string
          sqft_rate: number | null
          stilt_charge: number | null
          updated_at: string | null
        }
        Insert: {
          charge_patterns?: Json | null
          created_at?: string | null
          custom_charges?: Json | null
          fine_charge?: number | null
          id?: string
          interest_rate?: number | null
          outstanding_charge?: number | null
          parking_charge?: number | null
          repairing_charge?: number | null
          sinking_charge?: number | null
          society_id: string
          sqft_rate?: number | null
          stilt_charge?: number | null
          updated_at?: string | null
        }
        Update: {
          charge_patterns?: Json | null
          created_at?: string | null
          custom_charges?: Json | null
          fine_charge?: number | null
          id?: string
          interest_rate?: number | null
          outstanding_charge?: number | null
          parking_charge?: number | null
          repairing_charge?: number | null
          sinking_charge?: number | null
          society_id?: string
          sqft_rate?: number | null
          stilt_charge?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "society_charges_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      society_expense: {
        Row: {
          amount: number
          category: string
          created_at: string
          date: string
          description: string
          id: number
          payment_method: string
          reference_number: string
          society_id: string
        }
        Insert: {
          amount: number
          category?: string
          created_at?: string
          date: string
          description?: string
          id?: number
          payment_method?: string
          reference_number?: string
          society_id?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          date?: string
          description?: string
          id?: number
          payment_method?: string
          reference_number?: string
          society_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "society_expense_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      society_members: {
        Row: {
          auth_user_id: string | null
          branch_id: number | null
          created_at: string | null
          email: string | null
          flat_area_sqft: number | null
          flat_number: string
          flat_owner_name: string | null
          flat_type: string | null
          four_wheelers: number | null
          has_electricity_bill: boolean | null
          has_id_proof: boolean | null
          has_maid: boolean | null
          has_maintenance_receipt: boolean | null
          has_noc: boolean | null
          has_pet: boolean | null
          has_police_verification: boolean | null
          has_property_tax: boolean | null
          has_rent_agreement: boolean | null
          has_share_certificate: boolean | null
          id: string
          maintenance_charge: number | null
          member_type: string | null
          outstanding: boolean | null
          owner_contact: string | null
          parking_charges: boolean | null
          phone: string
          registration_number: string | null
          remarks: string | null
          society_id: string
          status: string
          stilt: boolean | null
          tenant_contact: string | null
          tenant_name: string | null
          two_wheelers: number | null
          updated_at: string | null
          user_id: string | null
          wing_building_no: string | null
        }
        Insert: {
          auth_user_id?: string | null
          branch_id?: number | null
          created_at?: string | null
          email?: string | null
          flat_area_sqft?: number | null
          flat_number: string
          flat_owner_name?: string | null
          flat_type?: string | null
          four_wheelers?: number | null
          has_electricity_bill?: boolean | null
          has_id_proof?: boolean | null
          has_maid?: boolean | null
          has_maintenance_receipt?: boolean | null
          has_noc?: boolean | null
          has_pet?: boolean | null
          has_police_verification?: boolean | null
          has_property_tax?: boolean | null
          has_rent_agreement?: boolean | null
          has_share_certificate?: boolean | null
          id?: string
          maintenance_charge?: number | null
          member_type?: string | null
          outstanding?: boolean | null
          owner_contact?: string | null
          parking_charges?: boolean | null
          phone: string
          registration_number?: string | null
          remarks?: string | null
          society_id: string
          status?: string
          stilt?: boolean | null
          tenant_contact?: string | null
          tenant_name?: string | null
          two_wheelers?: number | null
          updated_at?: string | null
          user_id?: string | null
          wing_building_no?: string | null
        }
        Update: {
          auth_user_id?: string | null
          branch_id?: number | null
          created_at?: string | null
          email?: string | null
          flat_area_sqft?: number | null
          flat_number?: string
          flat_owner_name?: string | null
          flat_type?: string | null
          four_wheelers?: number | null
          has_electricity_bill?: boolean | null
          has_id_proof?: boolean | null
          has_maid?: boolean | null
          has_maintenance_receipt?: boolean | null
          has_noc?: boolean | null
          has_pet?: boolean | null
          has_police_verification?: boolean | null
          has_property_tax?: boolean | null
          has_rent_agreement?: boolean | null
          has_share_certificate?: boolean | null
          id?: string
          maintenance_charge?: number | null
          member_type?: string | null
          outstanding?: boolean | null
          owner_contact?: string | null
          parking_charges?: boolean | null
          phone?: string
          registration_number?: string | null
          remarks?: string | null
          society_id?: string
          status?: string
          stilt?: boolean | null
          tenant_contact?: string | null
          tenant_name?: string | null
          two_wheelers?: number | null
          updated_at?: string | null
          user_id?: string | null
          wing_building_no?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "society_members_auth_user_id_fkey"
            columns: ["auth_user_id"]
            isOneToOne: false
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "society_members_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "society_members_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_payments: {
        Row: {
          amount: number
          branch_id: number | null
          id: string
          notes: string | null
          payment_date: string | null
          payment_method: string | null
          payment_status: string
          transaction_id: string | null
          valid_until: string
        }
        Insert: {
          amount: number
          branch_id?: number | null
          id?: string
          notes?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_status: string
          transaction_id?: string | null
          valid_until: string
        }
        Update: {
          amount?: number
          branch_id?: number | null
          id?: string
          notes?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_status?: string
          transaction_id?: string | null
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_payments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          assigned_to: string | null
          branch_id: number | null
          category: string
          created_at: string | null
          created_by: string
          description: string
          flat_no: string | null
          id: string
          location_of_issue: string | null
          priority: string
          society_id: string | null
          status: string
          title: string
          updated_at: string | null
          wing_no: string | null
        }
        Insert: {
          assigned_to?: string | null
          branch_id?: number | null
          category: string
          created_at?: string | null
          created_by: string
          description: string
          flat_no?: string | null
          id?: string
          location_of_issue?: string | null
          priority?: string
          society_id?: string | null
          status?: string
          title: string
          updated_at?: string | null
          wing_no?: string | null
        }
        Update: {
          assigned_to?: string | null
          branch_id?: number | null
          category?: string
          created_at?: string | null
          created_by?: string
          description?: string
          flat_no?: string | null
          id?: string
          location_of_issue?: string | null
          priority?: string
          society_id?: string | null
          status?: string
          title?: string
          updated_at?: string | null
          wing_no?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tickets_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      timesheets: {
        Row: {
          comments: string | null
          created_at: string | null
          date: string
          hours_worked: number
          id: string
          status: string
          tasks_completed: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          comments?: string | null
          created_at?: string | null
          date: string
          hours_worked: number
          id?: string
          status?: string
          tasks_completed: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          comments?: string | null
          created_at?: string | null
          date?: string
          hours_worked?: number
          id?: string
          status?: string
          tasks_completed?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "timesheets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "auth_users"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          category: string
          created_at: string | null
          created_by: string
          description: string
          id: string
          metadata: Json | null
          payment_method: string | null
          reference_number: string | null
          society_id: string
          subtype: string | null
          transaction_date: string
          type: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          category: string
          created_at?: string | null
          created_by: string
          description: string
          id?: string
          metadata?: Json | null
          payment_method?: string | null
          reference_number?: string | null
          society_id: string
          subtype?: string | null
          transaction_date: string
          type: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string | null
          created_by?: string
          description?: string
          id?: string
          metadata?: Json | null
          payment_method?: string | null
          reference_number?: string | null
          society_id?: string
          subtype?: string | null
          transaction_date?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_society_id_fkey"
            columns: ["society_id"]
            isOneToOne: false
            referencedRelation: "societies"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_bills: {
        Row: {
          ad_title: string
          advertisement_id: string | null
          amount: number
          created_at: string | null
          created_by: string
          description: string
          due_date: string
          id: string
          society_id: string
          status: string
          updated_at: string | null
          vendor_name: string
        }
        Insert: {
          ad_title: string
          advertisement_id?: string | null
          amount: number
          created_at?: string | null
          created_by: string
          description: string
          due_date: string
          id?: string
          society_id: string
          status?: string
          updated_at?: string | null
          vendor_name: string
        }
        Update: {
          ad_title?: string
          advertisement_id?: string | null
          amount?: number
          created_at?: string | null
          created_by?: string
          description?: string
          due_date?: string
          id?: string
          society_id?: string
          status?: string
          updated_at?: string | null
          vendor_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_bills_advertisement_id_fkey"
            columns: ["advertisement_id"]
            isOneToOne: false
            referencedRelation: "advertisements"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_services: {
        Row: {
          actual_cost: number | null
          contact_person: string | null
          contact_phone: string | null
          created_at: string
          created_by: string
          description: string
          estimated_cost: number | null
          id: string
          notes: string | null
          service_type: string
          society_id: string
          status: string
          updated_at: string
          vendor_name: string
          visit_date: string
          visit_time: string | null
        }
        Insert: {
          actual_cost?: number | null
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by: string
          description: string
          estimated_cost?: number | null
          id?: string
          notes?: string | null
          service_type: string
          society_id: string
          status?: string
          updated_at?: string
          vendor_name: string
          visit_date: string
          visit_time?: string | null
        }
        Update: {
          actual_cost?: number | null
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string
          description?: string
          estimated_cost?: number | null
          id?: string
          notes?: string | null
          service_type?: string
          society_id?: string
          status?: string
          updated_at?: string
          vendor_name?: string
          visit_date?: string
          visit_time?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_collection: {
        Args: {
          p_amount: number
          p_created_by: string
          p_description: string
          p_flat_number?: string
          p_member_name?: string
          p_metadata?: Json
          p_payment_method: string
          p_reference_number: string
          p_society_id: string
          p_transaction_date: string
        }
        Returns: string
      }
      add_fixed_deposit: {
        Args: {
          p_account_number: string
          p_amount: number
          p_bank_name: string
          p_created_by: string
          p_description: string
          p_interest_rate: number
          p_maturity_date: string
          p_metadata?: Json
          p_reference_number?: string
          p_society_id: string
          p_transaction_date: string
        }
        Returns: string
      }
      add_society_expense: {
        Args: {
          p_amount: number
          p_created_by: string
          p_description: string
          p_metadata?: Json
          p_payment_method: string
          p_reference_number: string
          p_society_id: string
          p_transaction_date: string
        }
        Returns: string
      }
      create_outstanding_bills_for_last_month: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_member_data: {
        Args: { user_id: string }
        Returns: {
          flat_number: string
          member_type: string
          society_id: string
          status: string
        }[]
      }
      get_society_branch_id: {
        Args: { target_society_id: string }
        Returns: number
      }
      get_user_branch_id: {
        Args: { user_uuid: string }
        Returns: number
      }
      get_user_managed_societies: {
        Args: { user_uuid: string }
        Returns: {
          society_id: string
        }[]
      }
      get_user_role: {
        Args: { user_uuid: string }
        Returns: string
      }
      get_user_societies: {
        Args: { user_uuid: string }
        Returns: {
          society_id: string
        }[]
      }
      hash_password: {
        Args: { password: string }
        Returns: string
      }
      is_admin_user: {
        Args: { user_uuid: string }
        Returns: boolean
      }
      is_committee_member: {
        Args: { target_society_id: string; user_uuid: string }
        Returns: boolean
      }
      log_security_event: {
        Args: {
          p_action: string
          p_details?: Json
          p_ip_address?: unknown
          p_resource_id?: string
          p_resource_type?: string
          p_user_agent?: string
          p_user_id: string
        }
        Returns: string
      }
      sync_maintenance_bills_to_outstanding: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      user_can_access_maintenance: {
        Args: { target_society_id: string; user_uuid: string }
        Returns: boolean
      }
      user_can_access_society: {
        Args: { target_society_id: string; user_uuid: string }
        Returns: boolean
      }
      user_can_manage_society: {
        Args: { target_society_id: string; user_uuid: string }
        Returns: boolean
      }
    }
    Enums: {
      transaction_category: "society_expense" | "collection" | "fixed_deposit"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      transaction_category: ["society_expense", "collection", "fixed_deposit"],
    },
  },
} as const
