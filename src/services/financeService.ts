
import { supabase } from '@/integrations/supabase/client';

/**
 * Service for handling finance-related operations
 */
export const financeService = {
  /**
   * Add a society expense record
   */
  addExpense: async (data: {
    societyId: string;
    amount: number;
    description: string;
    category: string;
    transactionDate: string;
    paymentMethod?: string;
    referenceNumber?: string;
    vendorName?: string;
    metadata?: Record<string, unknown>;
  }) => {
    const { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData.session) {
      throw new Error('User is not authenticated');
    }

    // Prepare metadata with vendor name if provided
    const enhancedMetadata = {
      ...(data.metadata || {}),
      vendor_name: data.vendorName
    };

    const { data: result, error } = await supabase.functions.invoke('finance-operations/add-expense', {
      body: {
        ...data,
        metadata: enhancedMetadata
      }
    });

    if (error) {
      console.error('Error adding expense:', error);
      throw error;
    }

    return result;
  },

  /**
   * Add a collection record
   */
  addCollection: async (data: {
    societyId: string;
    amount: number;
    description: string;
    category: string;
    transactionDate: string;
    paymentMethod: string;
    referenceNumber?: string;
    flatNumber: string;
    memberName: string;
    metadata?: Record<string, unknown>;
  }) => {
    const { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData.session) {
      throw new Error('User is not authenticated');
    }

    const { data: result, error } = await supabase.functions.invoke('finance-operations/add-collection', {
      body: data
    });

    if (error) {
      console.error('Error adding collection:', error);
      throw error;
    }

    return result;
  },

  /**
   * Add a fixed deposit record
   */
  addFD: async (data: {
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
  }) => {
    const { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData.session) {
      throw new Error('User is not authenticated');
    }

    // Prepare metadata
    const metadata = {
      sourceOfFunds: data.sourceOfFunds,
      comments: data.comments
    };

    const { data: result, error } = await supabase.functions.invoke('finance-operations/add-fd', {
      body: {
        ...data,
        metadata
      }
    });

    if (error) {
      console.error('Error adding FD:', error);
      throw error;
    }

    return result;
  },

  /**
   * Get ledger data for a society
   */
  getSocietyLedger: async (societyId: string, startDate: string, endDate: string) => {
    const { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData.session) {
      throw new Error('User is not authenticated');
    }

    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('society_id', societyId)
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate)
      .order('transaction_date', { ascending: true });

    if (error) {
      console.error('Error fetching society ledger:', error);
      throw error;
    }

    return data;
  },

  /**
   * Get ledger data for a flat owner
   */
  getFlatOwnerLedger: async (societyId: string, flatNumber: string, startDate: string, endDate: string) => {
    const { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData.session) {
      throw new Error('User is not authenticated');
    }

    // Get collections (income transactions with metadata.flat_number = flatNumber)
    const { data: collectionsData, error: collectionsError } = await supabase
      .from('transactions')
      .select('*')
      .eq('society_id', societyId)
      .eq('type', 'income')
      .eq('category', 'collection')
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate)
      .filter('metadata->flat_number', 'eq', flatNumber);
      
    if (collectionsError) {
      console.error('Error fetching flat owner collections:', collectionsError);
      throw collectionsError;
    }

    // Get other transactions related to this flat (could be maintenance charges, etc.)
    const { data: otherTransactionsData, error: otherTransactionsError } = await supabase
      .from('transactions')
      .select('*')
      .eq('society_id', societyId)
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate)
      .filter('metadata->related_flat', 'eq', flatNumber);
      
    if (otherTransactionsError) {
      console.error('Error fetching flat owner other transactions:', otherTransactionsError);
      throw otherTransactionsError;
    }
    
    // Combine all transactions
    const allTransactions = [
      ...(collectionsData || []),
      ...(otherTransactionsData || [])
    ];
    
    // Sort by date
    allTransactions.sort((a, b) => 
      new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime()
    );
    
    return allTransactions;
  },

  /**
   * Get ledger data for a vendor
   */
  getVendorLedger: async (societyId: string, vendorName: string, startDate: string, endDate: string) => {
    const { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData.session) {
      throw new Error('User is not authenticated');
    }

    // Get expense transactions where metadata.vendor_name = vendorName
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('society_id', societyId)
      .eq('type', 'expense') // Typically vendors are associated with expenses
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate)
      .filter('metadata->vendor_name', 'eq', vendorName);
      
    if (error) {
      console.error('Error fetching vendor ledger:', error);
      throw error;
    }
    
    // Sort by date
    const sortedTransactions = (data || []).sort((a, b) => 
      new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime()
    );
    
    return sortedTransactions;
  }
};
