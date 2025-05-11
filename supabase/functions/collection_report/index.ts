
// import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
// import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.12.0';

// // Set up CORS headers
// const corsHeaders = {
//   'Access-Control-Allow-Origin': '*',
//   'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
// };

// interface CollectionRequest {
//   societyId: string;
//   amount: number;
//   description: string;
//   transactionDate: string;
//   paymentMethod: string;
//   referenceNumber?: string;
//   flatNumber: string;
//   memberName: string;
//   category: string;
//   metadata?: Record<string, unknown>;
//   operation: string; // Added operation field to the request body
// }

// interface ReportRequest {
//   societyId: string;
//   startDate: string;
//   endDate: string;
//   flatNumber?: string;
//   operation: string; // Added operation field to the request body
// }

// serve(async (req) => {
//   console.log('Collection report function called:', req.method);
  
//   // Handle CORS preflight requests
//   if (req.method === 'OPTIONS') {
//     return new Response(null, { headers: corsHeaders });
//   }
  
//   try {
//     // Get the authorization header
//     const authHeader = req.headers.get('Authorization');
//     if (!authHeader) {
//       console.log('No authorization header provided');
//       return new Response(
//         JSON.stringify({ error: 'No authorization header provided' }),
//         { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//       );
//     }
    
//     // Create a Supabase client
//     const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
//     const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    
//     console.log('Creating Supabase client with URL:', supabaseUrl);
//     const supabaseClient = createClient(supabaseUrl, supabaseKey);
    
//     // Get the user ID from the JWT token
//     const { data: { user }, error: userError } = await supabaseClient.auth.getUser(
//       authHeader.replace('Bearer ', '')
//     );

//     if (userError) {
//       console.log('Error validating token:', userError);
//       return new Response(
//         JSON.stringify({ error: 'Invalid authorization token' }),
//         { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//       );
//     }

//     if (!user) {
//       console.log('No user found in token');
//       return new Response(
//         JSON.stringify({ error: 'No user found in authorization token' }),
//         { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//       );
//     }
    
//     console.log('Authenticated user ID:', user.id);
    
//     // Get request body
//     const body = await req.json();
//     const operation = body.operation; // Get operation from body
//     console.log(`Processing ${operation} operation with data:`, JSON.stringify(body));

//     if (!operation) {
//       return new Response(
//         JSON.stringify({ error: 'Operation parameter is required' }),
//         { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//       );
//     }

//     let result;
    
//     switch (operation) {
//       case 'add':
//         const collectionData = body as CollectionRequest;
//         console.log('Adding collection with data:', JSON.stringify(collectionData));
//         result = await addCollection(supabaseClient, collectionData, user.id);
//         break;
        
//       case 'report':
//         const reportData = body as ReportRequest;
//         console.log('Getting collection report with data:', JSON.stringify(reportData));
//         result = await getCollectionReport(supabaseClient, reportData);
//         break;
        
//       default:
//         return new Response(
//           JSON.stringify({ error: 'Invalid operation' }),
//           { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//         );
//     }
    
//     console.log('Operation completed successfully with result:', JSON.stringify(result));
//     return new Response(
//       JSON.stringify(result),
//       { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//     );
//   } catch (error) {
//     console.error('Error in collection_report function:', error.message, error.stack);
    
//     return new Response(
//       JSON.stringify({ error: error.message }),
//       { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//     );
//   }
// });

// // Function to add a collection
// async function addCollection(supabase, data: CollectionRequest, userId: string) {
//   console.log('Adding collection with user ID:', userId);
  
//   try {
//     // Ensure all required parameters are present
//     if (!data.societyId || !data.amount || !data.description || 
//         !data.transactionDate || !data.paymentMethod || 
//         !data.flatNumber || !data.memberName) {
//       throw new Error('Missing required collection parameters');
//     }

//     const { data: result, error } = await supabase.rpc('add_collection', {
//       p_society_id: data.societyId,
//       p_amount: data.amount,
//       p_description: data.description,
//       p_transaction_date: data.transactionDate,
//       p_payment_method: data.paymentMethod,
//       p_reference_number: data.referenceNumber || null,
//       p_created_by: userId,
//       p_flat_number: data.flatNumber,
//       p_member_name: data.memberName,
//       p_metadata: data.metadata ? JSON.stringify(data.metadata) : '{}'
//     });
    
//     if (error) {
//       console.error('Error in add_collection RPC call:', error);
//       throw new Error(error.message);
//     }
    
//     console.log('Collection added successfully with ID:', result);
//     return { success: true, id: result };
//   } catch (error) {
//     console.error('Error in addCollection function:', error);
//     throw error;
//   }
// }

// // Function to get collection report
// async function getCollectionReport(supabase, data: ReportRequest) {
//   try {
//     console.log('Getting collection report with params:', data);
    
//     // Query to get collections based on filters
//     let query = supabase
//       .from('transactions')
//       .select('*')
//       .eq('society_id', data.societyId)
//       .eq('type', 'income')
//       .eq('category', 'collection');
    
//     // Only apply date filters if provided
//     if (data.startDate && data.startDate.trim() !== '') {
//       query = query.gte('transaction_date', data.startDate);
//     }
    
//     if (data.endDate && data.endDate.trim() !== '') {
//       query = query.lte('transaction_date', data.endDate);
//     }
      
//     if (data.flatNumber) {
//       query = query.filter('metadata->flat_number', 'eq', data.flatNumber);
//     }
      
//     const { data: collections, error } = await query.order('transaction_date', { ascending: false });
      
//     if (error) {
//       console.error('Error fetching collections:', error);
//       throw new Error(error.message);
//     }
    
//     console.log(`Found ${collections?.length || 0} collection records`);
    
//     // Calculate total amount
//     const totalAmount = collections.reduce((sum, transaction) => sum + transaction.amount, 0);
    
//     // Format collections for the report
//     const formattedCollections = collections.map(collection => {
//       const metadata = collection.metadata || {};
//       return {
//         id: collection.id,
//         collection_date: collection.transaction_date,
//         amount: collection.amount,
//         flat_number: metadata.flat_number || 'N/A',
//         member_name: metadata.member_name || 'N/A',
//         collection_type: collection.subtype || 'Regular',
//         description: collection.description,
//         payment_method: collection.payment_method,
//         reference: collection.reference_number,
//         created_at: collection.created_at
//       };
//     });
    
//     return { 
//       success: true, 
//       data: formattedCollections,
//       totalAmount,
//       count: collections.length
//     };
//   } catch (error) {
//     console.error('Error getting collection report:', error);
//     throw error;
//   }
// }
