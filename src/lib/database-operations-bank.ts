
import { supabase } from '@/integrations/supabase/client';

export interface SocietyBankAccount {
  id: string;
  society_id: string;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  ifsc_code: string;
  account_type: 'savings' | 'current' | 'fd';
  branch_name: string;
  barcode_image?: string;
  upi_id?: string;
  is_primary?: boolean;
  created_at?: string;
  updated_at?: string;
}

export async function getSocietyBankAccounts(societyId: string): Promise<SocietyBankAccount[]> {
  try {
    const { data, error } = await supabase
      .from('society_bank_accounts')
      .select('*')
      .eq('society_id', societyId)
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error('Error fetching society bank accounts:', error);
      throw error;
    }
    
    return data as SocietyBankAccount[];
  } catch (error) {
    console.error('Error in getSocietyBankAccounts:', error);
    throw error;
  }
}

export async function addSocietyBankAccount(bankAccount: Omit<SocietyBankAccount, 'id' | 'created_at' | 'updated_at'>): Promise<SocietyBankAccount> {
  try {
    // Check if society already has 4 accounts
    const existingAccounts = await getSocietyBankAccounts(bankAccount.society_id);
    if (existingAccounts.length >= 4) {
      throw new Error('Cannot add more than 4 bank accounts per society');
    }

    const { data, error } = await supabase
      .from('society_bank_accounts')
      .insert({
        society_id: bankAccount.society_id,
        bank_name: bankAccount.bank_name,
        account_number: bankAccount.account_number,
        account_holder_name: bankAccount.account_holder_name,
        ifsc_code: bankAccount.ifsc_code,
        account_type: bankAccount.account_type,
        branch_name: bankAccount.branch_name,
        barcode_image: bankAccount.barcode_image,
        upi_id: bankAccount.upi_id,
        is_primary: bankAccount.is_primary || false,
      })
      .select()
      .single();
      
    if (error) {
      console.error('Error adding bank account:', error);
      throw error;
    }
    
    return data as SocietyBankAccount;
  } catch (error) {
    console.error('Error in addSocietyBankAccount:', error);
    throw error;
  }
}

export async function updateSocietyBankAccount(id: string, updateData: Partial<SocietyBankAccount>): Promise<SocietyBankAccount> {
  try {
    const { data, error } = await supabase
      .from('society_bank_accounts')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
      
    if (error) {
      console.error('Error updating bank account:', error);
      throw error;
    }
    
    return data as SocietyBankAccount;
  } catch (error) {
    console.error('Error in updateSocietyBankAccount:', error);
    throw error;
  }
}

export async function deleteSocietyBankAccount(id: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('society_bank_accounts')
      .delete()
      .eq('id', id);
      
    if (error) {
      console.error('Error deleting bank account:', error);
      throw error;
    }
    
    return true;
  } catch (error) {
    console.error('Error in deleteSocietyBankAccount:', error);
    throw error;
  }
}
