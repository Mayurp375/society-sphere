
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';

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
}

interface MemberInfo {
  flat_number: string;
  wing_building_no?: string;
  owner_name?: string;
  tenant_name?: string;
  member_type?: string;
}

export const generateMaintenanceBillPDF = (
  bill: MaintenanceBill,
  societyInfo: SocietyInfo,
  memberInfo?: MemberInfo
) => {
  const doc = new jsPDF();
  
  // Set up colors as RGB tuples
  const primaryColor: [number, number, number] = [41, 128, 185]; // Blue
  const secondaryColor: [number, number, number] = [52, 73, 94]; // Dark gray
  
  // Header
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, 210, 30, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('MAINTENANCE BILL', 105, 20, { align: 'center' });
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  
  // Society Information
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(societyInfo.name, 20, 45);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(societyInfo.address, 20, 52);
  
  // Bill Information Box
  doc.setDrawColor(...secondaryColor);
  doc.setLineWidth(0.5);
  doc.rect(20, 60, 170, 35);
  
  // Bill details in two columns
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  
  // Left column
  doc.text('Bill Number:', 25, 70);
  doc.text('Bill Date:', 25, 77);
  doc.text('Due Date:', 25, 84);
  doc.text('Status:', 25, 91);
  
  // Right column values
  doc.setFont('helvetica', 'normal');
  doc.text(bill.bill_number, 60, 70);
  doc.text(format(new Date(bill.bill_date), 'dd/MM/yyyy'), 60, 77);
  doc.text(format(new Date(bill.due_date), 'dd/MM/yyyy'), 60, 84);
  doc.text(bill.status.toUpperCase(), 60, 91);
  
  // Member information (if applicable)
  if (memberInfo && bill.flat_number) {
    doc.setFont('helvetica', 'bold');
    doc.text('Flat Number:', 110, 70);
    doc.text('Member Type:', 110, 77);
    doc.text('Owner/Tenant:', 110, 84);
    
    doc.setFont('helvetica', 'normal');
    const flatDisplay = memberInfo.wing_building_no 
      ? `${memberInfo.wing_building_no}-${memberInfo.flat_number}`
      : memberInfo.flat_number;
    doc.text(flatDisplay, 145, 70);
    doc.text(memberInfo.member_type || 'N/A', 145, 77);
    const ownerTenant = memberInfo.member_type === 'tenant' 
      ? memberInfo.tenant_name || 'N/A'
      : memberInfo.owner_name || 'N/A';
    doc.text(ownerTenant, 145, 84);
  }
  
  // Bill Details Table
  let yPosition = 110;
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Bill Details', 20, yPosition);
  
  yPosition += 10;
  
  // Create table data
  const tableData = [];
  
  // Add main bill item
  tableData.push([
    '1',
    bill.category || 'Maintenance Charge',
    bill.particulars || bill.description || 'Maintenance Services',
    '1',
    `₹${bill.amount.toFixed(2)}`,
    `₹${bill.amount.toFixed(2)}`
  ]);
  
  // Create table
  (doc as any).autoTable({
    startY: yPosition,
    head: [['S.No', 'Category', 'Particulars', 'Qty', 'Rate', 'Amount']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
      fontSize: 10,
      fontStyle: 'bold'
    },
    bodyStyles: {
      fontSize: 9
    },
    columnStyles: {
      0: { cellWidth: 15, halign: 'center' },
      1: { cellWidth: 35 },
      2: { cellWidth: 50 },
      3: { cellWidth: 15, halign: 'center' },
      4: { cellWidth: 25, halign: 'right' },
      5: { cellWidth: 25, halign: 'right' }
    }
  });
  
  // Total section
  const finalY = (doc as any).lastAutoTable.finalY + 10;
  
  doc.setDrawColor(...secondaryColor);
  doc.rect(140, finalY, 50, 20);
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Total Amount:', 145, finalY + 8);
  doc.text(`₹${bill.amount.toFixed(2)}`, 145, finalY + 15);
  
  // Footer
  const footerY = finalY + 40;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Thank you for your payment!', 20, footerY);
  doc.text(`Generated on: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 20, footerY + 5);
  
  // Payment instructions
  doc.text('Please pay before the due date to avoid late fees.', 20, footerY + 15);
  
  return doc;
};

export const openBillPDF = async (
  bill: MaintenanceBill,
  societyInfo: SocietyInfo,
  memberInfo?: MemberInfo
) => {
  const pdf = generateMaintenanceBillPDF(bill, societyInfo, memberInfo);
  const pdfBlob = pdf.output('blob');
  const pdfUrl = URL.createObjectURL(pdfBlob);
  window.open(pdfUrl, '_blank');
};
