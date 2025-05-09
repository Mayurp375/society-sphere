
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
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !sessionData?.session) {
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
    console.log('Attempting to add FD with data:', data);
    
    // Check for authenticated session
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !sessionData?.session) {
      console.error("Authentication error:", sessionError);
      throw new Error('User is not authenticated');
    }

    console.log('User is authenticated, proceeding with fd_details_report function call');

    const { data: result, error } = await supabase.functions.invoke('fd_details_report', {
      body: {
        ...data,
        operation: 'add'
      }
    });

    if (error) {
      console.error('Error adding FD:', error);
      throw error;
    }

    console.log('FD added successfully:', result);
    return result;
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
    
    // Check for authenticated session
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !sessionData?.session) {
      console.error("Authentication error:", sessionError);
      throw new Error('User is not authenticated');
    }

    console.log('User is authenticated, proceeding with fd_details_report function call');

    const { data: result, error } = await supabase.functions.invoke('fd_details_report', {
      body: {
        societyId,
        startDate,
        endDate,
        operation: 'report'
      }
    });
      
    if (error) {
      console.error('Error fetching FD details:', error);
      throw error;
    }
    
    console.log('FD data received:', result);
    return result?.data || [];
  },

  /**
   * Get collection details for a society
   */
  getCollectionDetails: async (societyId: string, startDate: string, endDate: string, flatNumber?: string) => {
    console.log('Getting collection details for society:', societyId, 'from', startDate, 'to', endDate);
    
    // Check for authenticated session
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !sessionData?.session) {
      console.error("Authentication error:", sessionError);
      throw new Error('User is not authenticated');
    }

    console.log('User is authenticated, proceeding with collection_report function call');
    
    const { data: result, error } = await supabase.functions.invoke('collection_report', {
      body: {
        societyId,
        startDate,
        endDate,
        flatNumber,
        operation: 'report'
      }
    });
      
    if (error) {
      console.error('Error fetching collection details:', error);
      throw error;
    }
    
    console.log('Collection data received:', result);
    return result || { data: [], totalAmount: 0, count: 0 };
  }
};
