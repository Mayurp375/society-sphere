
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
    const contactId = url.pathname.split('/').pop();
    
    // GET all contacts
    if (req.method === 'GET') {
      console.log("Fetching contacts");
      
      const { data, error } = await supabase
        .from('contacts')
        .select(`
          *,
          society:society_id(id, name)
        `);
      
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
      const contactData = await req.json();
      console.log("Creating contact:", contactData);
      
      // Process society_id for "All Societies" selection
      if (contactData.society_id === 'all_societies') {
        contactData.society_id = null;
      }
      
      const { data, error } = await supabase
        .from('contacts')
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
    else if (req.method === 'DELETE' && contactId) {
      console.log("Deleting contact with ID:", contactId);
      
      const { error } = await supabase
        .from('contacts')
        .delete()
        .eq('id', contactId);
      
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
    else if (req.method === 'PUT' && contactId) {
      const contactData = await req.json();
      console.log("Updating contact with ID:", contactId, contactData);
      
      // Process society_id for "All Societies" selection
      if (contactData.society_id === 'all_societies') {
        contactData.society_id = null;
      }
      
      const { data, error } = await supabase
        .from('contacts')
        .update(contactData)
        .eq('id', contactId)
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
