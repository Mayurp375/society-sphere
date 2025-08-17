// =========================
// Imports and Interfaces
// =========================
// @ts-nocheck
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import dayjs from 'dayjs';

interface MaintenanceBill {
  id: string;
  society_id: string;
  registration_no: string;
  flat_number: string | null;
  bill_number: string;
  amount: number;
  bill_date: string;
  due_date: string;
  status: string;
  description: string | null;
  category?: string;
  particulars?: string;
}

interface SocietyInfo {
  name: string;
  address: string;
  registration_no?: string | null;
  qr_url?: string;
}


interface MemberInfo {
  flat_number: string;
  wing_building_no?: string;
  owner_name?: string;
  tenant_name?: string;
  member_type?: string;
  email?: string;
  phone?: string;
  member_id?: string;
}

// =========================
// Utility Functions
// =========================



// Calculate due date based on credit terms
const calculateCreditTermsDueDate = (billingDate: string, creditTerms: string, customDueDate?: string): string => {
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

// Ensure outstanding bills are created for unpaid previous bills
const ensureOutstandingBills = async (societyId: string, flatNumber: string, currentBillDate: string) => {
  const currentMonth = dayjs(currentBillDate).startOf('month').format('YYYY-MM-DD');

  // Find unpaid maintenance bills from previous months
  const { data: unpaidBills } = await supabase
    .from('maintenance_bills')
    .select('*')
    .eq('society_id', societyId)
    .eq('flat_number', flatNumber)
    .lt('bill_date', currentMonth)
    .in('status', ['unpaid']);

  // Get member info for outstanding bills
  const { data: memberData } = await supabase
    .from('society_members')
    .select('id, wing_building_no')
    .eq('society_id', societyId)
    .eq('flat_number', flatNumber)
    .single();

  if (unpaidBills && unpaidBills.length > 0 && memberData) {
    for (const bill of unpaidBills) {
      // Check if maintenance bill already exists (skip duplicate creation)
      const { data: existingBill } = await supabase
        .from('maintenance_bills')
        .select('id')
        .eq('id', bill.id)
        .single();

      if (!existingBill) {
        // Create maintenance bill entry (if needed, logic can be expanded)
        await supabase
          .from('maintenance_bills')
          .insert({
            society_id: societyId,
            member_id: memberData.id,
            flat_number: flatNumber,
            bill_date: bill.bill_date,
            bill_number: `MB-${Date.now()}`,
            amount: bill.amount - (bill.paid_amount || 0),
            due_date: bill.due_date,
            month_id: dayjs(bill.bill_date).format('YYYY-MM'),
            created_by: memberData.id,
            status: 'pending',
            category: 'maintenance',
            particulars: 'Outstanding maintenance bill'
          } as any);
      }
    }
  }

  // Handle outstanding Personalized Flat Charges
  const { data: unpaidFlatBills } = await supabase
    .from('maintenance_flat_bill')
    .select('*')
    .eq('society_id', societyId)
    .eq('flat_number', flatNumber)
    .lt('bill_date', currentMonth)
    .eq('status', 'pending');

  if (unpaidFlatBills && unpaidFlatBills.length > 0 && memberData) {
    for (const bill of unpaidFlatBills) {
      // Check if maintenance bill already exists (skip duplicate creation)
      const { data: existingBill } = await supabase
        .from('maintenance_bills')
        .select('id')
        .eq('id', bill.id)
        .single();

      if (!existingBill) {
        // Create maintenance bill entry (if needed, logic can be expanded)
        await supabase
          .from('maintenance_bills')
          .insert({
            society_id: societyId,
            member_id: memberData.id,
            flat_number: flatNumber,
            bill_date: bill.bill_date,
            bill_number: `FB-${Date.now()}`,
            amount: bill.amount,
            due_date: bill.due_date || bill.bill_date,
            month_id: dayjs(bill.bill_date).format('YYYY-MM'),
            created_by: memberData.id,
            status: 'pending',
            category: 'flat_bill',
            particulars: 'Outstanding flat maintenance bill'
          } as any);
      }
    }
  }

  // Handle outstanding Society Common Billing
  const { data: unpaidSocietyBills } = await supabase
    .from('maintenance_society_bill')
    .select('*')
    .eq('society_id', societyId)
    .lt('bill_date', currentMonth)
    .eq('status', 'pending');

  if (unpaidSocietyBills && unpaidSocietyBills.length > 0 && memberData) {
    for (const bill of unpaidSocietyBills) {
      // Check if maintenance bill already exists (skip duplicate creation)
      const { data: existingBill } = await supabase
        .from('maintenance_bills')
        .select('id')
        .eq('id', bill.id)
        .single();

      if (!existingBill) {
        // Create maintenance bill entry (if needed, logic can be expanded)
        await supabase
          .from('maintenance_bills')
          .insert({
            society_id: societyId,
            member_id: memberData.id,
            flat_number: flatNumber,
            bill_date: bill.bill_date,
            bill_number: `SB-${Date.now()}`,
            amount: bill.amount,
            due_date: bill.due_date,
            month_id: dayjs(bill.bill_date).format('YYYY-MM'),
            created_by: memberData.id,
            status: 'pending',
            category: 'society_bill',
            particulars: 'Outstanding society common bill'
          } as any);
      }
    }
  }
};

// Calculate Interest Amount Brought Forward based on previous outstanding amount
// This calculates interest on the last month's unpaid bill amount
// The logic is:
// 1. Get the previous outstanding amount (last month's unpaid bill)
// 2. Calculate one month's interest on that amount
// 3. This represents the "Interest Amount Brought Forward" from the previous month
const calculateInterestBroughtForward = async (
  societyId: string,
  flatNumber: string,
  currentBillDate: string,
  interestRate: number
): Promise<number> => {
  const currentBillMonth = dayjs(currentBillDate).format('YYYY-MM');
  const lastMonthId = dayjs(currentBillDate).subtract(1, 'month').format('YYYY-MM');

  // Get last month's bill with status pending/unpaid (same logic as previousOutstanding)
  const { data: lastMonthBill } = await supabase
    .from('maintenance_bills')
    .select('amount')
    .eq('society_id', societyId)
    .eq('flat_number', flatNumber)
    .eq('month_id', lastMonthId)
    .in('status', ['pending', 'unpaid'])
    .limit(1)
    .maybeSingle();

  let previousOutstandingAmount = 0;

  if (lastMonthBill && typeof lastMonthBill.amount === 'number') {
    previousOutstandingAmount = lastMonthBill.amount;
  } else {
    // Fallback to sum of maintenance_bills (same logic as previousOutstanding)
    const { data: outstandingRows } = await supabase
      .from('maintenance_bills')
      .select('outstanding_amount')
      .eq('society_id', societyId)
      .eq('flat_number', flatNumber)
      .lt('bill_month', currentBillMonth)
      .eq('status', 'Unpaid');

    if (Array.isArray(outstandingRows)) {
      previousOutstandingAmount = outstandingRows.reduce((sum, row) => sum + (typeof row.outstanding_amount === 'number' ? row.outstanding_amount : 0), 0);
    }
  }

  // Add outstanding Personalized Flat Charges from last month
  const { data: lastMonthFlatBills } = await supabase
    .from('maintenance_flat_bill')
    .select('amount')
    .eq('society_id', societyId)
    .eq('flat_number', flatNumber)
    .eq('month_id', lastMonthId)
    .eq('status', 'pending');

  if (Array.isArray(lastMonthFlatBills)) {
    const flatBillsOutstanding = lastMonthFlatBills.reduce((sum, bill) => sum + (bill.amount || 0), 0);
    previousOutstandingAmount += flatBillsOutstanding;
  }

  // Add outstanding Society Common Billing from last month
  const { data: lastMonthSocietyBills } = await supabase
    .from('maintenance_society_bill')
    .select('amount')
    .eq('society_id', societyId)
    .eq('month_id', lastMonthId)
    .eq('status', 'pending');

  if (Array.isArray(lastMonthSocietyBills)) {
    const societyBillsOutstanding = lastMonthSocietyBills.reduce((sum, bill) => sum + (bill.amount || 0), 0);
    previousOutstandingAmount += societyBillsOutstanding;
  }

  if (previousOutstandingAmount === 0) {
    return 0;
  }

  // Calculate one month's interest on the previous outstanding amount
  const monthlyInterestRate = interestRate / 12 / 100; // Convert to decimal
  const interestBroughtForward = previousOutstandingAmount * monthlyInterestRate;

  return Math.round(interestBroughtForward * 100) / 100; // Round to 2 decimal places
};

// =========================
// Main PDF Generation Function
// =========================
export const generateMaintenanceBillPDF = async (
  bill: MaintenanceBill,
  societyInfo: SocietyInfo,
  memberInfo?: MemberInfo
) => {

  // -----------
  // Ensure outstanding bills are created for this flat before generating PDF
  // -----------
  if (memberInfo?.flat_number) {
    await ensureOutstandingBills(bill.society_id, memberInfo.flat_number, bill.bill_date);
  }

  const doc = new jsPDF();

  // -----------
  // Fetch primary bank account details
  // -----------
  const { data: primaryBankAccount } = await supabase
    .from('society_bank_accounts')
    .select('bank_name, account_number, ifsc_code, barcode_image, upi_id')
    .eq('society_id', bill.society_id)
    .eq('is_primary', true)
    .single();

  // -----------
  // Fetch society charges to get the charge breakdown
  // -----------
  const { data: societyCharges } = await supabase
    .from('society_charges')
    .select('*')
    .eq('society_id', bill.society_id)
    .single();

  // -----------
  // Fetch bill generation settings for proper due date calculation
  // -----------
  const { data: billSettings } = await supabase
    .from('bill_generation_settings')
    .select('billing_date, credit_terms, custom_due_date, grace_period ,start_date,end_date')
    .eq('society_id', bill.society_id)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();


  // -----------
  // Fetch flat maintenance bills for this specific bill number and flat
  // -----------
  const { data: flatMaintenanceBills } = await supabase
    .from('maintenance_flat_bill')
    .select('category, particulars, amount, additional_notes')
    .eq('society_id', bill.society_id)
    .eq('bill_number', bill.bill_number)
    .eq('flat_number', memberInfo?.flat_number || '')
    .eq('status', 'pending');

  // -----------
  // Calculate the credit terms due date for PDF display
  // -----------
  let pdfDueDate = bill.due_date;
  if (billSettings) {
    pdfDueDate = calculateCreditTermsDueDate(
      billSettings.billing_date,
      billSettings.credit_terms,
      billSettings.custom_due_date
    );
  }

  // -----------
  // Calculate Previous Outstanding: sum all unpaid/pending bills from all previous months
  // -----------
  let previousOutstanding = 0;
  if (memberInfo?.flat_number) {
    const currentBillMonth = dayjs(bill.bill_date).format('YYYY-MM');
    // Sum all unpaid/pending maintenance bills from all previous months
    const { data: unpaidBills } = await supabase
      .from('maintenance_bills')
      .select('amount, paid_amount')
      .eq('society_id', bill.society_id)
      .eq('flat_number', memberInfo.flat_number)
      .lt('month_id', currentBillMonth)
      .in('status', ['pending', 'unpaid']);
    if (Array.isArray(unpaidBills)) {
      previousOutstanding = unpaidBills.reduce((sum, bill) => sum + ((typeof bill.amount === 'number' ? bill.amount : 0) - (typeof bill.paid_amount === 'number' ? bill.paid_amount : 0)), 0);
    }

    // Add outstanding Personalized Flat Charges for this flat
    const { data: outstandingFlatBills } = await supabase
      .from('maintenance_flat_bill')
      .select('amount')
      .eq('society_id', bill.society_id)
      .eq('flat_number', memberInfo.flat_number)
      .lt('month_id', currentBillMonth)
      .eq('status', 'pending');
    
    if (Array.isArray(outstandingFlatBills)) {
      const flatBillsOutstanding = outstandingFlatBills.reduce((sum, bill) => sum + (bill.amount || 0), 0);
      previousOutstanding += flatBillsOutstanding;
    }

    // Add outstanding Society Common Billing for this society
    const { data: outstandingSocietyBills } = await supabase
      .from('maintenance_society_bill')
      .select('amount')
      .eq('society_id', bill.society_id)
      .lt('month_id', currentBillMonth)
      .eq('status', 'pending');
    
    if (Array.isArray(outstandingSocietyBills)) {
      const societyBillsOutstanding = outstandingSocietyBills.reduce((sum, bill) => sum + (bill.amount || 0), 0);
      previousOutstanding += societyBillsOutstanding;
    }
  }

  // -----------
  // Fetch registration_no from societies table if missing in bill
  // -----------
  let registrationNo = bill.registration_no;
  if (!registrationNo) {
    const { data: societyRow } = await supabase
      .from('societies')
      .select('registration_no')
      .eq('id', bill.society_id)
      .single();
    registrationNo = societyRow?.registration_no || '';
  }

  // -----------
  // Set up colors, fonts, and layout
  // -----------
  const borderColor: [number, number, number] = [0, 0, 0]; // Black
  let yPosition = 15;

  // -----------
  // Header section with border
  // -----------
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.7);
  doc.rect(10, 10, 190, 30); // left=10, right=200

  // -----------
  // QR Code placeholder (left side)
  // -----------
  doc.rect(15, 15, 20, 20); // left margin + 3 for padding
  const qrImageUrl = primaryBankAccount?.barcode_image || societyInfo.qr_url;
  if (qrImageUrl) {
    try {
      const imgData = await getImageBase64(qrImageUrl);
      doc.addImage(imgData, 'PNG', 15, 15, 20, 20);
    } catch (e) {
      doc.setFontSize(7);
      doc.text('QR', 23, 25, { align: 'center' });
    }
  } else {
    doc.setFontSize(7);
    doc.text('QR', 23, 25, { align: 'center' });
  }

  // -----------
  // Society name and details (center)
  // -----------
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(societyInfo.name.toUpperCase(), 105, 20, { align: 'center' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`Registration No : ${registrationNo}`, 105, 26, { align: 'center' });
  doc.text(societyInfo.address, 105, 31, { align: 'center' });

  yPosition = 40;

  // -----------
  // Maintenance Bill Invoice header
  // -----------
  doc.setDrawColor(...borderColor);
  doc.rect(10, yPosition, 190, 10); // left=10, right=200
  doc.setFillColor(240, 240, 240);
  doc.rect(10, yPosition, 190, 10, 'F');

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('MAINTENANCE BILL INVOICE', 105, yPosition + 7, { align: 'center' });

  yPosition += 13;

  // -----------
  // Member and bill details section
  // -----------
  doc.setDrawColor(...borderColor);
  doc.rect(10, yPosition, 190, 28); // left=10, right=200

  // Left column - Member details
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  const memberName = memberInfo?.member_type === 'tenant'
    ? `${memberInfo.tenant_name || 'N/A'}`
    : `${memberInfo?.owner_name || 'N/A'}`;

  doc.text(`MEMBER NAME : ${memberName}`, 13, yPosition + 6); // left margin + 3

  const flatDisplay = memberInfo?.wing_building_no
    ? `${memberInfo.wing_building_no}-${memberInfo.flat_number}`
    : memberInfo?.flat_number || 'N/A';
  doc.text(`FLAT NO. : ${flatDisplay}`, 13, yPosition + 12);
  doc.text(`MOBILE NO. : ${memberInfo.phone}`, 13, yPosition + 18);
  doc.text(`E-MAIL : ${memberInfo?.email || ''}`, 13, yPosition + 24);

  // Right column - Invoice details
  doc.text(`INVOICE DATE : ${format(new Date(bill.bill_date), 'dd-MM-yyyy')}`, 130, yPosition + 6);
  doc.text(`INVOICE NO. : ${bill.bill_number}`, 130, yPosition + 12);
  // Use the credit terms due date for PDF display
  doc.text(`DUE DATE : ${format(new Date(pdfDueDate), 'dd-MM-yyyy')}`, 130, yPosition + 18);

  yPosition += 32;

  // -----------
  // Bill period section
  // -----------
  doc.setDrawColor(...borderColor);
  doc.rect(10, yPosition, 190, 8); // left=10, right=200
  doc.setFillColor(240, 240, 240);
  doc.rect(10, yPosition, 190, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(`Bill Period : ${format(new Date(billSettings.start_date), 'dd-MM-yyyy')} to ${format(new Date(billSettings.end_date), 'dd-MM-yyyy')}`, 13, yPosition + 5);
  // Calculate number of days between bill.bill_date and pdfDueDate
  const billStart = dayjs(billSettings.start_date);
  const billEnd = dayjs(billSettings.end_date);
  const numDays = billEnd.diff(billStart, 'day') + 1;
  doc.text(`No. of Days : ${numDays}`, 195, yPosition + 5, { align: 'right' });

  yPosition += 11;

  // -----------
  // Bill details table - Use society charges breakdown
  // -----------
  let tableData: [string, string, string][] = [];

  if (societyCharges) {
    // Create rows based on society charges structure - ensure all have exactly 3 string elements
    const chargeRows: [string, string, string][] = [
      ['Maintenance Charge', '', ((societyCharges as any).maintenance_charge || 0).toFixed(2)],
      ['Sinking Fund', '', (societyCharges.sinking_charge || 0).toFixed(2)],
      ['Parking Charges', '', (societyCharges.parking_charge || 0).toFixed(2)],
      ['Stilt Charges', '', (societyCharges.stilt_charge || 0).toFixed(2)],
      ['Repairing Fund', '', (societyCharges.repairing_charge || 0).toFixed(2)],
      ['Fine Charges', '', (societyCharges.fine_charge || 0).toFixed(2)]
    ];

    // Add custom charges if they exist
    if (societyCharges.custom_charges && typeof societyCharges.custom_charges === 'object') {
      const customCharges = societyCharges.custom_charges as Record<string, any>;
      Object.entries(customCharges).forEach(([key, value]) => {
        if (typeof value === 'number' && value > 0) {
          // Capitalize only the first letter of each word
          const description = key.replace(/_/g, ' ').replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
          chargeRows.push([description, '', value.toFixed(2)]);
        }
      });
    }

    // Filter out zero charges for cleaner display
    tableData = chargeRows.filter(row => parseFloat(row[2]) > 0);
  }

  // -----------
  // If no society charges found, use fallback structure
  // -----------
  if (tableData.length === 0) {
    tableData = [
      ['Maintenance Charge', '', '500.00'],
      ['Sinking Fund', '', '200.00'],
      ['Parking Charges', '', '50.00'],
      ['Water Charges', '', '50.00'],
      ['Insurance Charges', '', '25.00'],
    ];
  }

  // -----------
  // Bill details table
  // -----------
  autoTable(doc, {
    startY: yPosition,
    margin: { left: 10, right: 15 },
    head: [['Description', 'Particular', 'Amount (INR)']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontSize: 9,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [0, 0, 0]
    },
    columnStyles: {
      0: { cellWidth: 50, halign: 'left' },
      1: { cellWidth: 110, halign: 'center' },
      2: { cellWidth: 30, halign: 'right' }
    },
    styles: {
      lineColor: [0, 0, 0],
      lineWidth: 0.5
    }
  });
  const tableEndY = (doc as any).lastAutoTable.finalY;

  // -----------
  // Calculate totals and combine other charges
  // -----------
  let flatMaintenanceBillsTotal = 0;
  const OtherCharges: any[] = [];

  // // Add other charges from flat_bills table
  // if (otherCharges && otherCharges.length > 0) {
  //   otherCharges.forEach(charge => {
  //     otherChargesTotal += charge.amount;
  //     OtherCharges.push({
  //       type: 'Other Charges',
  //       description: `(${charge.category}) ${charge.particulars}`,
  //       amount: charge.amount,
  //       notes: charge.description
  //     });
  //   });
  // }

  // -----------
  // Add flat maintenance bills (these will be shown as "Personalized Flat Charge")
  // -----------
  let lastPersonalizedIndex = -1;
  if (flatMaintenanceBills && flatMaintenanceBills.length > 0) {
    flatMaintenanceBills.forEach(flatBill => {
      flatMaintenanceBillsTotal += flatBill.amount;
      OtherCharges.push({
        type: 'Personalized Flat Charge',
        description: `(${flatBill.category}) ${flatBill.particulars}`,
        amount: flatBill.amount,
        notes: flatBill.additional_notes
      });
    });
    // Find the last index of Personalized Flat Charge
    lastPersonalizedIndex = OtherCharges.map(c => c.type).lastIndexOf('Personalized Flat Charge');
  }

  // -----------
  // Fetch Society Common Billing for the month (from maintenance_society_bill by month_id)
  // -----------
  if (bill.bill_date) {
    const billMonthId = dayjs(bill.bill_date).format('YYYY-MM');
    const { data: societyBillRows } = await supabase
      .from('maintenance_society_bill')
      .select('amount, bill_number, description')
      .eq('society_id', bill.society_id)
      .eq('month_id', billMonthId)
      .limit(1)
      .maybeSingle();
    if (societyBillRows) {
      const societyCommonBillAmount = societyBillRows.amount || 0;
      const societyCommonBillDescription = societyBillRows.description || '';
      const societyCommonBillObj = {
        type: 'Society Common Billing',
        description: `(${societyBillRows.bill_number || ''}) ${societyCommonBillDescription}`.trim(),
        amount: societyCommonBillAmount,
        notes: ''
      };
      // Insert after last Personalized Flat Charge, or at end if none
      if (lastPersonalizedIndex >= 0) {
        OtherCharges.splice(lastPersonalizedIndex + 1, 0, societyCommonBillObj);
      } else {
        OtherCharges.push(societyCommonBillObj);
      }
    }
  }

  // -----------
  // Add Other Charges section if there are any
  // -----------
  if (OtherCharges.length > 0) {
    const otherChargesData: [string, string, string][] = [];

    // Add all charges
    OtherCharges.forEach(charge => {
      let description = charge.description;
      if (charge.notes) {
        description += ` - ${charge.notes}`;
      }

      otherChargesData.push([
        charge.type,
        description,
        charge.amount.toFixed(2)
      ]);
    });

    autoTable(doc, {
      startY: tableEndY,
      margin: { left: 10, right: 15 },
      body: otherChargesData,
      theme: 'grid',
      bodyStyles: {
        fontSize: 8,
        textColor: [0, 0, 0]
      },
      columnStyles: {
        0: { cellWidth: 50, halign: 'left' },
        1: { cellWidth: 110, halign: 'left' },
        2: { cellWidth: 30, halign: 'right' }
      },
      styles: {
        lineColor: [0, 0, 0],
        lineWidth: 0.5
      }
    });
    const otherChargesEndY = (doc as any).lastAutoTable.finalY;

    // -----------
    // Calculate Current Bill Amount (INR): all society charges + custom charges + Personalized Flat Charge + Society Common Billing
    // -----------
    let societyChargesTotal = 0;
    if (Array.isArray(tableData)) {
      societyChargesTotal = tableData.reduce((sum, row) => sum + (parseFloat(row[2]) || 0), 0);
    }
    // Find Society Common Billing in OtherCharges (may be missing)
    const societyCommonBill = OtherCharges.find(c => c.type === 'Society Common Billing');
    const societyCommonBillAmount = societyCommonBill && typeof societyCommonBill.amount === 'number' ? societyCommonBill.amount : 0;
    // Find all Personalized Flat Charges (may be missing)
    const personalizedFlatCharges = OtherCharges.filter(c => c.type === 'Personalized Flat Charge');
    const personalizedFlatChargesTotal = Array.isArray(personalizedFlatCharges) && personalizedFlatCharges.length > 0
      ? personalizedFlatCharges.reduce((sum, c) => sum + (c.amount || 0), 0)
      : 0;
    // Current Bill Amount = societyChargesTotal + personalizedFlatChargesTotal + societyCommonBillAmount (even if some are 0)
    const totalCurrentBillAmount = societyChargesTotal + personalizedFlatChargesTotal + societyCommonBillAmount;
    const currentBillEndY = otherChargesEndY;

    // Use society charges interest rate or fallback to 21%
    const interestRate = societyCharges?.interest_rate || 21;

    // -----------
    // Helper to render additional charges and payable amount
    // -----------
    async function renderAdditionalChargesAndPayableAmount(
      doc: jsPDF,
      startY: number,
      previousOutstanding: number,
      interestRate: number,
      currentBillAmount: number,
      bill: MaintenanceBill,
      memberInfo?: MemberInfo
    ): Promise<number> {
      // Interest Amount Brought Forward: Interest applied in last month that's being carried forward
      let interestBroughtForward = 0.00;
      let interestOnPrincipal = 0.00;
      if (memberInfo?.flat_number) {
        const lastMonthId = dayjs(bill.bill_date).subtract(1, 'month').format('YYYY-MM');
        // Fetch last month's interest from maintenance_bills
        const { data: lastMonthBill } = await supabase
          .from('maintenance_bills')
          .select('interest_on_principal, interest_amount_brought_forward')
          .eq('society_id', bill.society_id)
          .eq('flat_number', memberInfo.flat_number)
          .eq('month_id', lastMonthId)
          .eq('status', 'unpaid')
          .limit(1)
          .maybeSingle();
        // Interest Amount Brought Forward = Last month's "INTEREST @ 20% on Principal Amount"
        if (lastMonthBill && typeof lastMonthBill.interest_on_principal === 'number') {
          interestBroughtForward = lastMonthBill.interest_on_principal;
        }
        // Calculate current month's INTEREST @ 20% on Principal Amount
        // This is calculated on the total outstanding amount (including brought forward interest)
        if (previousOutstanding > 0) {
          const monthlyInterestRate = interestRate / 12 / 100;
          // Apply interest on the total outstanding amount (Previous Outstanding + Interest Brought Forward)
          const totalOutstandingForInterest = previousOutstanding + interestBroughtForward;
          interestOnPrincipal = Math.round(totalOutstandingForInterest * monthlyInterestRate * 100) / 100;
        }
        // Update current bill with interest information in maintenance_bills
        if (memberInfo?.flat_number && (interestOnPrincipal > 0 || interestBroughtForward > 0)) {
          await supabase
            .from('maintenance_bills')
            .update({
              interest_on_principal: interestOnPrincipal,
              interest_amount_brought_forward: interestBroughtForward
            })
            .eq('id', bill.id);
        }
      }
      const chequeDishonourCharges = 0.00;
      // Calculate Total Bill Amount (Current Bill Amount + Previous Outstanding)
      const totalBillAmount = currentBillAmount + previousOutstanding;
      // Arrange rows in the specified order
      const additionalCharges = [
        ['Total Bill Amount', totalBillAmount.toFixed(2)],
        [`INTEREST @ ${interestRate}% on the Principal Amount`, interestOnPrincipal.toFixed(2)],
        ['Current Bill Amount (INR)', currentBillAmount.toFixed(2)],
        ['Previous Outstanding', previousOutstanding.toFixed(2)],
        ['Interest Amount Brought Forward', interestBroughtForward.toFixed(2)],
        ['Cheque Dishonour Charges (INR)', chequeDishonourCharges.toFixed(2)]
      ];
      autoTable(doc, {
        startY,
        margin: { left: 10, right: 15 },
        body: additionalCharges,
        theme: 'grid',
        bodyStyles: {
          fontSize: 8,
          textColor: [0, 0, 0],
          halign: 'right'
        },
        columnStyles: {
          0: { cellWidth: 160, halign: 'right' },
          1: { cellWidth: 30, halign: 'right' }
        },
        styles: {
          lineColor: [0, 0, 0],
          lineWidth: 0.5
        },
        didParseCell: function(data) {
          // Make "Total Bill Amount" row bold and highlighted
          if (data.row.index === 0) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = [240, 240, 240];
          }
        }
      });
      const additionalEndY = (doc as any).lastAutoTable.finalY;
      // Calculate total payable amount
      // Payable Amount = Total Bill Amount + Interest Amount Brought Forward + Cheque Dishonour Charges + INTEREST @ X% on Principal Amount
      const totalAmount = totalBillAmount + interestBroughtForward + interestOnPrincipal + chequeDishonourCharges;
      autoTable(doc, {
        startY: additionalEndY,
        margin: { left: 10, right: 15 },
        body: [['Payable Amount (INR)', totalAmount.toFixed(2)]],
        theme: 'grid',
        bodyStyles: {
          fontSize: 10,
          fontStyle: 'bold',
          fillColor: [220, 220, 220],
          halign: 'right'
        },
        columnStyles: {
          0: { cellWidth: 160, halign: 'right' },
          1: { cellWidth: 30, halign: 'right' }
        },
        styles: {
          lineColor: [0, 0, 0],
          lineWidth: 0.5
        }
      });
      return (doc as any).lastAutoTable.finalY + 10;
    }

    // -----------
    // Additional charges and payable amount section
    // -----------
    let finalY: number = await renderAdditionalChargesAndPayableAmount(doc, currentBillEndY, previousOutstanding, interestRate, totalCurrentBillAmount, bill, memberInfo);

    // -----------
    // Amount in words
    // -----------
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Amount in words : Three Thousand Three Hundred Seventy Nine Rupees Only', 13, finalY);

    finalY += 10;

    // -----------
    // Notes section with primary bank account details
    // -----------
    doc.setFont('helvetica', 'bold');
    doc.text('NOTE:', 13, finalY);

    const bankName = primaryBankAccount?.bank_name || 'THE THANE DISTRICT CENTRAL CO-OP. BANK LTD. VASAI ROAD (W) BRANCH';
    const accountNumber = primaryBankAccount?.account_number || '000010100090361';
    const ifscCode = primaryBankAccount?.ifsc_code || 'TDCC0000001';

    // Notes section with bold dynamic values
    const notes = [
      { pre: '1. Payment to be made in favour of ', bold: societyInfo.name.toUpperCase(), post: ' & A/c PAYEE ONLY.' },
      { pre: '2. Payment must be made on or before due date & month. No post dated cheque are accepted.' },
      { pre: '3. Interest @ ', bold: `${interestRate}%`, post: ' p.a. will be charged on delayed payment.' },
      { pre: '4. Members are requested to write their name, wing, flat, bill no. date on the reverse of the chq.' },
      { pre: '5. Receipt will be issued only after realization of cheque.' },
      { pre: '6. For any query contact society office.' },
      { pre: '7. BANK NAME : ', bold: `${bankName}` },
      { pre: '8. BANK A/C NO. : ', bold: accountNumber },
      { pre: '9. BANK IFSC CODE : ', bold: ifscCode }
    ];

    // Add UPI ID if available
    if (primaryBankAccount?.upi_id) {
      notes.push({ pre: '10. UPI ID : ', bold: primaryBankAccount.upi_id });
    }

    doc.setFontSize(8);
    let notesY = finalY;
    notes.forEach((noteObj) => {
      notesY += 5;
      if (noteObj.bold) {
        // Print pre-text in normal, bold part in bold, post-text in normal
        let x = 13;
        doc.setFont('helvetica', 'normal');
        if (noteObj.pre) {
          doc.text(noteObj.pre, x, notesY, { baseline: 'top' });
          x += doc.getTextWidth(noteObj.pre);
        }
        doc.setFont('helvetica', 'bold');
        doc.text(noteObj.bold, x, notesY, { baseline: 'top' });
        x += doc.getTextWidth(noteObj.bold);
        if (noteObj.post) {
          doc.setFont('helvetica', 'normal');
          doc.text(noteObj.post, x, notesY, { baseline: 'top' });
        }
      } else {
        doc.setFont('helvetica', 'normal');
        doc.text(noteObj.pre, 13, notesY, { baseline: 'top' });
      }
    });
    finalY = notesY;

    // -----------
    // Receipt section (keep on same page, below notes)
    // -----------
    finalY += 5;
    doc.setDrawColor(...borderColor);
    doc.rect(10, finalY, 190, 12);
    doc.setFillColor(240, 240, 240);
    doc.rect(10, finalY, 190, 12, 'F');

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('RECEIPT', 105, finalY + 8, { align: 'center' });

    finalY += 14;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`Receipt No : ${bill.bill_number}`, 13, finalY);
    finalY += 7;
    const memberName2 = memberInfo?.member_type === 'tenant'
      ? `Shri. ${memberInfo.tenant_name || 'N/A'}`
      : `Shri. ${memberInfo?.owner_name || 'N/A'}`;
    doc.text(`Received with thanks from ${memberName2}`, 13, finalY);
    finalY += 6;
    doc.text(`Flat No: ${flatDisplay}`, 13, finalY);
    doc.text('Previous Payment Details', 130, finalY);

    finalY += 7;
    autoTable(doc, {
      startY: finalY,
      margin: { left: 13, right: 15 },
      head: [['Cheque Number', 'Date', 'Voucher Type', 'Amount']],
      body: [['', '', '', '']],
      theme: 'grid',
      headStyles: {
        fillColor: [240, 240, 240],
        textColor: [0, 0, 0],
        fontSize: 8,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 8,
        minCellHeight: 6
      },
      columnStyles: {
        0: { cellWidth: 47.5 },
        1: { cellWidth: 47.5 },
        2: { cellWidth: 47.5 },
        3: { cellWidth: 47.5 }
      },
      styles: {
        lineColor: [0, 0, 0],
        lineWidth: 0.5
      }
    });
    const receiptEndY = (doc as any).lastAutoTable.finalY + 5;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(societyInfo.name.toUpperCase(), 150, receiptEndY, { align: 'center' });
    return doc;
  } else {
    // Current bill amount row (without other charges)
    autoTable(doc, {
      startY: tableEndY,
      margin: { left: 10, right: 15 },
      body: [['Current Bill Amount (INR)', bill.amount.toFixed(2)]],
      theme: 'grid',
      bodyStyles: {
        fontSize: 9,
        fontStyle: 'bold',
        fillColor: [240, 240, 240],
        halign: 'right'
      },
      columnStyles: {
        0: { cellWidth: 160, halign: 'right' },
        1: { cellWidth: 30, halign: 'right' }
      },
      styles: {
        lineColor: [0, 0, 0],
        lineWidth: 0.5
      }
    });
    const currentBillEndY = (doc as any).lastAutoTable.finalY;

    // Use society charges interest rate or fallback to 21%
    const interestRate = societyCharges?.interest_rate || 21;

    // Helper to render additional charges and payable amount
    async function renderAdditionalChargesAndPayableAmount(
      doc: jsPDF,
      startY: number,
      previousOutstanding: number,
      interestRate: number,
      currentBillAmount: number,
      bill: MaintenanceBill,
      memberInfo?: MemberInfo
    ): Promise<number> {
      // Calculate Interest Amount Brought Forward based on previous outstanding amount
      const interestBroughtForward = memberInfo?.flat_number
        ? await calculateInterestBroughtForward(bill.society_id, memberInfo.flat_number, bill.bill_date, interestRate)
        : 0.00;

      const chequeDishonourCharges = 0.00;

      // Calculate interest on Previous Outstanding for one month (this should be the same as interestBroughtForward)
      const monthlyInterestRate = interestRate / 12;
      const interestOnPrincipal = (previousOutstanding * monthlyInterestRate) / 100;

      // Get the higher of the two interest values
      const finalInterestAmount = Math.max(interestBroughtForward, interestOnPrincipal);

      // Subtract the monthly interest amount from the final interest to get the "brought forward" portion
      const interestBroughtForwardLastMonth = finalInterestAmount - interestOnPrincipal;

      // Ensure it's not negative
      const formattedInterestBroughtForward = Math.max(0, interestBroughtForwardLastMonth);

      // Calculate Total Bill Amount (Current Bill Amount + Previous Outstanding)
      const totalBillAmount = currentBillAmount + previousOutstanding;
      
      // Prepare for display - Arrange rows in the specified order
      const additionalCharges = [
        ['Total Bill Amount', totalBillAmount.toFixed(2)],
        [`INTEREST @ ${interestRate}% on the Principal Amount`, finalInterestAmount.toFixed(2)],
        ['Current Bill Amount (INR)', currentBillAmount.toFixed(2)],
        ['Previous Outstanding', previousOutstanding.toFixed(2)],
        ['Interest Amount Brought Forward', formattedInterestBroughtForward.toFixed(2)],
        ['Cheque Dishonour Charges (INR)', chequeDishonourCharges.toFixed(2)]
      ];

      console.log('Interest Brought Forward:', formattedInterestBroughtForward);


      autoTable(doc, {
        startY,
        margin: { left: 10, right: 15 },
        body: additionalCharges,
        theme: 'grid',
        bodyStyles: {
          fontSize: 8,
          textColor: [0, 0, 0],
          halign: 'right'
        },
        columnStyles: {
          0: { cellWidth: 160, halign: 'right' },
          1: { cellWidth: 30, halign: 'right' }
        },
        styles: {
          lineColor: [0, 0, 0],
          lineWidth: 0.5
        },
        didParseCell: function(data) {
          // Make "Total Bill Amount" row bold and highlighted
          if (data.row.index === 0) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = [240, 240, 240];
          }
        }
      });
      const additionalEndY = (doc as any).lastAutoTable.finalY;

      // Calculate total payable amount
      // Payable Amount = Total Bill Amount + Interest Brought Forward + Cheque Dishonour Charges
      // Note: Interest Amount Brought Forward and INTEREST @ X% on Principal Amount are the same value, so only count once
      const totalAmount = totalBillAmount + finalInterestAmount + chequeDishonourCharges;

      autoTable(doc, {
        startY: additionalEndY,
        margin: { left: 10, right: 15 },
        body: [['Payable Amount (INR)', totalAmount.toFixed(2)]],
        theme: 'grid',
        bodyStyles: {
          fontSize: 10,
          fontStyle: 'bold',
          fillColor: [220, 220, 220],
          halign: 'right'
        },
        columnStyles: {
          0: { cellWidth: 160, halign: 'right' },
          1: { cellWidth: 30, halign: 'right' }
        },
        styles: {
          lineColor: [0, 0, 0],
          lineWidth: 0.5
        }
      });
      return (doc as any).lastAutoTable.finalY + 10;
    }

    // Additional charges and payable amount section
    let finalY: number = await renderAdditionalChargesAndPayableAmount(doc, currentBillEndY, previousOutstanding, interestRate, bill.amount, bill, memberInfo);

    // Amount in words
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Amount in words : Three Thousand Three Hundred Seventy Nine Rupees Only', 13, finalY);

    finalY += 10;

    // Notes section with primary bank account details
    doc.setFont('helvetica', 'bold');
    doc.text('NOTE:', 13, finalY);

    const bankName = primaryBankAccount?.bank_name || 'THE THANE DISTRICT CENTRAL CO-OP. BANK LTD. VASAI ROAD (W) BRANCH';
    const accountNumber = primaryBankAccount?.account_number || '000010100090361';
    const ifscCode = primaryBankAccount?.ifsc_code || 'TDCC0000001';

    // Notes section with bold dynamic values
    const notes = [
      { pre: '1. Payment to be made in favour of ', bold: societyInfo.name.toUpperCase(), post: ' & A/c PAYEE ONLY.' },
      { pre: '2. Payment must be made on or before due date & month. No post dated cheque are accepted.' },
      { pre: '3. Interest @ ', bold: `${interestRate}%`, post: ' p.a. will be charged on delayed payment.' },
      { pre: '4. Members are requested to write their name, wing, flat, bill no. date on the reverse of the chq.' },
      { pre: '5. Receipt will be issued only after realization of cheque.' },
      { pre: '6. For any query contact society office.' },
      { pre: '7. BANK NAME : ', bold: `${bankName}` },
      { pre: '8. BANK A/C NO. : ', bold: accountNumber },
      { pre: '9. BANK IFSC CODE : ', bold: ifscCode }
    ];

    // Add UPI ID if available
    if (primaryBankAccount?.upi_id) {
      notes.push({ pre: '10. UPI ID : ', bold: primaryBankAccount.upi_id });
    }

    doc.setFontSize(8);
    let notesY = finalY;
    notes.forEach((noteObj) => {
      notesY += 5;
      if (noteObj.bold) {
        // Print pre-text in normal, bold part in bold, post-text in normal
        let x = 13;
        doc.setFont('helvetica', 'normal');
        if (noteObj.pre) {
          doc.text(noteObj.pre, x, notesY, { baseline: 'top' });
          x += doc.getTextWidth(noteObj.pre);
        }
        doc.setFont('helvetica', 'bold');
        doc.text(noteObj.bold, x, notesY, { baseline: 'top' });
        x += doc.getTextWidth(noteObj.bold);
        if (noteObj.post) {
          doc.setFont('helvetica', 'normal');
          doc.text(noteObj.post, x, notesY, { baseline: 'top' });
        }
      } else {
        doc.setFont('helvetica', 'normal');
        doc.text(noteObj.pre, 13, notesY, { baseline: 'top' });
      }
    });
    finalY = notesY;

    // -----------
    // Move receipt section to next page
    // -----------
    doc.addPage();
    finalY = 15;

    // -----------
    // Receipt header
    // -----------
    doc.setDrawColor(...borderColor);
    doc.rect(10, finalY, 190, 15);
    doc.setFillColor(240, 240, 240);
    doc.rect(10, finalY, 190, 15, 'F');

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('RECEIPT', 105, finalY + 10, { align: 'center' });

    finalY += 25;

    // -----------
    // Receipt details
    // -----------
    doc.text(`Receipt No : ${bill.bill_number}`, 13, finalY);
    finalY += 10;
    const memberName2 = memberInfo?.member_type === 'tenant'
      ? `Shri. ${memberInfo.tenant_name || 'N/A'}`
      : `Shri. ${memberInfo?.owner_name || 'N/A'}`;
    doc.text(`Received with thanks from ${memberName2}`, 13, finalY);
    finalY += 7;
    doc.text(`Flat No: ${flatDisplay}`, 13, finalY);
    doc.text('Previous Payment Details', 130, finalY);

    finalY += 10;

    // -----------
    // Payment details table
    // -----------
    autoTable(doc, {
      startY: finalY,
      margin: { left: 13, right: 15 },
      head: [['Cheque Number', 'Date', 'Voucher Type', 'Amount']],
      body: [['', '', '', '']],
      theme: 'grid',
      headStyles: {
        fillColor: [240, 240, 240],
        textColor: [0, 0, 0],
        fontSize: 9,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 9,
        minCellHeight: 8
      },
      columnStyles: {
        0: { cellWidth: 47.5 },
        1: { cellWidth: 47.5 },
        2: { cellWidth: 47.5 },
        3: { cellWidth: 47.5 }
      },
      styles: {
        lineColor: [0, 0, 0],
        lineWidth: 0.5
      }
    });

    const receiptEndY = (doc as any).lastAutoTable.finalY + 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(societyInfo.name.toUpperCase(), 150, receiptEndY, { align: 'center' });

    return doc;
  }
};

// =========================
// Helper Functions
// =========================
// Helper to fetch image and convert to base64
async function getImageBase64(url: string): Promise<string> {
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject('Failed to convert image');
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// =========================
// PDF Open Helper
// =========================
export const openBillPDF = async (
  bill: MaintenanceBill,
  societyInfo: SocietyInfo,
  memberInfo?: MemberInfo
) => {
  const pdf = await generateMaintenanceBillPDF(bill, societyInfo, memberInfo);
  const pdfBlob = pdf.output('blob');
  const pdfUrl = URL.createObjectURL(pdfBlob);
  window.open(pdfUrl, '_blank');
};
