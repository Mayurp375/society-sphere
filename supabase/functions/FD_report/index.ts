
// import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
// import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.12.0';

// // Set up CORS headers
// const corsHeaders = {
//   'Access-Control-Allow-Origin': '*',
//   'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
// };

// interface FDRequest {
//   societyId: string;
//   amount: number;
//   description: string;
//   transactionDate: string;
//   bankName: string;
//   accountNumber: string;
//   interestRate: number;
//   maturityDate: string;
//   referenceNumber?: string;
//   sourceOfFunds?: string;
//   comments?: string;
//   operation: string; // Operation field to determine action
// }

// interface ReportRequest {
//   societyId: string;
//   startDate: string;
//   endDate: string;
//   operation: string; // Operation field to determine action
// }

// serve(async (req) => {
//   // Handle CORS preflight requests
//   if (req.method === 'OPTIONS') {
//     return new Response(null, { headers: corsHeaders });
//   }
  
//   try {
//     console.log("fd_details_report function called");
    
//     // Get the authorization header
//     const authHeader = req.headers.get('Authorization');
//     if (!authHeader) {
//       console.error("No authorization header provided");
//       return new Response(
//         JSON.stringify({ error: 'No authorization header provided' }),
//         { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//       );
//     }
    
//     // Create a Supabase client
//     const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
//     const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
//     const supabaseClient = createClient(supabaseUrl, supabaseKey);
    
//     // Get the user ID from the JWT token
//     const { data: { user }, error: userError } = await supabaseClient.auth.getUser(
//       authHeader.replace('Bearer ', '')
//     );

//     if (userError) {
//       console.error("Error validating token:", userError);
//       return new Response(
//         JSON.stringify({ error: 'Invalid authorization token' }),
//         { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//       );
//     }

//     if (!user) {
//       console.error("No user found in token");
//       return new Response(
//         JSON.stringify({ error: 'No user found in authorization token' }),
//         { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//       );
//     }
    
//     // Parse request body
//     const body = await req.json();
//     const operation = body.operation; // Get operation from body
//     console.log(`Processing ${operation} operation with data:`, body);
    
//     if (!operation) {
//       console.error("Operation parameter is required");
//       return new Response(
//         JSON.stringify({ error: 'Operation parameter is required' }),
//         { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//       );
//     }

//     let result;
    
//     switch (operation) {
//       case 'add':
//         const fdData = body as FDRequest;
//         result = await addFD(supabaseClient, fdData, user.id);
//         break;
        
//       case 'report':
//         const reportData = body as ReportRequest;
//         result = await getFDReport(supabaseClient, reportData);
//         break;
        
//       default:
//         console.error("Invalid operation:", operation);
//         return new Response(
//           JSON.stringify({ error: 'Invalid operation' }),
//           { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//         );
//     }
    
//     console.log("Operation completed successfully, returning result");
//     return new Response(
//       JSON.stringify(result),
//       { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//     );
//   } catch (error) {
//     console.error('Error:', error.message);
    
//     return new Response(
//       JSON.stringify({ error: error.message }),
//       { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//     );
//   }
// });

// // Function to add a fixed deposit
// async function addFD(supabase, data: FDRequest, userId: string) {
//   console.log("Adding fixed deposit with data:", data);
  
//   const metadata = {
//     bank_name: data.bankName,
//     account_number: data.accountNumber,
//     interest_rate: data.interestRate,
//     maturity_date: data.maturityDate,
//     source_of_funds: data.sourceOfFunds || 'Society Funds',
//     comments: data.comments || ''
//   };
  
//   const { data: result, error } = await supabase.rpc('add_fixed_deposit', {
//     p_society_id: data.societyId,
//     p_amount: data.amount,
//     p_description: data.description,
//     p_transaction_date: data.transactionDate,
//     p_created_by: userId,
//     p_bank_name: data.bankName,
//     p_account_number: data.accountNumber,
//     p_interest_rate: data.interestRate,
//     p_maturity_date: data.maturityDate,
//     p_reference_number: data.referenceNumber || null,
//     p_metadata: metadata
//   });
  
//   if (error) {
//     console.error("Error adding fixed deposit:", error);
//     throw new Error(error.message);
//   }
  
//   console.log("Fixed deposit added successfully:", result);
//   return { success: true, id: result };
// }

// // Function to get FD report
// async function getFDReport(supabase, data: ReportRequest) {
//   try {
//     console.log("Getting FD report for society:", data.societyId, "from", data.startDate, "to", data.endDate);
    
//     // Get current date to calculate days left until maturity
//     const currentDate = new Date();
    
//     // Query to get fixed deposits
//     const { data: fds, error } = await supabase
//       .from('transactions')
//       .select('*')
//       .eq('society_id', data.societyId)
//       .eq('category', 'fixed_deposit')
//       .gte('transaction_date', data.startDate)
//       .lte('transaction_date', data.endDate)
//       .order('transaction_date', { ascending: false });
      
//     if (error) {
//       console.error("Error querying transactions table:", error);
//       throw new Error(error.message);
//     }
    
//     console.log("Raw FD data retrieved:", fds.length, "records");
    
//     // Process and format the FD details
//     const formattedFDs = fds.map((fd, index) => {
//       const metadata = fd.metadata || {};
//       const maturityDate = new Date(metadata.maturity_date);
      
//       // Calculate days left until maturity
//       const diffTime = maturityDate.getTime() - currentDate.getTime();
//       const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
//       return {
//         id: fd.id,
//         serial: index + 1,
//         bank_name: metadata.bank_name || 'Unknown Bank',
//         receipt_number: fd.reference_number || '',
//         amount: fd.amount,
//         source_of_funds: metadata.source_of_funds || 'Society Funds',
//         fd_date: fd.transaction_date,
//         maturity_date: metadata.maturity_date,
//         interest_rate: metadata.interest_rate || 0,
//         days_left: daysLeft > 0 ? daysLeft : 0,
//         comment: metadata.comments
//       };
//     });
    
//     console.log("Formatted FD data:", formattedFDs.length, "records");
//     return { 
//       success: true, 
//       data: formattedFDs
//     };
//   } catch (error) {
//     console.error('Error getting FD report:', error);
//     throw error;
//   }
// }
