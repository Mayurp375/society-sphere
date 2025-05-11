
// import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
// import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// const corsHeaders = {
//   'Access-Control-Allow-Origin': '*',
//   'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
//   'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
// };

// serve(async (req) => {
//   // Handle CORS preflight requests
//   if (req.method === 'OPTIONS') {
//     return new Response(null, { headers: corsHeaders });
//   }

//   try {
//     // Create Supabase client
//     const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
//     const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
//     const supabase = createClient(supabaseUrl, supabaseKey);

//     const url = new URL(req.url);
//     const contactId = url.pathname.split('/').pop();
//     const body = req.method !== 'GET' ? await req.json() : {};
    
//     // Extract user information for role-based access control
//     const authHeader = req.headers.get('Authorization');
//     let user = null;
    
//     if (authHeader && authHeader.startsWith('Bearer ')) {
//       const token = authHeader.replace('Bearer ', '');
//       const { data: userData, error: authError } = await supabase.auth.getUser(token);
      
//       if (authError) {
//         console.error("Authentication error:", authError);
//         throw authError;
//       }
      
//       user = userData?.user || null;
//     }
    
//     // GET all contacts with role-based filtering
//     if (req.method === 'GET') {
//       console.log("Fetching contacts with role-based access control");
      
//       // Extract role and societyId/branchId from the request
//       const role = url.searchParams.get('role');
//       const societyId = url.searchParams.get('societyId');
//       const branchId = url.searchParams.get('branchId');
      
//       console.log(`Role: ${role}, SocietyId: ${societyId}, BranchId: ${branchId}`);
      
//       let query = supabase.from('emergency_contacts').select(`
//         *,
//         society:society_name(id, name)
//       `);
      
//       // Apply filters based on role
//       if (role === 'ADMIN' && branchId) {
//         // Admin can see all contacts of all societies in their branch
//         // We don't filter here as that would be done in the frontend based on branchId
//         console.log("Admin access: showing all contacts");
//       } 
//       else if (role === 'MANAGER' && societyId) {
//         // Manager can only see contacts for assigned societies
//         query = query.eq('society_name', societyId);
//         console.log(`Manager access: filtering for society ${societyId}`);
//       }
//       else if (['SCT', 'COMMITTEE', 'MEMBER', 'TENANT'].includes(role || '') && societyId) {
//         // Members can only see contacts for their society
//         query = query.or(`society_name.eq.${societyId},society_name.is.null`);
//         console.log(`Member access: filtering for society ${societyId}`);
//       }
      
//       const { data, error } = await query;
      
//       if (error) {
//         console.error("Error fetching contacts:", error);
//         throw error;
//       }
      
//       return new Response(JSON.stringify({ contacts: data }), {
//         headers: { ...corsHeaders, 'Content-Type': 'application/json' },
//         status: 200,
//       });
//     }
    
//     // POST - create a new contact
//     else if (req.method === 'POST') {
//       const contactData = body;
//       console.log("Creating contact:", contactData);
      
//       // Process society_id for "All Societies" selection
//       if (contactData.society_id === 'all_societies') {
//         contactData.society_id = null;
//       }
      
//       // Make sure society_name is either a valid value or null
//       if (contactData.society_name === undefined) {
//         contactData.society_name = null;
//       }
      
//       const { data, error } = await supabase
//         .from('emergency_contacts')
//         .insert(contactData)
//         .select();
      
//       if (error) {
//         console.error("Error creating contact:", error);
//         throw error;
//       }
      
//       return new Response(JSON.stringify({ message: "Contact created successfully", contact: data[0] }), {
//         headers: { ...corsHeaders, 'Content-Type': 'application/json' },
//         status: 201,
//       });
//     }
    
//     // DELETE - delete a contact by ID
//     else if (req.method === 'DELETE') {
//       // Extract the contact ID from request body if not in URL
//       const idToDelete = contactId || body.id;
//       console.log("Deleting contact with ID:", idToDelete);
      
//       if (!idToDelete) {
//         return new Response(JSON.stringify({ message: "Contact ID is required" }), {
//           headers: { ...corsHeaders, 'Content-Type': 'application/json' },
//           status: 400,
//         });
//       }
      
//       const { error } = await supabase
//         .from('emergency_contacts')
//         .delete()
//         .eq('id', idToDelete);
      
//       if (error) {
//         console.error("Error deleting contact:", error);
//         throw error;
//       }
      
//       return new Response(JSON.stringify({ message: "Contact deleted successfully" }), {
//         headers: { ...corsHeaders, 'Content-Type': 'application/json' },
//         status: 200,
//       });
//     }
    
//     // PUT - update a contact by ID
//     else if (req.method === 'PUT' && contactId) {
//       const contactData = body;
//       console.log("Updating contact with ID:", contactId, contactData);
      
//       // Process society_id for "All Societies" selection
//       if (contactData.society_id === 'all_societies') {
//         contactData.society_id = null;
//       }
      
//       const { data, error } = await supabase
//         .from('emergency_contacts')
//         .update(contactData)
//         .eq('id', contactId)
//         .select();
      
//       if (error) {
//         console.error("Error updating contact:", error);
//         throw error;
//       }
      
//       return new Response(JSON.stringify({ message: "Contact updated successfully", contact: data[0] }), {
//         headers: { ...corsHeaders, 'Content-Type': 'application/json' },
//         status: 200,
//       });
//     }
    
//     return new Response(JSON.stringify({ message: "Invalid request" }), {
//       headers: { ...corsHeaders, 'Content-Type': 'application/json' },
//       status: 400,
//     });
    
//   } catch (error) {
//     console.error("Server error:", error);
    
//     return new Response(JSON.stringify({ message: error.message || "An error occurred" }), {
//       headers: { ...corsHeaders, 'Content-Type': 'application/json' },
//       status: 500,
//     });
//   }
// });
