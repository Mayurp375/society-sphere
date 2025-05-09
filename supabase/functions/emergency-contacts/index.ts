
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseKey);

    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const endpoint = pathParts[pathParts.length - 2] || pathParts[pathParts.length - 1];
    const id = pathParts[pathParts.length - 1] !== endpoint ? pathParts[pathParts.length - 1] : null;
    const body = req.method !== 'GET' ? await req.json() : {};
    
    // Extract user information for role-based access control
    const authHeader = req.headers.get('Authorization');
    let user = null;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');
      const { data: userData, error: authError } = await supabase.auth.getUser(token);
      
      if (authError) {
        console.error("Authentication error:", authError);
        throw authError;
      }
      
      user = userData?.user || null;
    }
    
    // Handle emergency contacts endpoint
    if (!endpoint || endpoint === 'emergency-contacts') {
      // GET all contacts with role-based filtering
      if (req.method === 'GET') {
        console.log("Fetching contacts with role-based access control");
        
        // Extract role and societyId/branchId from the request
        const role = url.searchParams.get('role');
        const societyId = url.searchParams.get('societyId');
        const branchId = url.searchParams.get('branchId');
        
        console.log(`Role: ${role}, SocietyId: ${societyId}, BranchId: ${branchId}`);
        
        let query = supabase.from('emergency_contacts').select(`
          *,
          society:societies(id, name)
        `);
        
        // Apply filters based on role
        if (role === 'ADMIN' && branchId) {
          // Admin can see all contacts of all societies in their branch
          // We don't filter here as that would be done in the frontend based on branchId
          console.log("Admin access: showing all contacts");
        } 
        else if (role === 'MANAGER' && societyId) {
          // Manager can only see contacts for assigned societies
          query = query.eq('society_id', societyId);
          console.log(`Manager access: filtering for society ${societyId}`);
        }
        else if (['SCT', 'COMMITTEE', 'MEMBER', 'TENANT'].includes(role || '') && societyId) {
          // Members can only see contacts for their society
          query = query.or(`society_id.eq.${societyId},society_id.is.null`);
          console.log(`Member access: filtering for society ${societyId}`);
        }
        
        const { data, error } = await query;
        
        if (error) {
          console.error("Error fetching contacts:", error);
          throw error;
        }
        
        return new Response(JSON.stringify({ contacts: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        });
      }
      
      // POST - create a new contact
      else if (req.method === 'POST') {
        const contactData = body;
        console.log("Creating contact:", contactData);
        
        // Process society_id for "All Societies" selection
        if (contactData.society_id === 'all_societies') {
          contactData.society_id = null;
        }
        
        // Make sure society_name is either a valid value or null
        if (contactData.society_name === undefined) {
          contactData.society_name = null;
        }
        
        const { data, error } = await supabase
          .from('emergency_contacts')
          .insert(contactData)
          .select();
        
        if (error) {
          console.error("Error creating contact:", error);
          throw error;
        }
        
        return new Response(JSON.stringify({ message: "Contact created successfully", contact: data[0] }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 201,
        });
      }
      
      // DELETE - delete a contact by ID
      else if (req.method === 'DELETE') {
        // Extract the contact ID from request body if not in URL
        const idToDelete = id || body.id;
        console.log("Deleting contact with ID:", idToDelete);
        
        if (!idToDelete) {
          return new Response(JSON.stringify({ message: "Contact ID is required" }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400,
          });
        }
        
        const { error } = await supabase
          .from('emergency_contacts')
          .delete()
          .eq('id', idToDelete);
        
        if (error) {
          console.error("Error deleting contact:", error);
          throw error;
        }
        
        return new Response(JSON.stringify({ message: "Contact deleted successfully" }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        });
      }
      
      // PUT - update a contact by ID
      else if (req.method === 'PUT' && id) {
        const contactData = body;
        console.log("Updating contact with ID:", id, contactData);
        
        // Process society_id for "All Societies" selection
        if (contactData.society_id === 'all_societies') {
          contactData.society_id = null;
        }
        
        const { data, error } = await supabase
          .from('emergency_contacts')
          .update(contactData)
          .eq('id', id)
          .select();
        
        if (error) {
          console.error("Error updating contact:", error);
          throw error;
        }
        
        return new Response(JSON.stringify({ message: "Contact updated successfully", contact: data[0] }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        });
      }
    } 
    // Handle financial reports endpoints
    else if (endpoint === 'financial-reports') {
      // GET financial reports
      if (req.method === 'GET') {
        console.log("Fetching financial reports");
        
        // Extract parameters
        const role = url.searchParams.get('role');
        const societyId = url.searchParams.get('societyId');
        const branchId = url.searchParams.get('branchId');
        const reportType = url.searchParams.get('reportType');
        const startDate = url.searchParams.get('startDate');
        const endDate = url.searchParams.get('endDate');
        
        console.log(`Role: ${role}, SocietyId: ${societyId}, ReportType: ${reportType}, DateRange: ${startDate} - ${endDate}`);
        
        let query;
        
        // Select the appropriate table based on report type
        if (reportType === 'society_expense') {
          query = supabase
            .from('society_expense')
            .select('*, society:societies(id, name)')
            .order('date', { ascending: false });
        } else if (reportType === 'collection') {
          query = supabase
            .from('collection_report')
            .select('*, society:societies(id, name)')
            .order('collection_date', { ascending: false });
        } else if (reportType === 'fd_details') {
          query = supabase
            .from('fd_details_report')
            .select('*, society:societies(id, name)')
            .order('fd_date', { ascending: false });
        } else {
          // Default to all transactions
          query = supabase
            .from('transactions')
            .select('*, society:societies(id, name)')
            .order('transaction_date', { ascending: false });
        }
        
        // Apply filters based on role and society
        if (societyId && societyId !== 'all') {
          query = query.eq('society_id', societyId);
        }
        
        // Apply date range filters if provided
        if (startDate) {
          if (reportType === 'society_expense') {
            query = query.gte('date', startDate);
          } else if (reportType === 'collection') {
            query = query.gte('collection_date', startDate);
          } else if (reportType === 'fd_details') {
            query = query.gte('fd_date', startDate);
          } else {
            query = query.gte('transaction_date', startDate);
          }
        }
        
        if (endDate) {
          if (reportType === 'society_expense') {
            query = query.lte('date', endDate);
          } else if (reportType === 'collection') {
            query = query.lte('collection_date', endDate);
          } else if (reportType === 'fd_details') {
            query = query.lte('fd_date', endDate);
          } else {
            query = query.lte('transaction_date', endDate);
          }
        }
        
        const { data, error } = await query;
        
        if (error) {
          console.error(`Error fetching ${reportType} reports:`, error);
          throw error;
        }
        
        return new Response(JSON.stringify({ reports: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        });
      }
      
      // POST - create a new financial report
      else if (req.method === 'POST') {
        const reportData = body;
        console.log("Creating financial report:", reportData);
        const reportType = url.searchParams.get('reportType') || reportData.reportType;
        
        let tableName;
        let result;
        
        // Determine which table to insert into based on report type
        if (reportType === 'society_expense') {
          tableName = 'society_expense';
        } else if (reportType === 'collection') {
          tableName = 'collection_report';
        } else if (reportType === 'fd_details') {
          tableName = 'fd_details_report';
        } else {
          tableName = 'transactions';
        }
        
        // Insert data into the appropriate table
        result = await supabase
          .from(tableName)
          .insert(reportData)
          .select();
        
        if (result.error) {
          console.error(`Error creating ${reportType} report:`, result.error);
          throw result.error;
        }
        
        return new Response(JSON.stringify({ message: "Report created successfully", report: result.data[0] }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 201,
        });
      }
      
      // DELETE - delete a financial report
      else if (req.method === 'DELETE') {
        const reportType = url.searchParams.get('reportType');
        const idToDelete = id || body.id;
        
        if (!idToDelete) {
          return new Response(JSON.stringify({ message: "Report ID is required" }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400,
          });
        }
        
        console.log(`Deleting ${reportType} report with ID:`, idToDelete);
        
        let tableName;
        
        // Determine which table to delete from based on report type
        if (reportType === 'society_expense') {
          tableName = 'society_expense';
        } else if (reportType === 'collection') {
          tableName = 'collection_report';
        } else if (reportType === 'fd_details') {
          tableName = 'fd_details_report';
        } else {
          tableName = 'transactions';
        }
        
        const { error } = await supabase
          .from(tableName)
          .delete()
          .eq('id', idToDelete);
        
        if (error) {
          console.error(`Error deleting ${reportType} report:`, error);
          throw error;
        }
        
        return new Response(JSON.stringify({ message: "Report deleted successfully" }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        });
      }
      
      // PUT - update a financial report
      else if (req.method === 'PUT' && id) {
        const reportData = body;
        const reportType = url.searchParams.get('reportType');
        
        console.log(`Updating ${reportType} report with ID:`, id, reportData);
        
        let tableName;
        
        // Determine which table to update based on report type
        if (reportType === 'society_expense') {
          tableName = 'society_expense';
        } else if (reportType === 'collection') {
          tableName = 'collection_report';
        } else if (reportType === 'fd_details') {
          tableName = 'fd_details_report';
        } else {
          tableName = 'transactions';
        }
        
        const { data, error } = await supabase
          .from(tableName)
          .update(reportData)
          .eq('id', id)
          .select();
        
        if (error) {
          console.error(`Error updating ${reportType} report:`, error);
          throw error;
        }
        
        return new Response(JSON.stringify({ message: "Report updated successfully", report: data[0] }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        });
      }
    }
    
    return new Response(JSON.stringify({ message: "Invalid request" }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
    
  } catch (error) {
    console.error("Server error:", error);
    
    return new Response(JSON.stringify({ message: error.message || "An error occurred" }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
