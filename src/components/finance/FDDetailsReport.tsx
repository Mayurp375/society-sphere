import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { IndianRupee } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { differenceInDays } from 'date-fns';

interface FDDetailsReportProps {
  societyId: string;
  startDate?: string;
  endDate?: string;
  refreshKey?: number; // Added refreshKey prop
}

interface FDRecord {
  id: string;
  serial: number;
  bank_name: string;
  receipt_number: string;
  amount: number;
  source_of_funds: string;
  fd_date: string;
  maturity_date: string;
  days_left: number;
  comment?: string;
}

// Define the export format interface
interface ExportDataFormat {
  'Sr. No.': number;
  'BANK NAME': string;
  'FD / RECEIPT NO.': string;
  'AMOUNT': number;
  'Source of Funds': string;
  'FD DATE': string;
  'FD MATURITY DATE': string;
  'Todays date': string;
  'No of days left for maturity': number;
  'COMMENT IF ANY': string;
}

const FDDetailsReport = ({ societyId, startDate, endDate, refreshKey = 0 }: FDDetailsReportProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [fdDetails, setFdDetails] = useState<FDRecord[]>([]);

  useEffect(() => {
    if (!societyId) return;
    
    const fetchFDDetails = async () => {
      setIsLoading(true);
      try {
        // In a real application, you would fetch from a fixed_deposits table
        // Since we don't have this table yet, we'll use dummy data
        // This should be replaced with actual database calls
        
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Sample data - in production, this would come from the database
        const dummyData = [
          {
            id: '1',
            bank_name: 'State Bank of India',
            receipt_number: 'FD12345678',
            amount: 500000,
            source_of_funds: 'Maintenance Collection',
            fd_date: '2024-01-15',
            maturity_date: '2025-01-15',
            comment: 'Annual renewal'
          },
          {
            id: '2',
            bank_name: 'HDFC Bank',
            receipt_number: 'HD87654321',
            amount: 250000,
            source_of_funds: 'Emergency Fund',
            fd_date: '2024-03-10',
            maturity_date: '2024-09-10',
            comment: 'Short-term deposit'
          },
          {
            id: '3',
            bank_name: 'Bank of Baroda',
            receipt_number: 'BOB2023001',
            amount: 750000,
            source_of_funds: 'Sinking Fund',
            fd_date: '2023-11-05',
            maturity_date: '2025-11-05',
            comment: 'Long-term investment'
          }
        ];
        
        // Calculate days left for maturity
        const today = new Date();
        const formattedFDs: FDRecord[] = dummyData.map((fd, index) => {
          const maturityDate = new Date(fd.maturity_date);
          const daysLeft = differenceInDays(maturityDate, today);
          
          return {
            ...fd,
            serial: index + 1,
            days_left: daysLeft > 0 ? daysLeft : 0,
            fd_date: new Date(fd.fd_date).toLocaleDateString(),
            maturity_date: new Date(fd.maturity_date).toLocaleDateString()
          };
        });
        
        setFdDetails(formattedFDs);
      } catch (error) {
        console.error('Error fetching FD details:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchFDDetails();
  }, [societyId, startDate, endDate, refreshKey]); // Added refreshKey dependency
  
  // Prepare data for CSV export - updated with correct typing
  const prepareExportData = (): ExportDataFormat[] => {
    const today = new Date().toLocaleDateString();
    
    return fdDetails.map(fd => ({
      'Sr. No.': fd.serial,
      'BANK NAME': fd.bank_name,
      'FD / RECEIPT NO.': fd.receipt_number,
      'AMOUNT': fd.amount,
      'Source of Funds': fd.source_of_funds,
      'FD DATE': fd.fd_date,
      'FD MATURITY DATE': fd.maturity_date,
      'Todays date': today,
      'No of days left for maturity': fd.days_left,
      'COMMENT IF ANY': fd.comment || ''
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <CsvExporter
          data={fdDetails}
          filename="fd_details_report"
          buttonText="Export Report"
          onBeforeExport={prepareExportData}
          disabled={isLoading || fdDetails.length === 0}
        />
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-40">
          <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      ) : fdDetails.length === 0 ? (
        <div className="text-center p-8 text-muted-foreground">
          No FD details available for the selected period.
        </div>
      ) : (
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sr. No</TableHead>
                <TableHead>Bank Name</TableHead>
                <TableHead>FD/Receipt No</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Source of Funds</TableHead>
                <TableHead>FD Date</TableHead>
                <TableHead>Maturity Date</TableHead>
                <TableHead className="text-right">Days Left</TableHead>
                <TableHead>Comment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fdDetails.map((fd) => (
                <TableRow key={fd.id}>
                  <TableCell>{fd.serial}</TableCell>
                  <TableCell>{fd.bank_name}</TableCell>
                  <TableCell>{fd.receipt_number}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end">
                      <IndianRupee className="h-4 w-4 mr-1" />
                      {fd.amount.toFixed(2)}
                    </div>
                  </TableCell>
                  <TableCell>{fd.source_of_funds}</TableCell>
                  <TableCell>{fd.fd_date}</TableCell>
                  <TableCell>{fd.maturity_date}</TableCell>
                  <TableCell className="text-right">{fd.days_left}</TableCell>
                  <TableCell>{fd.comment}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default FDDetailsReport;
