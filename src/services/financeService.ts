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
    const { data: sessionData, error: sessionError } = await supabase.from('collection_report').select('*');

    if (sessionError || !sessionData) {
      console.error("Authentication error:", sessionError);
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
    flatNumber: string;
    memberName: string;
    collectionType: string;
    description: string;
    amount: number;
    paymentMethod: string;
    reference: string;
    collectionDate: string;
  }) => {
    console.log('Attempting to add collection with data:', data);
    
    // Check for authenticated session
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !sessionData?.session) {
      console.error("Authentication error:", sessionError);
      throw new Error('User is not authenticated');
    }

    console.log('User is authenticated, proceeding with collection_report function call');

    const { data: result, error } = await supabase.functions.invoke('collection_report', {
      body: {
        ...data,
        operation: 'add'
      }
    });

    if (error) {
      console.error('Error adding collection:', error);
      throw error;
    }
    
    console.log('Collection added successfully:', result);
    return result;
  },

  /**
   * Delete a collection record
   */
  deleteCollection: async (record: { societyId: string; reference: string }) => {
    // Delete from collection_report table using society_id and reference
    const { error } = await supabase
      .from('collection_report')
      .delete()
      .eq('society_id', record.societyId)
      .eq('reference', record.reference);

    if (error) {
      console.error('Error deleting collection:', error);
      throw error;
    }
    return;
  },

  /**
   * Update a collection record
   */
  updateCollection: async (
    record: {
      society_id: string;
      reference: string;
      // You can add more identifying fields if needed
    },
    fields: {
      description: string;
      amount: number;
      payment_method: string;
      reference: string;
    }
  ) => {
    // Update the collection_report row using society_id and reference
    const { error } = await supabase
      .from('collection_report')
      .update({
        description: fields.description,
        amount: fields.amount,
        payment_method: fields.payment_method,
        reference: fields.reference,
      })
      .eq('society_id', record.society_id)
      .eq('reference', record.reference);

    if (error) {
      console.error('Error updating collection:', error);
      throw error;
    }
    return;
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
    // Direct insert into fd_details_report table
    const { error } = await supabase
      .from('fd_details_report')
      .insert([{
        society_id: data.societyId,
        amount: data.amount,
        description: data.description,
        fd_date: data.transactionDate,
        bank_name: data.bankName,
        account_number: data.accountNumber,
        interest_rate: data.interestRate,
        maturity_date: data.maturityDate,
        reference_number: data.referenceNumber || '',
        source_of_funds: data.sourceOfFunds || '',
        comments: data.comments || '',
      }]);

    if (error) {
      console.error('Error adding FD:', error);
      throw error;
    }
    // No need to return result, just indicate success
    return;
  },

  /**
   * Update a fixed deposit record
   */
  updateFD: async (
    fd: { id: string },
    fields: {
      bank_name: string;
      reference_number: string;
      amount: number;
      source_of_funds: string;
      fd_date: string;
      interest_rate: number;
      maturity_date: string;
      comments: string;
    }
  ) => {
    const { error } = await supabase
      .from('fd_details_report')
      .update({
        bank_name: fields.bank_name,
        reference_number: fields.reference_number,
        amount: fields.amount,
        source_of_funds: fields.source_of_funds,
        fd_date: fields.fd_date,
        interest_rate: fields.interest_rate,
        maturity_date: fields.maturity_date,
        comments: fields.comments,
      })
      .eq('id', Number(fd.id));

    if (error) {
      console.error('Error updating FD:', error);
      throw error;
    }
    return;
  },

  /**
   * Delete a fixed deposit record
   */
  deleteFD: async (fd: { id: string }) => {
    const { error } = await supabase
      .from('fd_details_report')
      .delete()
      .eq('id', Number(fd.id));

    if (error) {
      console.error('Error deleting FD:', error);
      throw error;
    }
    return;
  },

  /**
   * Get ledger data for a society
   */
  getSocietyLedger: async (societyId: string, startDate: string, endDate: string) => {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !sessionData?.session) {
      console.error("Authentication error:", sessionError);
      throw new Error('User is not authenticated');
    }

    const { data, error } = await supabase.functions.invoke('finance-operations/get-society-ledger', {
      body: {
        societyId,
        startDate,
        endDate
      }
    });

    if (error) {
      console.error('Error fetching society ledger:', error);
      throw error;
    }

    return data?.data || [];
  },

  /**
   * Get ledger data for a flat owner
   */
  getFlatOwnerLedger: async (societyId: string, flatNumber: string, startDate: string, endDate: string) => {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !sessionData?.session) {
      console.error("Authentication error:", sessionError);
      throw new Error('User is not authenticated');
    }

    const { data, error } = await supabase.functions.invoke('finance-operations/get-flatowner-ledger', {
      body: {
        societyId,
        flatNumber,
        startDate,
        endDate
      }
    });
    
    if (error) {
      console.error('Error fetching flat owner ledger:', error);
      throw error;
    }
    
    return data?.data || [];
  },

  /**
   * Get ledger data for a vendor
   */
  getVendorLedger: async (societyId: string, vendorName: string, startDate: string, endDate: string) => {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !sessionData?.session) {
      console.error("Authentication error:", sessionError);
      throw new Error('User is not authenticated');
    }

    const { data, error } = await supabase.functions.invoke('finance-operations/get-vendor-ledger', {
      body: {
        societyId,
        vendorName,
        startDate,
        endDate
      }
    });
      
    if (error) {
      console.error('Error fetching vendor ledger:', error);
      throw error;
    }
    
    return data?.data || [];
  },

  /**
   * Get FD details for a society
   */
  getFDDetails: async (societyId: string, startDate: string, endDate: string) => {
    console.log('Getting FD details for society:', societyId, 'from', startDate, 'to', endDate);

    const { data, error } = await supabase
      .from('fd_details_report')
      .select('*')
      .eq('society_id', societyId)
      .gte('fd_date', startDate)
      .lte('fd_date', endDate)
      .order('fd_date', { ascending: true });

    if (error) {
      console.error('Error fetching FD details:', error);
      throw error;
    }

    console.log('FD data received:', data);
    return data || [];
  },

  /**
   * Get collection details for a society
   */
  getCollectionDetails: async (
    societyId: string,
    startDate: string,
    endDate: string,
    flatNumber?: string
  ) => {
    console.log('Getting collection details for society:', societyId, 'from', startDate, 'to', endDate);

    let query = supabase
      .from('collection_report')
      .select('*')
      .eq('society_id', societyId)
      .gte('collection_date', startDate)
      .lte('collection_date', endDate)
      .order('collection_date', { ascending: true });

    if (flatNumber) {
      query = query.eq('flat_number', flatNumber);
    }

    const { data, error } = await query as unknown as { data: any[]; error: any };

    if (error) {
      console.error('Error fetching collection details:', error);
      throw error;
    }

    const totalAmount = data?.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;
    const count = data?.length || 0;

    return {
      data: data || [],
      totalAmount,
      count,
    };
  }
};
