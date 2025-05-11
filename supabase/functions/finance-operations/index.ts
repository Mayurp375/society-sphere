
// import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
// import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.12.0';

// // Set up CORS headers
// const corsHeaders = {
//   'Access-Control-Allow-Origin': '*',
//   'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
// };

// interface ExpenseRequest {
//   societyId: string;
//   amount: number;
//   description: string;
//   transactionDate: string;
//   paymentMethod: string;
//   referenceNumber?: string;
//   category: string;
//   metadata?: Record<string, unknown>;
// }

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
// }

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
//   metadata?: Record<string, unknown>;
// }

// interface LedgerRequest {
//   societyId: string;
//   startDate: string;
//   endDate: string;
//   flatNumber?: string;
//   vendorName?: string;
// }

// serve(async (req) => {
//   // Handle CORS preflight requests
//   if (req.method === 'OPTIONS') {
//     return new Response(null, { headers: corsHeaders });
//   }
  
//   try {
//     // Get the authorization header
//     const authHeader = req.headers.get('Authorization');
//     if (!authHeader) {
//       return new Response(
//         JSON.stringify({ error: 'No authorization header provided' }),
//         { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//       );
//     }
    
//     // Create a Supabase client
//     const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
//     const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
//     const supabaseClient = createClient(supabaseUrl, supabaseKey);
    
//     // Parse the URL path to determine which operation to perform
//     const url = new URL(req.url);
//     const pathParts = url.pathname.split('/').filter(Boolean);
//     const operation = pathParts[pathParts.length - 1];
    
//     // Get the request body
//     const body = await req.json();
    
//     // Get the user ID from the JWT token
//     const { data: { user }, error: userError } = await supabaseClient.auth.getUser(
//       authHeader.replace('Bearer ', '')
//     );

//     if (userError || !user) {
//       return new Response(
//         JSON.stringify({ error: 'Invalid authorization token' }),
//         { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//       );
//     }
    
//     let result;
    
//     // Perform the appropriate operation
//     switch (operation) {
//       case 'add-expense':
//         const expenseData = body as ExpenseRequest;
//         result = await addExpense(supabaseClient, expenseData, user.id);
//         break;
      
//       case 'add-collection':
//         const collectionData = body as CollectionRequest;
//         result = await addCollection(supabaseClient, collectionData, user.id);
//         break;
      
//       case 'add-fd':
//         const fdData = body as FDRequest;
//         result = await addFD(supabaseClient, fdData, user.id);
//         break;
      
//       case 'get-society-ledger':
//         const societyLedgerData = body as LedgerRequest;
//         result = await getSocietyLedger(supabaseClient, societyLedgerData);
//         break;

//       case 'get-flatowner-ledger':
//         const flatOwnerLedgerData = body as LedgerRequest;
//         result = await getFlatOwnerLedger(supabaseClient, flatOwnerLedgerData);
//         break;

//       case 'get-vendor-ledger':
//         const vendorLedgerData = body as LedgerRequest;
//         result = await getVendorLedger(supabaseClient, vendorLedgerData);
//         break;

//       case 'get-fd-details':
//         const fdDetailsData = body as LedgerRequest;
//         result = await getFDDetails(supabaseClient, fdDetailsData);
//         break;
      
//       default:
//         return new Response(
//           JSON.stringify({ error: 'Invalid operation' }),
//           { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
//         );
//     }
    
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

// // Function to add an expense
// async function addExpense(supabase, data: ExpenseRequest, userId: string) {
//   const { data: result, error } = await supabase.rpc('add_society_expense', {
//     p_society_id: data.societyId,
//     p_amount: data.amount,
//     p_description: data.description,
//     p_transaction_date: data.transactionDate,
//     p_payment_method: data.paymentMethod,
//     p_reference_number: data.referenceNumber || null,
//     p_created_by: userId,
//     p_metadata: data.metadata ? JSON.stringify(data.metadata) : '{}'
//   });
  
//   if (error) throw new Error(error.message);
  
//   return { success: true, id: result };
// }

// // Function to add a collection
// async function addCollection(supabase, data: CollectionRequest, userId: string) {
//   const { data: result, error } = await supabase.rpc('add_collection', {
//     p_society_id: data.societyId,
//     p_amount: data.amount,
//     p_description: data.description,
//     p_transaction_date: data.transactionDate,
//     p_payment_method: data.paymentMethod,
//     p_reference_number: data.referenceNumber || null,
//     p_created_by: userId,
//     p_flat_number: data.flatNumber,
//     p_member_name: data.memberName,
//     p_metadata: data.metadata ? JSON.stringify(data.metadata) : '{}'
//   });
  
//   if (error) throw new Error(error.message);
  
//   return { success: true, id: result };
// }

// // Function to add a fixed deposit
// async function addFD(supabase, data: FDRequest, userId: string) {
//   // Prepare metadata for FD
//   const metadata = {
//     ...(data.metadata || {}),
//     sourceOfFunds: data.metadata?.sourceOfFunds || 'society funds',
//     comments: data.metadata?.comments || null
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
//     p_metadata: JSON.stringify(metadata)
//   });
  
//   if (error) throw new Error(error.message);
  
//   return { success: true, id: result };
// }

// // Function to get society ledger
// async function getSocietyLedger(supabase, data: LedgerRequest) {
//   try {
//     const { data: transactions, error } = await supabase
//       .from('transactions')
//       .select('*')
//       .eq('society_id', data.societyId)
//       .gte('transaction_date', data.startDate)
//       .lte('transaction_date', data.endDate)
//       .order('transaction_date', { ascending: true });
      
//     if (error) throw new Error(error.message);
    
//     // Calculate running balance
//     let balance = 0;
//     const transactionsWithBalance = transactions.map((transaction) => {
//       if (transaction.type === 'income') {
//         balance += transaction.amount;
//       } else {
//         balance -= transaction.amount;
//       }
      
//       return {
//         ...transaction,
//         balance
//       };
//     });
    
//     return { success: true, data: transactionsWithBalance };
//   } catch (error) {
//     console.error('Error getting society ledger:', error);
//     throw error;
//   }
// }

// // Function to get flat owner ledger
// async function getFlatOwnerLedger(supabase, data: LedgerRequest) {
//   try {
//     if (!data.flatNumber) {
//       throw new Error('Flat number is required');
//     }
    
//     // Get collections (income transactions with metadata.flat_number = flatNumber)
//     const { data: collectionsData, error: collectionsError } = await supabase
//       .from('transactions')
//       .select('*')
//       .eq('society_id', data.societyId)
//       .eq('type', 'income')
//       .eq('category', 'collection')
//       .gte('transaction_date', data.startDate)
//       .lte('transaction_date', data.endDate)
//       .filter('metadata->flat_number', 'eq', data.flatNumber);
      
//     if (collectionsError) throw new Error(collectionsError.message);
    
//     // Get other transactions related to this flat (could be maintenance charges, etc.)
//     const { data: otherTransactionsData, error: otherTransactionsError } = await supabase
//       .from('transactions')
//       .select('*')
//       .eq('society_id', data.societyId)
//       .gte('transaction_date', data.startDate)
//       .lte('transaction_date', data.endDate)
//       .filter('metadata->related_flat', 'eq', data.flatNumber);
      
//     if (otherTransactionsError) throw new Error(otherTransactionsError.message);
    
//     // Combine all transactions
//     const allTransactions = [
//       ...(collectionsData || []),
//       ...(otherTransactionsData || [])
//     ];
    
//     // Sort by date
//     allTransactions.sort((a, b) => 
//       new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime()
//     );
    
//     // Calculate running balance
//     let balance = 0;
//     const transactionsWithBalance = allTransactions.map((transaction) => {
//       if (transaction.type === 'income') {
//         balance += transaction.amount;
//       } else {
//         balance -= transaction.amount;
//       }
      
//       return {
//         ...transaction,
//         balance
//       };
//     });
    
//     return { success: true, data: transactionsWithBalance };
//   } catch (error) {
//     console.error('Error getting flat owner ledger:', error);
//     throw error;
//   }
// }

// // Function to get vendor ledger
// async function getVendorLedger(supabase, data: LedgerRequest) {
//   try {
//     if (!data.vendorName) {
//       throw new Error('Vendor name is required');
//     }
    
//     // Get expense transactions where metadata.vendor_name = vendorName
//     const { data: transactions, error } = await supabase
//       .from('transactions')
//       .select('*')
//       .eq('society_id', data.societyId)
//       .eq('type', 'expense') 
//       .gte('transaction_date', data.startDate)
//       .lte('transaction_date', data.endDate)
//       .filter('metadata->vendor_name', 'eq', data.vendorName);
      
//     if (error) throw new Error(error.message);
    
//     // Sort by date
//     transactions.sort((a, b) => 
//       new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime()
//     );
    
//     // Calculate running balance (all expenses are negative)
//     let balance = 0;
//     const transactionsWithBalance = transactions.map((transaction) => {
//       balance -= transaction.amount;
      
//       return {
//         ...transaction,
//         balance
//       };
//     });
    
//     return { success: true, data: transactionsWithBalance };
//   } catch (error) {
//     console.error('Error getting vendor ledger:', error);
//     throw error;
//   }
// }

// // Function to get FD details
// async function getFDDetails(supabase, data: LedgerRequest) {
//   try {
//     // Get fixed deposit transactions
//     const { data: fdTransactions, error } = await supabase
//       .from('transactions')
//       .select('*')
//       .eq('society_id', data.societyId)
//       .eq('category', 'fixed_deposit')
//       .gte('transaction_date', data.startDate)
//       .lte('transaction_date', data.endDate)
//       .order('transaction_date', { ascending: false });
      
//     if (error) throw new Error(error.message);
    
//     // Format FD details with additional information
//     const today = new Date();
//     const formattedFDs = fdTransactions.map((fd, index) => {
//       const metadata = fd.metadata || {};
//       const maturityDate = new Date(metadata.maturity_date);
//       const daysLeft = Math.max(0, Math.floor((maturityDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
      
//       return {
//         id: fd.id,
//         serial: index + 1,
//         bank_name: metadata.bank_name,
//         receipt_number: metadata.account_number || fd.reference_number || `FD-${index + 1}`,
//         amount: fd.amount,
//         source_of_funds: metadata.sourceOfFunds || 'Society funds',
//         fd_date: fd.transaction_date,
//         maturity_date: metadata.maturity_date,
//         interest_rate: metadata.interest_rate || 0,
//         days_left: daysLeft,
//         comment: metadata.comments
//       };
//     });
    
//     return { success: true, data: formattedFDs };
//   } catch (error) {
//     console.error('Error getting FD details:', error);
//     throw error;
//   }
// }
