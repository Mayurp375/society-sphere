
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.12.0';

// Set up CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ExpenseRequest {
  societyId: string;
  amount: number;
  description: string;
  transactionDate: string;
  paymentMethod: string;
  referenceNumber?: string;
  category: string;
  metadata?: Record<string, unknown>;
}

interface CollectionRequest {
  societyId: string;
  amount: number;
  description: string;
  transactionDate: string;
  paymentMethod: string;
  referenceNumber?: string;
  flatNumber: string;
  memberName: string;
  category: string;
  metadata?: Record<string, unknown>;
}

interface FDRequest {
  societyId: string;
  amount: number;
  description: string;
  transactionDate: string;
  bankName: string;
  accountNumber: string;
  interestRate: number;
  maturityDate: string;
  referenceNumber?: string;
  metadata?: Record<string, unknown>;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }
  
  try {
    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header provided' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }
    
    // Create a Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabaseClient = createClient(supabaseUrl, supabaseKey);
    
    // Parse the URL path to determine which operation to perform
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/').filter(Boolean);
    const operation = pathParts[pathParts.length - 1];
    
    // Get the request body
    const body = await req.json();
    
    // Get the user ID from the JWT token
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authorization token' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }
    
    let result;
    
    // Perform the appropriate operation
    switch (operation) {
      case 'add-expense':
        const expenseData = body as ExpenseRequest;
        result = await addExpense(supabaseClient, expenseData, user.id);
        break;
      
      case 'add-collection':
        const collectionData = body as CollectionRequest;
        result = await addCollection(supabaseClient, collectionData, user.id);
        break;
      
      case 'add-fd':
        const fdData = body as FDRequest;
        result = await addFD(supabaseClient, fdData, user.id);
        break;
      
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid operation' }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
    }
    
    return new Response(
      JSON.stringify(result),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  } catch (error) {
    console.error('Error:', error.message);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
});

// Function to add an expense
async function addExpense(supabase, data: ExpenseRequest, userId: string) {
  const { data: result, error } = await supabase.rpc('add_society_expense', {
    p_society_id: data.societyId,
    p_amount: data.amount,
    p_description: data.description,
    p_transaction_date: data.transactionDate,
    p_payment_method: data.paymentMethod,
    p_reference_number: data.referenceNumber || null,
    p_created_by: userId,
    p_metadata: data.metadata ? JSON.stringify(data.metadata) : '{}'
  });
  
  if (error) throw new Error(error.message);
  
  return { success: true, id: result };
}

// Function to add a collection
async function addCollection(supabase, data: CollectionRequest, userId: string) {
  const { data: result, error } = await supabase.rpc('add_collection', {
    p_society_id: data.societyId,
    p_amount: data.amount,
    p_description: data.description,
    p_transaction_date: data.transactionDate,
    p_payment_method: data.paymentMethod,
    p_reference_number: data.referenceNumber || null,
    p_created_by: userId,
    p_flat_number: data.flatNumber,
    p_member_name: data.memberName,
    p_metadata: data.metadata ? JSON.stringify(data.metadata) : '{}'
  });
  
  if (error) throw new Error(error.message);
  
  return { success: true, id: result };
}

// Function to add a fixed deposit
async function addFD(supabase, data: FDRequest, userId: string) {
  // Prepare metadata for FD
  const metadata = {
    ...(data.metadata || {}),
    sourceOfFunds: data.metadata?.sourceOfFunds || 'society funds',
    comments: data.metadata?.comments || null
  };
  
  const { data: result, error } = await supabase.rpc('add_fixed_deposit', {
    p_society_id: data.societyId,
    p_amount: data.amount,
    p_description: data.description,
    p_transaction_date: data.transactionDate,
    p_created_by: userId,
    p_bank_name: data.bankName,
    p_account_number: data.accountNumber,
    p_interest_rate: data.interestRate,
    p_maturity_date: data.maturityDate,
    p_reference_number: data.referenceNumber || null,
    p_metadata: JSON.stringify(metadata)
  });
  
  if (error) throw new Error(error.message);
  
  return { success: true, id: result };
}
