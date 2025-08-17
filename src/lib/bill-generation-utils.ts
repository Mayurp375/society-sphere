// @ts-nocheck
// Utility to generate month_id from a date string (YYYY-MM-DD)
export const getMonthIdFromDate = (dateStr: string): string => {
  return dayjs(dateStr).format('YYYY-MM');
};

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
  charge_patterns?: Record<string, boolean>;
}

export interface BillLineItem {
  description: string;
  amount: number;
  calculation_method: 'fixed' | 'per_sqft';
  base_rate?: number;
  area?: number;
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

    return data as unknown as SocietyCharges;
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

    return (data || []) as unknown as SocietyMember[];
  } catch (error) {
    console.error('Error fetching society members:', error);
    return [];
  }
};

export const calculateCreditTermsDueDate = (billingDate: string, creditTerms: string, customDueDate?: string): string => {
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

export const calculateActualDueDate = (billingDate: string, creditTerms: string, customDueDate: string | undefined, gracePeriod: number): string => {
  // First calculate credit terms due date
  const creditTermsDueDate = calculateCreditTermsDueDate(billingDate, creditTerms, customDueDate);
  
  // Then add grace period for actual due date
  const actualDueDate = dayjs(creditTermsDueDate).add(gracePeriod, 'days').format('YYYY-MM-DD');
  
  return actualDueDate;
};

export const calculateBillAmount = (
  member: SocietyMember,
  societyCharges: SocietyCharges
): { totalAmount: number; lineItems: BillLineItem[] } => {
  const lineItems: BillLineItem[] = [];
  let totalAmount = 0;

  const flatArea = member.flat_area_sqft || 0;
  const chargePatterns = societyCharges.charge_patterns || {};

  // Maintenance Charge
  if (societyCharges.maintenance_charge > 0) {
    const isPerSqft = chargePatterns.maintenance_charge;
    const amount = isPerSqft ? societyCharges.maintenance_charge * flatArea : societyCharges.maintenance_charge;
    
    lineItems.push({
      description: `Maintenance Charge${isPerSqft ? ` (${flatArea} sq.ft @ ₹${societyCharges.maintenance_charge}/sq.ft)` : ''}`,
      amount,
      calculation_method: isPerSqft ? 'per_sqft' : 'fixed',
      base_rate: societyCharges.maintenance_charge,
      area: isPerSqft ? flatArea : undefined
    });
    totalAmount += amount;
  }


  // Parking Charge
  if (societyCharges.parking_charge > 0) {
    const isPerSqft = chargePatterns.parking_charge;
    const amount = isPerSqft ? societyCharges.parking_charge * flatArea : societyCharges.parking_charge;
    lineItems.push({
      description: `Parking Charge${isPerSqft ? ` (${flatArea} sq.ft @ ₹${societyCharges.parking_charge}/sq.ft)` : ''}`,
      amount,
      calculation_method: isPerSqft ? 'per_sqft' : 'fixed',
      base_rate: societyCharges.parking_charge,
      area: isPerSqft ? flatArea : undefined
    });
    totalAmount += amount;
  }

  // Stilt Charge
  if (societyCharges.stilt_charge > 0) {
    const isPerSqft = chargePatterns.stilt_charge;
    const amount = isPerSqft ? societyCharges.stilt_charge * flatArea : societyCharges.stilt_charge;
    lineItems.push({
      description: `Stilt Charge${isPerSqft ? ` (${flatArea} sq.ft @ ₹${societyCharges.stilt_charge}/sq.ft)` : ''}`,
      amount,
      calculation_method: isPerSqft ? 'per_sqft' : 'fixed',
      base_rate: societyCharges.stilt_charge,
      area: isPerSqft ? flatArea : undefined
    });
    totalAmount += amount;
  }

  // Sinking Fund
  if (societyCharges.sinking_charge > 0) {
    const isPerSqft = chargePatterns.sinking_charge;
    const amount = isPerSqft ? societyCharges.sinking_charge * flatArea : societyCharges.sinking_charge;
    
    lineItems.push({
      description: `Sinking Fund${isPerSqft ? ` (${flatArea} sq.ft @ ₹${societyCharges.sinking_charge}/sq.ft)` : ''}`,
      amount,
      calculation_method: isPerSqft ? 'per_sqft' : 'fixed',
      base_rate: societyCharges.sinking_charge,
      area: isPerSqft ? flatArea : undefined
    });
    totalAmount += amount;
  }

  // Repairing Charge
  if (societyCharges.repairing_charge > 0) {
    const isPerSqft = chargePatterns.repairing_charge;
    const amount = isPerSqft ? societyCharges.repairing_charge * flatArea : societyCharges.repairing_charge;
    
    lineItems.push({
      description: `Repair & Maintenance${isPerSqft ? ` (${flatArea} sq.ft @ ₹${societyCharges.repairing_charge}/sq.ft)` : ''}`,
      amount,
      calculation_method: isPerSqft ? 'per_sqft' : 'fixed',
      base_rate: societyCharges.repairing_charge,
      area: isPerSqft ? flatArea : undefined
    });
    totalAmount += amount;
  }

  // Fine Charge
  if (societyCharges.fine_charge > 0) {
    const isPerSqft = chargePatterns.fine_charge;
    const amount = isPerSqft ? societyCharges.fine_charge * flatArea : societyCharges.fine_charge;
    
    lineItems.push({
      description: `Fine/Penalty${isPerSqft ? ` (${flatArea} sq.ft @ ₹${societyCharges.fine_charge}/sq.ft)` : ''}`,
      amount,
      calculation_method: isPerSqft ? 'per_sqft' : 'fixed',
      base_rate: societyCharges.fine_charge,
      area: isPerSqft ? flatArea : undefined
    });
    totalAmount += amount;
  }

  // Custom Charges
  if (societyCharges.custom_charges) {
    Object.entries(societyCharges.custom_charges).forEach(([key, value]) => {
      if (typeof value === 'number' && value > 0) {
        const isPerSqft = chargePatterns[key];
        const amount = isPerSqft ? value * flatArea : value;
        const displayName = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        
        lineItems.push({
          description: `${displayName}${isPerSqft ? ` (${flatArea} sq.ft @ ₹${value}/sq.ft)` : ''}`,
          amount,
          calculation_method: isPerSqft ? 'per_sqft' : 'fixed',
          base_rate: value,
          area: isPerSqft ? flatArea : undefined
        });
        totalAmount += amount;
      }
    });
  }

  return { totalAmount, lineItems };
};

export const generateBillNumber = (settings: BillGenerationSettings, currentCounter: number): string => {
  return `${settings.prefix}${currentCounter.toString().padStart(4, '0')}${settings.suffix}`;
};

export const createBillDescription = (lineItems: BillLineItem[], period: string, year: string): string => {
  const descriptions = lineItems.map(item => `• ${item.description}: ₹${item.amount.toFixed(2)}`);
  return `Maintenance Bill for ${period} ${year}\n\nCharges Breakdown:\n${descriptions.join('\n')}`;
};

export const generateMaintenanceBills = async (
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

    // Calculate actual due date (billing date + credit terms + grace period)
    const actualDueDate = calculateActualDueDate(
      settings.billing_date, 
      settings.credit_terms, 
      settings.custom_due_date, 
      settings.grace_period
    );
    
    let currentCounter = settings.counter;
    let billsGenerated = 0;

    // Generate bills for each member
    for (let i = 0; i < members.length; i++) {
      const member = members[i];
      onProgress?.(i + 1, members.length);

      const { totalAmount, lineItems } = calculateBillAmount(member, societyCharges);
      
      if (totalAmount > 0) {
        const billNumber = generateBillNumber(settings, currentCounter);
        const description = createBillDescription(lineItems, settings.period, settings.year);
        
        const { error } = await supabase
          .from('maintenance_bills')
          .insert({
            society_id: societyId,
            flat_number: member.flat_number,
            bill_number: billNumber,
            bill_date: settings.billing_date,
            due_date: actualDueDate, // This is the actual due date with grace period
            amount: totalAmount,
            category: 'Maintenance',
            particulars: `Maintenance charges for ${settings.period} ${settings.year}`,
            description: description,
            status: 'unpaid',
            created_by: userId,
            month_id: getMonthIdFromDate(settings.billing_date)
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
      message: `Successfully generated ${billsGenerated} Maintenance bills for ${settings.period} ${settings.year}`, 
      billsGenerated 
    };

  } catch (error) {
    console.error('Error in Maintenance bill generation:', error);
    return { 
      success: false, 
      message: 'Failed to generate maintenance bills', 
      billsGenerated: 0 
    };
  }
};

// Schedule monthly auto-generation (this would typically be called by a cron job or scheduler)
export const scheduleMonthlyBillGeneration = async (societyId: string): Promise<void> => {
  const today = new Date();
  const isLastDayOfMonth = today.getDate() === new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  
  if (isLastDayOfMonth) {
    // Check if bills for this month have already been generated
    const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    
    const { data: existingBills } = await supabase
      .from('maintenance_bills')
      .select('id')
      .eq('society_id', societyId)
      .ilike('particulars', `%${monthKey}%`)
      .limit(1);
    
    if (!existingBills || existingBills.length === 0) {
      // Generate bills for this month
      await generateMaintenanceBills(societyId, 'system-auto');
    }
  }
};
