
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { IndianRupee } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { financeService } from '@/services/financeService';
import { toast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';

interface CollectionReportProps {
  societyId: string;
  startDate?: string;
  endDate?: string;
  refreshKey?: number;
}

interface CollectionRecord {
  id: string;
  date: string;
  amount: number;
  flatNumber: string;
  memberName: string;
  description: string;
  paymentMethod: string;
  referenceNumber?: string;
}

// Define the export data format that matches what we're actually returning
interface ExportDataFormat {
  'S.NO.': number;
  'NAME OF THE MEMBER': string;
  'Bldg': string;
  'Wing': string;
  'Flat no. / Shop no.': string;
  'Transaction Type': string;
  'Cheque No. / Reference No.': string;
  'Cheque / Transaction Date': string;
  'Members Bank Name': string;
  'Amount Received': number;
  'Deposited in Society Bank Name': string;
  'Clearing / reconcile Date': string;
  'Comment': string;
  'Bank Comment': string;
}

const CollectionReport = ({ societyId, startDate, endDate, refreshKey = 0 }: CollectionReportProps) => {
  // Use React Query for fetching collection details
  const { 
    data: collections = [],
    isLoading,
    error
  } = useQuery({
    queryKey: ['collections', societyId, startDate, endDate, refreshKey],
    queryFn: async () => {
      if (!societyId || !startDate || !endDate) return [];
      try {
        const data = await financeService.getCollectionDetails(
          societyId,
          startDate,
          endDate
        );
        
        return data;
      } catch (error) {
        console.error('Error fetching collections:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load collection details",
        });
        throw error;
      }
    },
    enabled: !!(societyId && startDate && endDate)
  });

  // Show error if any
  React.useEffect(() => {
    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load collection details",
      });
    }
  }, [error]);
  
  // Prepare data for CSV export
  const prepareExportData = (): ExportDataFormat[] => {
    return collections.map((item, index) => ({
      'S.NO.': index + 1,
      'NAME OF THE MEMBER': item.memberName || 'N/A',
      'Bldg': '',
      'Wing': '',
      'Flat no. / Shop no.': item.flatNumber || 'N/A',
      'Transaction Type': item.paymentMethod || 'Cash',
      'Cheque No. / Reference No.': item.referenceNumber || '',
      'Cheque / Transaction Date': item.date,
      'Members Bank Name': '',
      'Amount Received': item.amount,
      'Deposited in Society Bank Name': '',
      'Clearing / reconcile Date': '',
      'Comment': item.description || '',
      'Bank Comment': ''
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <CsvExporter
          data={collections}
          filename="collection_report"
          buttonText="Export Report"
          onBeforeExport={prepareExportData}
          disabled={isLoading || collections.length === 0}
        />
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-40">
          <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      ) : collections.length === 0 ? (
        <div className="text-center p-8 text-muted-foreground">
          No collection data available for the selected period.
        </div>
      ) : (
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>S.No</TableHead>
                <TableHead>Member Name</TableHead>
                <TableHead>Flat No</TableHead>
                <TableHead>Transaction Type</TableHead>
                <TableHead>Reference No</TableHead>
                <TableHead>Transaction Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {collections.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{item.memberName || 'N/A'}</TableCell>
                  <TableCell>{item.flatNumber || 'N/A'}</TableCell>
                  <TableCell>{item.paymentMethod}</TableCell>
                  <TableCell>{item.referenceNumber}</TableCell>
                  <TableCell>{item.date}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end">
                      <IndianRupee className="h-4 w-4 mr-1" />
                      {item.amount.toFixed(2)}
                    </div>
                  </TableCell>
                  <TableCell>{item.description}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default CollectionReport;
