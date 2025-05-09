
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.12.0';

// Set up CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
  sourceOfFunds?: string;
  comments?: string;
  metadata?: Record<string, unknown>;
}

interface ReportRequest {
  societyId: string;
  startDate: string;
  endDate: string;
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
    
    // Get the operation type from the request path
    const url = new URL(req.url);
    // Parse the search parameters
    const operation = url.searchParams.get('operation');
    
    if (!operation) {
      return new Response(
        JSON.stringify({ error: 'Operation parameter is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    // Get request body
    const body = await req.json();
    console.log(`Processing ${operation} operation with data:`, body);

    let result;
    
    switch (operation) {
      case 'add':
        const fdData = body as FDRequest;
        result = await addFD(supabaseClient, fdData, user.id);
        break;
        
      case 'report':
        const reportData = body as ReportRequest;
        result = await getFDReport(supabaseClient, reportData);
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

// Function to add a fixed deposit
async function addFD(supabase, data: FDRequest, userId: string) {
  // Prepare metadata for FD
  const metadata = {
    sourceOfFunds: data.sourceOfFunds || 'society funds',
    comments: data.comments || null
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

// Function to get FD details report
async function getFDReport(supabase, data: ReportRequest) {
  try {
    // Get fixed deposit transactions
    const { data: fdTransactions, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('society_id', data.societyId)
      .eq('category', 'fixed_deposit')
      .gte('transaction_date', data.startDate)
      .lte('transaction_date', data.endDate)
      .order('transaction_date', { ascending: false });
      
    if (error) throw new Error(error.message);
    
    // Format FD details with additional information
    const today = new Date();
    const formattedFDs = fdTransactions.map((fd, index) => {
      const metadata = fd.metadata || {};
      const maturityDate = new Date(metadata.maturity_date);
      const daysLeft = Math.max(0, Math.floor((maturityDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
      
      return {
        id: fd.id,
        serial: index + 1,
        bank_name: metadata.bank_name,
        receipt_number: metadata.account_number || fd.reference_number || `FD-${index + 1}`,
        amount: fd.amount,
        source_of_funds: metadata.sourceOfFunds || 'Society funds',
        fd_date: fd.transaction_date,
        maturity_date: metadata.maturity_date,
        interest_rate: metadata.interest_rate || 0,
        days_left: daysLeft,
        comment: metadata.comments
      };
    });
    
    // Calculate total FD amount
    const totalAmount = fdTransactions.reduce((sum, fd) => sum + fd.amount, 0);
    
    return { 
      success: true, 
      data: formattedFDs, 
      totalAmount,
      count: fdTransactions.length
    };
  } catch (error) {
    console.error('Error getting FD details:', error);
    throw error;
  }
}
