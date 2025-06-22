import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import BranchesPage from '@/pages/BranchesPage';

interface MaintenanceBill {
  id: string;
  society_id: string;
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
  qr_url?: string;
}

interface MemberInfo {
  flat_number: string;
  wing_building_no?: string;
  owner_name?: string;
  tenant_name?: string;
  member_type?: string;
  email?: string;
}

interface PrimaryBankAccount {
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  barcode_image?: string;
  upi_id?: string;
}

export const generateMaintenanceBillPDF = async (
  bill: MaintenanceBill,
  societyInfo: SocietyInfo,
  memberInfo?: MemberInfo
) => {
  // Use A4 size explicitly
  const doc = new jsPDF({ format: 'a4' });

  // Fetch primary bank account details
  const { data: primaryBankAccount } = await supabase
    .from('society_bank_accounts')
    .select('bank_name, account_number, ifsc_code, barcode_image, upi_id')
    .eq('society_id', bill.society_id)
    .eq('is_primary', true)
    .single();

  // Fetch society charges to get the interest rate
  const { data: societyCharges } = await supabase
    .from('society_charges')
    .select('interest_rate')
    .eq('society_id', bill.society_id)
    .single();

  // Set up colors as RGB tuples
  const primaryColor: [number, number, number] = [0, 0, 0]; // Black
  const borderColor: [number, number, number] = [0, 0, 0]; // Black
  // Reduce font sizes for compactness
  let yPosition = 12;

  // Header section with border
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.7);
  doc.rect(10, 10, 190, 30); // left=10, right=200

  // QR Code placeholder (left side)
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

  // Society name and details (center)
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(societyInfo.name.toUpperCase(), 105, 20, { align: 'center' });

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text(`Registration No : ${bill.society_id}`, 105, 26, { align: 'center' });
  doc.text(societyInfo.address, 105, 31, { align: 'center' });

  yPosition = 34;

  // Maintenance Bill Invoice header
  doc.setDrawColor(...borderColor);
  doc.rect(10, yPosition, 190, 10); // left=10, right=200
  doc.setFillColor(240, 240, 240);
  doc.rect(10, yPosition, 190, 10, 'F');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('MAINTENANCE BILL INVOICE', 105, yPosition + 7, { align: 'center' });

  yPosition += 9;

  // Member and bill details section
  doc.setDrawColor(...borderColor);
  doc.rect(10, yPosition, 190, 28); // left=10, right=200

  // Left column - Member details
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  const memberName = memberInfo?.member_type === 'tenant' 
    ? `Shri. ${memberInfo.tenant_name || 'N/A'}` 
    : `Shri. ${memberInfo?.owner_name || 'N/A'}`;

  doc.text(`MEMBER NAME : ${memberName}`, 13, yPosition + 6); // left margin + 3

  const flatDisplay = memberInfo?.wing_building_no 
    ? `${memberInfo.wing_building_no}-${memberInfo.flat_number}`
    : memberInfo?.flat_number || 'N/A';
  doc.text(`FLAT NO. : ${flatDisplay}`, 13, yPosition + 12);
  doc.text(`MOBILE NO. : N/A`, 13, yPosition + 18);
  doc.text(`E-MAIL : ${memberInfo?.email || ''}`, 13, yPosition + 24);

  // Right column - Invoice details
  doc.text(`INVOICE DATE : ${format(new Date(bill.bill_date), 'dd-MM-yyyy')}`, 130, yPosition + 6);
  doc.text(`INVOICE NO. : ${bill.bill_number}`, 130, yPosition + 12);
  doc.text(`DUE DATE : ${format(new Date(bill.due_date), 'dd-MM-yyyy')}`, 130, yPosition + 18);

  yPosition += 20;

  // Bill period section
  doc.setDrawColor(...borderColor);
  doc.rect(10, yPosition, 190, 8); // left=10, right=200
  doc.setFillColor(240, 240, 240);
  doc.rect(10, yPosition, 190, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text(`Bill Period : ${format(new Date(bill.bill_date), 'dd-MM-yyyy')} to ${format(new Date(bill.due_date), 'dd-MM-yyyy')}`, 13, yPosition + 5);
  doc.text(`No. of Days : 30`, 195, yPosition + 5, { align: 'right' });

  yPosition += 7;

  // Bill details table
  const tableData = [
    ['Sinking Fund', '', '500.00'],
    ['Building Repair Fund', '', '200.00'],
    ['Maintenance & Service Charges', '', '545.00'],
    ['Water Charges', '', '50.00'],
    ['Insurance Charges', '', '25.00'],
    ['Parking Charges', '', '0.00'],
    ['Electricity Charges', '', '0.00'],
    ['Sub-Letting Charges', '', '0.00'],
  ];
  
  // Add custom bill amount as the main charge
  if (bill.category && bill.particulars) {
    tableData[2] = [bill.category, bill.particulars, bill.amount.toFixed(2)];
  }
  
  // Bill details table
  autoTable(doc, {
    startY: yPosition,
    margin: { left: 10, right: 10 },
    head: [['Description', 'Particular', 'Amount (INR)']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontSize: 7,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 7,
      textColor: [0, 0, 0],
      minCellHeight: 5
    },
    columnStyles: {
      0: { cellWidth: 90, halign: 'left' },
      1: { cellWidth: 50, halign: 'center' },
      2: { cellWidth: 30, halign: 'right' }
    },
    styles: {
      lineColor: [0, 0, 0],
      lineWidth: 0.3
    }
  });
  let tableEndY = (doc as any).lastAutoTable.finalY;

  // Current bill amount row
  autoTable(doc, {
    startY: tableEndY,
    margin: { left: 10, right: 10 },
    body: [['Current Bill Amount (INR)', '', bill.amount.toFixed(2)]],
    theme: 'grid',
    bodyStyles: {
      fontSize: 7,
      fontStyle: 'bold',
      fillColor: [240, 240, 240]
    },
    columnStyles: {
      0: { cellWidth: 90, halign: 'left' },
      1: { cellWidth: 50, halign: 'center' },
      2: { cellWidth: 30, halign: 'right' }
    },
    styles: {
      lineColor: [0, 0, 0],
      lineWidth: 0.3
    }
  });
  const currentBillEndY = (doc as any).lastAutoTable.finalY;

  // Use society charges interest rate or fallback to 21%
  const interestRate = societyCharges?.interest_rate || 21;

  // Additional charges
  const additionalCharges = [
    ['Previous Outstanding', '', '2,612.00'],
    ['Interest Amount Brought Forward', '', '93.00'],
    ['Cheque Dishonour Charges (INR)', '', '0.00'],
    [`INTEREST @ ${interestRate}% on the Principal Amount`, '', '54.00']
  ];
  
  autoTable(doc, {
    startY: currentBillEndY,
    margin: { left: 10, right: 10 },
    body: additionalCharges,
    theme: 'grid',
    bodyStyles: {
      fontSize: 7,
      textColor: [0, 0, 0],
      minCellHeight: 5
    },
    columnStyles: {
      0: { cellWidth: 90, halign: 'left' },
      1: { cellWidth: 50, halign: 'center' },
      2: { cellWidth: 30, halign: 'right' }
    },
    styles: {
      lineColor: [0, 0, 0],
      lineWidth: 0.3
    }
  });
  const additionalEndY = (doc as any).lastAutoTable.finalY;

  // Calculate total amount (bill amount + additional charges)
  // Replace the hardcoded values with actual calculations as needed
  const previousOutstanding = 2612.00;
  const interestBroughtForward = 93.00;
  const chequeDishonourCharges = 0.00;
  const interestOnPrincipal = 54.00;
  const totalAmount = bill.amount + previousOutstanding + interestBroughtForward + chequeDishonourCharges + interestOnPrincipal;

  // Payable amount
  autoTable(doc, {
    startY: additionalEndY,
    margin: { left: 10, right: 10 },
    body: [['Payable Amount (INR)', '', totalAmount.toFixed(2)]],
    theme: 'grid',
    bodyStyles: {
      fontSize: 10,
      fontStyle: 'bold',
      fillColor: [220, 220, 220]
    },
    columnStyles: {
      0: { cellWidth: 90, halign: 'left' },
      1: { cellWidth: 50, halign: 'center' },
      2: { cellWidth: 30, halign: 'right' }
    },
    styles: {
      lineColor: [0, 0, 0],
      lineWidth: 0.3
    }
  });
  let finalY = (doc as any).lastAutoTable.finalY + 6;

  // Amount in words
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text('Amount in words : Three Thousand Three Hundred Seventy Nine Rupees Only', 13, finalY);

  finalY += 6;

  // Notes section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('NOTE:', 13, finalY);
  
  const bankName = primaryBankAccount?.bank_name || 'THE THANE DISTRICT CENTRAL CO-OP. BANK LTD. VASAI ROAD (W) BRANCH';
  const accountNumber = primaryBankAccount?.account_number || '000010100090361';
  const ifscCode = primaryBankAccount?.ifsc_code || 'TDCC0000001';

  // Notes with bold dynamic values (as before)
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

  doc.setFontSize(7);
  let notesY = finalY;
  notes.forEach((noteObj) => {
    notesY += 4.5;
    if (noteObj.bold) {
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

  // Receipt section (directly after notes, no new page)
  finalY += 8;
  doc.setDrawColor(...borderColor);
  doc.rect(10, finalY, 190, 10);
  doc.setFillColor(240, 240, 240);
  doc.rect(10, finalY, 190, 10, 'F');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('RECEIPT', 105, finalY + 7, { align: 'center' });

  finalY += 13;
  doc.setFontSize(8);
  doc.text(`Receipt No : ${bill.bill_number}`, 13, finalY);
  doc.text(societyInfo.name.toUpperCase(), 105, finalY, { align: 'center' });

  finalY += 5;
  doc.setFontSize(7);
  doc.text(`Registration No : ${bill.society_id}`, 105, finalY, { align: 'center' });
  finalY += 4;
  doc.text(societyInfo.address, 105, finalY, { align: 'center' });

  finalY += 7;
  doc.text(`Received with thanks from ${memberInfo?.member_type === 'tenant' 
    ? `Shri. ${memberInfo.tenant_name || 'N/A'}` 
    : `Shri. ${memberInfo?.owner_name || 'N/A'}`}`, 13, finalY);
  doc.text(`Flat No: ${flatDisplay}`, 13, finalY + 5);
  doc.text('Previous Payment Details', 130, finalY + 5);

  // Payment details table (smaller font, smaller cell height)
  autoTable(doc, {
    startY: finalY + 8,
    margin: { left: 13, right: 10 },
    head: [['Cheque Number', 'Date', 'Voucher Type', 'Amount']],
    body: [['', '', '', '']],
    theme: 'grid',
    headStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontSize: 7,
      fontStyle: 'bold'
    },
    bodyStyles: {
      fontSize: 7,
      minCellHeight: 5
    },
    columnStyles: {
      0: { cellWidth: 40 },
      1: { cellWidth: 40 },
      2: { cellWidth: 40 },
      3: { cellWidth: 40 }
    },
    styles: {
      lineColor: [0, 0, 0],
      lineWidth: 0.3
    }
  });

  return doc;
};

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
