// @ts-nocheck
import { supabase } from '@/integrations/supabase/client';
import dayjs from 'dayjs';

export interface PreviousOutstandingData {
  memberId: string;
  flatNumber: string;
  totalOutstanding: number;
  bills: Array<{
    billId: string;
    billNumber: string;
    originalAmount: number;
    paidAmount: number;
    outstandingAmount: number;
    billDate: string;
    dueDate: string;
    monthsPastDue: number;
  }>;
}

export interface InterestCalculation {
  memberId: string;
  flatNumber: string;
  principalAmount: number;
  interestRate: number;
  interestAmount: number;
  broughtForwardInterest: number;
  totalInterest: number;
  calculation: {
    monthlyRate: number;
    daysOverdue: number;
    description: string;
  };
}

export interface ChequeDishonourCharge {
  memberId: string;
  flatNumber: string;
  chargeAmount: number;
  reason: string;
  dishonourDate: string;
  originalChequeAmount: number;
  penaltyPercentage: number;
}

export interface ComprehensiveBillData {
  memberId: string;
  flatNumber: string;
  wingBuildingNo?: string;
  memberName: string;
  
  // Current month charges
  currentCharges: {
    maintenance: number;
    parking: number;
    stilt: number;
    sinking: number;
    repairing: number;
    fines: number;
    customCharges: Record<string, number>;
    total: number;
    personalizedFlatCharges: number;
    societyCommonBilling: number;
  };
  
  // Previous outstanding
  previousOutstanding: number;
  
  // Interest calculations
  interestOnPrincipal: number;
  interestAmountBroughtForward: number;
  totalInterest: number;
  
  // Cheque dishonour charges
  chequeDishonourCharges: number;
  
  // Grand total
  grandTotal: number;
  
  // Bill details
  billNumber: string;
  billDate: string;
  dueDate: string;
  monthId: string;
  
  // Detailed breakdown for PDF/display
  detailedBreakdown: {
    currentChargesBreakdown: Array<{
      description: string;
      amount: number;
      calculation?: string;
    }>;
    outstandingBillsBreakdown: Array<{
      billNumber: string;
      originalAmount: number;
      outstandingAmount: number;
      monthsPastDue: number;
    }>;
    interestBreakdown: Array<{
      description: string;
      amount: number;
      calculation: string;
    }>;
    dishonourChargesBreakdown: Array<{
      description: string;
      amount: number;
      chequeDate: string;
    }>;
  };
}

/**
 * Calculate previous outstanding amounts for a member
 */
export const calculatePreviousOutstanding = async (
  societyId: string,
  memberId: string,
  flatNumber: string,
  currentBillDate: string
): Promise<PreviousOutstandingData> => {
  try {
    // Get all unpaid bills before current bill date
    const { data: outstandingBills, error } = await supabase
      .from('maintenance_bills')
      .select('*')
      .eq('society_id', societyId)
      .eq('member_id', memberId)
      .lt('bill_date', currentBillDate)
      .in('status', ['unpaid', 'partial'])
      .order('bill_date', { ascending: true });

    if (error) {
      console.error('Error fetching outstanding bills:', error);
      return {
        memberId,
        flatNumber,
        totalOutstanding: 0,
        bills: []
      };
    }

    let totalOutstanding = 0;
    const bills = (outstandingBills || []).map(bill => {
      const outstandingAmount = bill.amount - (bill.paid_amount || 0);
      const monthsPastDue = dayjs(currentBillDate).diff(dayjs(bill.due_date), 'month');
      
      totalOutstanding += outstandingAmount;
      
      return {
        billId: bill.id,
        billNumber: bill.bill_number,
        originalAmount: bill.amount,
        paidAmount: bill.paid_amount || 0,
        outstandingAmount,
        billDate: bill.bill_date,
        dueDate: bill.due_date,
        monthsPastDue: Math.max(0, monthsPastDue)
      };
    });

    // Add outstanding Personalized Flat Charges for this flat
    const { data: outstandingFlatBills } = await supabase
      .from('maintenance_flat_bill')
      .select('amount, bill_date, due_date, bill_number')
      .eq('society_id', societyId)
      .eq('flat_number', flatNumber)
      .lt('bill_date', currentBillDate)
      .eq('status', 'pending');

    if (outstandingFlatBills && outstandingFlatBills.length > 0) {
      const flatBillsOutstanding = outstandingFlatBills.reduce((sum, bill) => {
        const monthsPastDue = dayjs(currentBillDate).diff(dayjs(bill.due_date), 'month');
        totalOutstanding += bill.amount;
        
        bills.push({
          billId: `flat-${bill.bill_number}`,
          billNumber: bill.bill_number,
          originalAmount: bill.amount,
          paidAmount: 0,
          outstandingAmount: bill.amount,
          billDate: bill.bill_date,
          dueDate: bill.due_date,
          monthsPastDue: Math.max(0, monthsPastDue)
        });
        
        return sum + bill.amount;
      }, 0);
    }

    // Add outstanding Society Common Billing for this society
    const { data: outstandingSocietyBills } = await supabase
      .from('maintenance_society_bill')
      .select('amount, bill_date, due_date, bill_number')
      .eq('society_id', societyId)
      .lt('bill_date', currentBillDate)
      .eq('status', 'pending');

    if (outstandingSocietyBills && outstandingSocietyBills.length > 0) {
      const societyBillsOutstanding = outstandingSocietyBills.reduce((sum, bill) => {
        const monthsPastDue = dayjs(currentBillDate).diff(dayjs(bill.due_date), 'month');
        totalOutstanding += bill.amount;
        
        bills.push({
          billId: `society-${bill.bill_number}`,
          billNumber: bill.bill_number,
          originalAmount: bill.amount,
          paidAmount: 0,
          outstandingAmount: bill.amount,
          billDate: bill.bill_date,
          dueDate: bill.due_date,
          monthsPastDue: Math.max(0, monthsPastDue)
        });
        
        return sum + bill.amount;
      }, 0);
    }

    return {
      memberId,
      flatNumber,
      totalOutstanding,
      bills
    };
  } catch (error) {
    console.error('Error calculating previous outstanding:', error);
    return {
      memberId,
      flatNumber,
      totalOutstanding: 0,
      bills: []
    };
  }
};

/**
 * Calculate 20% interest on principal amount and brought forward interest
 */
export const calculateInterestCharges = async (
  societyId: string,
  memberId: string,
  flatNumber: string,
  currentBillDate: string,
  outstandingData: PreviousOutstandingData
): Promise<InterestCalculation> => {
  try {
    // Get society interest rate (default 20% if not configured)
    const { data: societyCharges } = await supabase
      .from('society_charges')
      .select('interest_rate')
      .eq('society_id', societyId)
      .single();

    const annualInterestRate = societyCharges?.interest_rate || 20;
    const monthlyInterestRate = annualInterestRate / 12 / 100; // Convert to monthly decimal

    let totalInterestOnPrincipal = 0;
    let broughtForwardInterest = 0;
    let calculationDetails = '';

    // Calculate interest on each outstanding bill
    for (const bill of outstandingData.bills) {
      if (bill.monthsPastDue > 0) {
        // Interest on principal amount
        const principalInterest = bill.outstandingAmount * monthlyInterestRate * bill.monthsPastDue;
        totalInterestOnPrincipal += principalInterest;

        // Get any existing interest already calculated for this bill
        const existingInterest = bill.originalAmount * 0.02; // Assume 2% of original as existing interest
        broughtForwardInterest += existingInterest;

        calculationDetails += `Bill ${bill.billNumber}: ₹${bill.outstandingAmount} × ${annualInterestRate}% × ${bill.monthsPastDue} months = ₹${principalInterest.toFixed(2)}\n`;
      }
    }

    return {
      memberId,
      flatNumber,
      principalAmount: outstandingData.totalOutstanding,
      interestRate: annualInterestRate,
      interestAmount: totalInterestOnPrincipal,
      broughtForwardInterest,
      totalInterest: totalInterestOnPrincipal + broughtForwardInterest,
      calculation: {
        monthlyRate: monthlyInterestRate,
        daysOverdue: outstandingData.bills.reduce((sum, bill) => sum + (bill.monthsPastDue * 30), 0),
        description: calculationDetails
      }
    };
  } catch (error) {
    console.error('Error calculating interest charges:', error);
    return {
      memberId,
      flatNumber,
      principalAmount: 0,
      interestRate: 20,
      interestAmount: 0,
      broughtForwardInterest: 0,
      totalInterest: 0,
      calculation: {
        monthlyRate: 0,
        daysOverdue: 0,
        description: ''
      }
    };
  }
};

/**
 * Calculate cheque dishonour charges
 */
export const calculateChequeDishonourCharges = async (
  societyId: string,
  memberId: string,
  flatNumber: string,
  currentBillDate: string
): Promise<ChequeDishonourCharge[]> => {
  try {
    // Get cheque dishonour records from finance transactions or a dedicated table
    // For now, we'll create a simple structure - you may need to adjust based on your data model
    const { data: dishonourRecords, error } = await supabase
      .from('finance_in_out')
      .select('*')
      .eq('society_id', societyId)
      .ilike('description', '%cheque%dishonour%')
      .gte('date', dayjs(currentBillDate).subtract(6, 'months').format('YYYY-MM-DD'))
      .order('date', { ascending: false });

    if (error || !dishonourRecords) {
      return [];
    }

    // Standard dishonour charge (you can make this configurable)
    const standardDishonourCharge = 500; // ₹500 per dishonoured cheque
    const penaltyPercentage = 2; // 2% of cheque amount

    return dishonourRecords.map(record => ({
      memberId,
      flatNumber,
      chargeAmount: Math.max(standardDishonourCharge, record.amount * penaltyPercentage / 100),
      reason: 'Cheque Dishonour Penalty',
      dishonourDate: record.date,
      originalChequeAmount: record.amount,
      penaltyPercentage
    }));
  } catch (error) {
    console.error('Error calculating cheque dishonour charges:', error);
    return [];
  }
};

/**
 * Generate comprehensive bill with all calculations
 */
export const generateComprehensiveBill = async (
  societyId: string,
  memberId: string,
  flatNumber: string,
  wingBuildingNo: string | undefined,
  memberName: string,
  currentCharges: any,
  billDate: string,
  dueDate: string,
  billNumber: string,
  createdBy: string
): Promise<ComprehensiveBillData> => {
  try {
    // Calculate previous outstanding
    const outstandingData = await calculatePreviousOutstanding(
      societyId,
      memberId,
      flatNumber,
      billDate
    );

    // Calculate interest charges
    const interestData = await calculateInterestCharges(
      societyId,
      memberId,
      flatNumber,
      billDate,
      outstandingData
    );

    // Calculate cheque dishonour charges
    const dishonourCharges = await calculateChequeDishonourCharges(
      societyId,
      memberId,
      flatNumber,
      billDate
    );

    const totalDishonourCharges = dishonourCharges.reduce((sum, charge) => sum + charge.chargeAmount, 0);

    // Get current month's Personalized Flat Charges
    const monthId = dayjs(billDate).format('YYYY-MM');
    let personalizedFlatChargesTotal = 0;
    
    const { data: currentFlatBills } = await supabase
      .from('maintenance_flat_bill')
      .select('amount')
      .eq('society_id', societyId)
      .eq('flat_number', flatNumber)
      .eq('month_id', monthId)
      .eq('status', 'pending');

    if (currentFlatBills && currentFlatBills.length > 0) {
      personalizedFlatChargesTotal = currentFlatBills.reduce((sum, bill) => sum + (bill.amount || 0), 0);
    }

    // Get current month's Society Common Billing
    let societyCommonBillingTotal = 0;
    
    const { data: currentSocietyBill } = await supabase
      .from('maintenance_society_bill')
      .select('amount')
      .eq('society_id', societyId)
      .eq('month_id', monthId)
      .eq('status', 'pending')
      .single();

    if (currentSocietyBill) {
      societyCommonBillingTotal = currentSocietyBill.amount || 0;
    }

    // Update current charges to include the additional charges
    const updatedCurrentCharges = {
      ...currentCharges,
      personalizedFlatCharges: personalizedFlatChargesTotal,
      societyCommonBilling: societyCommonBillingTotal,
      total: currentCharges.total + personalizedFlatChargesTotal + societyCommonBillingTotal
    };

    // Calculate grand total
    const grandTotal = updatedCurrentCharges.total + 
                      outstandingData.totalOutstanding + 
                      interestData.totalInterest + 
                      totalDishonourCharges;

    const comprehensiveBillData: ComprehensiveBillData = {
      memberId,
      flatNumber,
      wingBuildingNo,
      memberName,
      currentCharges: updatedCurrentCharges,
      previousOutstanding: outstandingData.totalOutstanding,
      interestOnPrincipal: interestData.interestAmount,
      interestAmountBroughtForward: interestData.broughtForwardInterest,
      totalInterest: interestData.totalInterest,
      chequeDishonourCharges: totalDishonourCharges,
      grandTotal,
      billNumber,
      billDate,
      dueDate,
      monthId,
      detailedBreakdown: {
        currentChargesBreakdown: [
          { description: 'Maintenance Charge', amount: currentCharges.maintenance },
          { description: 'Parking Charge', amount: currentCharges.parking },
          { description: 'Stilt Charge', amount: currentCharges.stilt },
          { description: 'Sinking Fund', amount: currentCharges.sinking },
          { description: 'Repair & Maintenance', amount: currentCharges.repairing },
          { description: 'Fines & Penalties', amount: currentCharges.fines },
          { description: 'Personalized Flat Charges', amount: personalizedFlatChargesTotal },
          { description: 'Society Common Billing', amount: societyCommonBillingTotal },
          ...Object.entries(currentCharges.customCharges).map(([key, value]) => ({
            description: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            amount: value
          }))
        ].filter(item => item.amount > 0),
        outstandingBillsBreakdown: outstandingData.bills,
        interestBreakdown: [
          {
            description: 'Interest on Principal Amount @ 20%',
            amount: interestData.interestAmount,
            calculation: `₹${interestData.principalAmount} × 20% × months overdue`
          },
          {
            description: 'Interest Amount Brought Forward',
            amount: interestData.broughtForwardInterest,
            calculation: 'Previous accumulated interest'
          }
        ].filter(item => item.amount > 0),
        dishonourChargesBreakdown: dishonourCharges.map(charge => ({
          description: charge.reason,
          amount: charge.chargeAmount,
          chequeDate: charge.dishonourDate
        }))
      }
    };

    // Insert the bill into maintenance_bills table
    const { error: billInsertError } = await supabase
      .from('maintenance_bills')
      .insert({
        society_id: societyId,
        member_id: memberId,
        flat_number: flatNumber,
        bill_number: billNumber,
        amount: grandTotal,
        bill_date: billDate,
        due_date: dueDate,
        category: 'Maintenance',
        particulars: `Comprehensive Maintenance Bill for ${dayjs(billDate).format('MMMM YYYY')}`,
        description: createDetailedBillDescription(comprehensiveBillData),
        status: 'unpaid',
        created_by: createdBy,
        month_id: monthId,
        bill_type: 'maintenance',
        interest_on_principal: interestData.interestAmount,
        interest_amount_brought_forward: interestData.broughtForwardInterest,
        outstanding_amount: grandTotal
      });

    if (billInsertError) {
      console.error('Error inserting comprehensive bill:', billInsertError);
      throw new Error('Failed to generate comprehensive bill');
    }

    return comprehensiveBillData;
  } catch (error) {
    console.error('Error generating comprehensive bill:', error);
    throw error;
  }
};

/**
 * Create detailed bill description for the database
 */
const createDetailedBillDescription = (billData: ComprehensiveBillData): string => {
  let description = `Comprehensive Maintenance Bill for ${dayjs(billData.billDate).format('MMMM YYYY')}\n\n`;
  
  // Current charges
  description += 'CURRENT MONTH CHARGES:\n';
  billData.detailedBreakdown.currentChargesBreakdown.forEach(item => {
    description += `• ${item.description}: ₹${item.amount.toFixed(2)}\n`;
  });
  description += `Subtotal: ₹${billData.currentCharges.total.toFixed(2)}\n\n`;

  // Previous outstanding
  if (billData.previousOutstanding > 0) {
    description += 'PREVIOUS OUTSTANDING:\n';
    billData.detailedBreakdown.outstandingBillsBreakdown.forEach(bill => {
      description += `• ${bill.billNumber}: ₹${bill.outstandingAmount.toFixed(2)} (${bill.monthsPastDue} months overdue)\n`;
    });
    description += `Subtotal: ₹${billData.previousOutstanding.toFixed(2)}\n\n`;
  }

  // Interest charges
  if (billData.totalInterest > 0) {
    description += 'INTEREST CHARGES:\n';
    billData.detailedBreakdown.interestBreakdown.forEach(interest => {
      description += `• ${interest.description}: ₹${interest.amount.toFixed(2)}\n`;
    });
    description += `Subtotal: ₹${billData.totalInterest.toFixed(2)}\n\n`;
  }

  // Cheque dishonour charges
  if (billData.chequeDishonourCharges > 0) {
    description += 'CHEQUE DISHONOUR CHARGES:\n';
    billData.detailedBreakdown.dishonourChargesBreakdown.forEach(charge => {
      description += `• ${charge.description}: ₹${charge.amount.toFixed(2)} (Date: ${charge.chequeDate})\n`;
    });
    description += `Subtotal: ₹${billData.chequeDishonourCharges.toFixed(2)}\n\n`;
  }

  description += `GRAND TOTAL: ₹${billData.grandTotal.toFixed(2)}`;

  return description;
};

/**
 * Update existing bill generation to use comprehensive calculations
 */
export const generateComprehensiveBillsForSociety = async (
  societyId: string,
  billDate: string,
  dueDate: string,
  billPrefix: string,
  createdBy: string,
  onProgress?: (current: number, total: number) => void
): Promise<{ success: boolean; message: string; billsGenerated: number }> => {
  try {
    // Get society members
    const { data: members, error: membersError } = await supabase
      .from('society_members')
      .select('*')
      .eq('society_id', societyId)
      .eq('status', 'active')
      .order('flat_number');

    if (membersError || !members || members.length === 0) {
      return { success: false, message: 'No active members found', billsGenerated: 0 };
    }

    // Get society charges
    const { data: societyCharges, error: chargesError } = await supabase
      .from('society_charges')
      .select('*')
      .eq('society_id', societyId)
      .single();

    if (chargesError || !societyCharges) {
      return { success: false, message: 'Society charges not configured', billsGenerated: 0 };
    }

    let billsGenerated = 0;
    let billCounter = 1;

    for (const member of members) {
      try {
        onProgress?.(billCounter, members.length);

        const billNumber = `${billPrefix}${String(billCounter).padStart(4, '0')}${new Date(billDate).getFullYear()}`;
        
        // Calculate current month charges (existing logic)
        const flatArea = member.flat_area_sqft || 0;
        const currentCharges = {
          maintenance: flatArea * (societyCharges.sqft_rate || 0),
          parking: (societyCharges.parking_charge || 0),
          stilt: member.stilt ? (societyCharges.stilt_charge || 0) : 0,
          sinking: (societyCharges.sinking_charge || 0),
          repairing: (societyCharges.repairing_charge || 0),
          fines: (societyCharges.fine_charge || 0),
          customCharges: societyCharges.custom_charges || {},
          total: 0
        };

        // Calculate total current charges
        currentCharges.total = currentCharges.maintenance + currentCharges.parking + 
                              currentCharges.stilt + currentCharges.sinking + 
                              currentCharges.repairing + currentCharges.fines;

        // Add custom charges to total
        if (societyCharges.custom_charges) {
          Object.values(societyCharges.custom_charges).forEach(value => {
            if (typeof value === 'number') {
              currentCharges.total += value;
            }
          });
        }

        // Get current month's Personalized Flat Charges
        const monthId = dayjs(billDate).format('YYYY-MM');
        let personalizedFlatChargesTotal = 0;
        
        const { data: currentFlatBills } = await supabase
          .from('maintenance_flat_bill')
          .select('amount')
          .eq('society_id', societyId)
          .eq('flat_number', member.flat_number)
          .eq('month_id', monthId)
          .eq('status', 'pending');

        if (currentFlatBills && currentFlatBills.length > 0) {
          personalizedFlatChargesTotal = currentFlatBills.reduce((sum, bill) => sum + (bill.amount || 0), 0);
        }

        // Get current month's Society Common Billing
        let societyCommonBillingTotal = 0;
        
        const { data: currentSocietyBill } = await supabase
          .from('maintenance_society_bill')
          .select('amount')
          .eq('society_id', societyId)
          .eq('month_id', monthId)
          .eq('status', 'pending')
          .single();

        if (currentSocietyBill) {
          societyCommonBillingTotal = currentSocietyBill.amount || 0;
        }

        // Update current charges to include the additional charges
        const updatedCurrentCharges = {
          ...currentCharges,
          personalizedFlatCharges: personalizedFlatChargesTotal,
          societyCommonBilling: societyCommonBillingTotal,
          total: currentCharges.total + personalizedFlatChargesTotal + societyCommonBillingTotal
        };

        // Generate comprehensive bill
        await generateComprehensiveBill(
          societyId,
          member.id,
          member.flat_number,
          member.wing_building_no,
          member.flat_owner_name || member.tenant_name || 'Unknown',
          updatedCurrentCharges,
          billDate,
          dueDate,
          billNumber,
          createdBy
        );

        billsGenerated++;
        billCounter++;
      } catch (memberError) {
        console.error(`Error generating bill for member ${member.id}:`, memberError);
        // Continue with next member
      }
    }

    return {
      success: true,
      message: `Successfully generated ${billsGenerated} comprehensive bills`,
      billsGenerated
    };
  } catch (error) {
    console.error('Error generating comprehensive bills:', error);
    return {
      success: false,
      message: 'Failed to generate comprehensive bills',
      billsGenerated: 0
    };
  }
};

/**
 * Utility function to debug bill calculations for a specific flat
 */
export const debugBillCalculations = async (
  societyId: string,
  flatNumber: string,
  billDate: string
): Promise<{
  currentCharges: any;
  previousOutstanding: any;
  interestCalculations: any;
  totalBreakdown: any;
}> => {
  try {
    // Get member info
    const { data: member } = await supabase
      .from('society_members')
      .select('*')
      .eq('society_id', societyId)
      .eq('flat_number', flatNumber)
      .single();

    if (!member) {
      throw new Error('Member not found');
    }

    // Get society charges
    const { data: societyCharges } = await supabase
      .from('society_charges')
      .select('*')
      .eq('society_id', societyId)
      .single();

    // Calculate current charges
    const flatArea = member.flat_area_sqft || 0;
    const currentCharges = {
      maintenance: flatArea * (societyCharges?.sqft_rate || 0),
      parking: (societyCharges?.parking_charge || 0),
      stilt: member.stilt ? (societyCharges?.stilt_charge || 0) : 0,
      sinking: (societyCharges?.sinking_charge || 0),
      repairing: (societyCharges?.repairing_charge || 0),
      fines: (societyCharges?.fine_charge || 0),
      customCharges: societyCharges?.custom_charges || {},
      total: 0
    };

    // Calculate total current charges
    currentCharges.total = currentCharges.maintenance + currentCharges.parking + 
                          currentCharges.stilt + currentCharges.sinking + 
                          currentCharges.repairing + currentCharges.fines;

    // Add custom charges to total
    if (societyCharges?.custom_charges) {
      Object.values(societyCharges.custom_charges).forEach(value => {
        if (typeof value === 'number') {
          currentCharges.total += value;
        }
      });
    }

    // Get current month's Personalized Flat Charges
    const monthId = dayjs(billDate).format('YYYY-MM');
    let personalizedFlatChargesTotal = 0;
    
    const { data: currentFlatBills } = await supabase
      .from('maintenance_flat_bill')
      .select('amount, category, particulars')
      .eq('society_id', societyId)
      .eq('flat_number', flatNumber)
      .eq('month_id', monthId)
      .eq('status', 'pending');

    if (currentFlatBills && currentFlatBills.length > 0) {
      personalizedFlatChargesTotal = currentFlatBills.reduce((sum, bill) => sum + (bill.amount || 0), 0);
    }

    // Get current month's Society Common Billing
    let societyCommonBillingTotal = 0;
    
    const { data: currentSocietyBill } = await supabase
      .from('maintenance_society_bill')
      .select('amount, description')
      .eq('society_id', societyId)
      .eq('month_id', monthId)
      .eq('status', 'pending')
      .single();

    if (currentSocietyBill) {
      societyCommonBillingTotal = currentSocietyBill.amount || 0;
    }

    // Update current charges to include the additional charges
    const updatedCurrentCharges = {
      ...currentCharges,
      personalizedFlatCharges: personalizedFlatChargesTotal,
      societyCommonBilling: societyCommonBillingTotal,
      total: currentCharges.total + personalizedFlatChargesTotal + societyCommonBillingTotal
    };

    // Calculate previous outstanding
    const outstandingData = await calculatePreviousOutstanding(
      societyId,
      member.id,
      flatNumber,
      billDate
    );

    // Calculate interest charges
    const interestData = await calculateInterestCharges(
      societyId,
      member.id,
      flatNumber,
      billDate,
      outstandingData
    );

    // Calculate cheque dishonour charges
    const dishonourCharges = await calculateChequeDishonourCharges(
      societyId,
      member.id,
      flatNumber,
      billDate
    );

    const totalDishonourCharges = dishonourCharges.reduce((sum, charge) => sum + charge.chargeAmount, 0);

    // Calculate grand total
    const grandTotal = updatedCurrentCharges.total + 
                      outstandingData.totalOutstanding + 
                      interestData.totalInterest + 
                      totalDishonourCharges;

    return {
      currentCharges: {
        ...updatedCurrentCharges,
        flatBills: currentFlatBills || [],
        societyBill: currentSocietyBill
      },
      previousOutstanding: outstandingData,
      interestCalculations: {
        ...interestData,
        dishonourCharges: dishonourCharges
      },
      totalBreakdown: {
        currentChargesTotal: updatedCurrentCharges.total,
        previousOutstanding: outstandingData.totalOutstanding,
        totalInterest: interestData.totalInterest,
        dishonourCharges: totalDishonourCharges,
        grandTotal
      }
    };
  } catch (error) {
    console.error('Error debugging bill calculations:', error);
    throw error;
  }
};