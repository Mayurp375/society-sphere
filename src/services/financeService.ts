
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
    metadata?: Record<string, unknown>;
  }) => {
    const { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData.session) {
      throw new Error('User is not authenticated');
    }

    const { data: result, error } = await supabase.functions.invoke('finance-operations/add-expense', {
      body: data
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
  }
};
