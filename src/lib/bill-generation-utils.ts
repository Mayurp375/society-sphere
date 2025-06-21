
import { supabase } from '@/integrations/supabase/client';
import dayjs from 'dayjs';

export interface BillGenerationSettings {
  id: string;
  society_id: string;
  billing_head: string;
  category: string;
  period: string;
  year: string;
  billing_date: string;
  credit_terms: string;
  custom_due_date?: string;
  grace_period: number;
  start_date: string;
  end_date: string;
  prefix: string;
  suffix: string;
  counter: number;
  treatment_of_interest: string;
  created_by: string;
  is_active: boolean;
}

export interface SocietyMember {
  id: string;
  flat_number: string;
  wing_building_no?: string;
  flat_owner_name?: string;
  tenant_name?: string;
  member_type: string;
  maintenance_charge?: number;
  parking_charges?: number;
  outstanding?: number;
  flat_area_sqft?: number;
}

export interface SocietyCharges {
  maintenance_charge: number;
  parking_charge: number;
  sinking_charge: number;
  repairing_charge: number;
  fine_charge: number;
  interest_rate: number;
  sqft_rate: number;
  stilt_charge: number;
  custom_charges?: Record<string, number>;
}

export const getBillGenerationSettings = async (societyId: string): Promise<BillGenerationSettings | null> => {
  try {
    const { data, error } = await supabase
      .from('bill_generation_settings')
      .select('*')
      .eq('society_id', societyId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching bill settings:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error fetching bill settings:', error);
    return null;
  }
};

export const getSocietyCharges = async (societyId: string): Promise<SocietyCharges | null> => {
  try {
    const { data, error } = await supabase
      .from('society_charges')
      .select('*')
      .eq('society_id', societyId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching society charges:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error fetching society charges:', error);
    return null;
  }
};

export const getSocietyMembers = async (societyId: string): Promise<SocietyMember[]> => {
  try {
    const { data, error } = await supabase
      .from('society_members')
      .select('*')
      .eq('society_id', societyId)
      .eq('status', 'active')
      .order('flat_number');

    if (error) {
      console.error('Error fetching society members:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error fetching society members:', error);
    return [];
  }
};

export const calculateDueDate = (billingDate: string, creditTerms: string, customDueDate?: string): string => {
  if (creditTerms === 'custom' && customDueDate) {
    return customDueDate;
  }

  const billing = dayjs(billingDate);
  
  switch (creditTerms) {
    case '1 week':
      return billing.add(1, 'week').format('YYYY-MM-DD');
    case '2 weeks':
      return billing.add(2, 'weeks').format('YYYY-MM-DD');
    case '1 month':
      return billing.add(1, 'month').format('YYYY-MM-DD');
    default:
      return billing.add(1, 'week').format('YYYY-MM-DD');
  }
};

export const calculateBillAmount = (
  member: SocietyMember,
  societyCharges: SocietyCharges,
  billingHead: string
): number => {
  let amount = 0;

  switch (billingHead) {
    case 'maintenance':
      // Use member-specific maintenance charge if available, otherwise use society default
      amount = member.maintenance_charge || societyCharges.maintenance_charge || 0;
      
      // Add area-based calculation if sqft rate is set
      if (societyCharges.sqft_rate && member.flat_area_sqft) {
        amount += societyCharges.sqft_rate * member.flat_area_sqft;
      }
      break;
      
    case 'parking':
      amount = member.parking_charges || societyCharges.parking_charge || 0;
      break;
      
    case 'utilities':
      // Add utility charges from custom charges
      if (societyCharges.custom_charges) {
        Object.entries(societyCharges.custom_charges).forEach(([key, value]) => {
          if (key.toLowerCase().includes('utility') || key.toLowerCase().includes('electricity')) {
            amount += value;
          }
        });
      }
      break;
      
    case 'repair':
      amount = societyCharges.repairing_charge || 0;
      break;
      
    case 'sinking':
      amount = societyCharges.sinking_charge || 0;
      break;
      
    default:
      amount = societyCharges.maintenance_charge || 0;
  }

  return amount;
};

export const generateBillNumber = (settings: BillGenerationSettings, currentCounter: number): string => {
  return `${settings.prefix}${currentCounter}${settings.suffix}`;
};

export const generateAutomaticBills = async (
  societyId: string,
  userId: string,
  onProgress?: (current: number, total: number) => void
): Promise<{ success: boolean; message: string; billsGenerated: number }> => {
  try {
    // Get bill generation settings
    const settings = await getBillGenerationSettings(societyId);
    if (!settings) {
      return { success: false, message: 'No bill generation settings found for this society', billsGenerated: 0 };
    }

    // Get society charges
    const societyCharges = await getSocietyCharges(societyId);
    if (!societyCharges) {
      return { success: false, message: 'No society charges configured', billsGenerated: 0 };
    }

    // Get society members
    const members = await getSocietyMembers(societyId);
    if (members.length === 0) {
      return { success: false, message: 'No active members found in this society', billsGenerated: 0 };
    }

    const dueDate = calculateDueDate(settings.billing_date, settings.credit_terms, settings.custom_due_date);
    let currentCounter = settings.counter;
    let billsGenerated = 0;

    // Generate bills for each member
    for (let i = 0; i < members.length; i++) {
      const member = members[i];
      onProgress?.(i + 1, members.length);

      const amount = calculateBillAmount(member, societyCharges, settings.billing_head);
      
      if (amount > 0) {
        const billNumber = generateBillNumber(settings, currentCounter);
        
        const { error } = await supabase
          .from('maintenance_bills')
          .insert({
            society_id: societyId,
            flat_number: member.flat_number,
            bill_number: billNumber,
            bill_date: settings.billing_date,
            due_date: dueDate,
            amount: amount,
            category: settings.category,
            particulars: `${settings.billing_head.charAt(0).toUpperCase() + settings.billing_head.slice(1)} charges for ${settings.period} ${settings.year}`,
            description: `Auto-generated ${settings.billing_head} bill for Flat ${member.wing_building_no ? member.wing_building_no + '-' : ''}${member.flat_number}`,
            created_by: userId
          });

        if (!error) {
          billsGenerated++;
          currentCounter++;
        } else {
          console.error('Error generating bill for member:', member.id, error);
        }
      }
    }

    // Update the counter in settings
    await supabase
      .from('bill_generation_settings')
      .update({ counter: currentCounter })
      .eq('id', settings.id);

    return { 
      success: true, 
      message: `Successfully generated ${billsGenerated} bills for ${settings.period} ${settings.year}`, 
      billsGenerated 
    };

  } catch (error) {
    console.error('Error in automatic bill generation:', error);
    return { 
      success: false, 
      message: 'Failed to generate bills automatically', 
      billsGenerated: 0 
    };
  }
};
