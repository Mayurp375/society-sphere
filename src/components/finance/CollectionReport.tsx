
import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { IndianRupee } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { format } from 'date-fns';
import { financeService } from '@/services/financeService';
import { useQuery } from '@tanstack/react-query';

interface CollectionReportProps {
  societyId: string;
  startDate?: string;
  endDate?: string;
  refreshKey?: number; 
}

interface CollectionRecord {
  serial: number;
  member_name: string;
  building?: string;
  wing?: string;
  flat_number: string;
  payment_method: string;
  reference_number?: string;
  transaction_date: string;
  bank_name?: string;
  amount: number;
  society_bank?: string;
  clearing_date?: string;
  comment?: string;
  bank_comment?: string;
  transaction_id: string;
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
  const [isLoading, setIsLoading] = useState(true);
  const [collections, setCollections] = useState<CollectionRecord[]>([]);

  // Use React Query to fetch the collection data
  const { data: collectionData, isLoading: queryLoading, error } = useQuery({
    queryKey: ['collections', societyId, startDate, endDate, refreshKey],
    queryFn: async () => {
      if (!societyId) return [];
      
      try {
        console.log(`Fetching collections for society: ${societyId}, from ${startDate} to ${endDate}`);
        const data = await financeService.getCollectionDetails(
          societyId,
          startDate || '',
          endDate || ''
        );
        
        console.log('Collection data received:', data);
        return data;
      } catch (err) {
        console.error('Error fetching collection details:', err);
        throw err;
      }
    },
    enabled: !!societyId
  });

  // Update collections state when query data is available
  useEffect(() => {
    if (collectionData) {
      const formattedCollections: CollectionRecord[] = collectionData.map((item: any, index: number) => ({
        serial: index + 1,
        member_name: item.memberName || 'Unknown',
        flat_number: item.flatNumber || 'N/A',
        payment_method: item.paymentMethod || 'Cash',
        reference_number: item.referenceNumber || '',
        transaction_date: item.date ? new Date(item.date).toLocaleDateString() : 'N/A',
        amount: item.amount || 0,
        building: '',
        wing: '',
        bank_name: '',
        society_bank: '',
        clearing_date: '',
        comment: item.description || '',
        bank_comment: '',
        transaction_id: item.id ? item.id.toString() : `collection-${index}`,
      }));

      setCollections(formattedCollections);
      setIsLoading(false);
    } else {
      setIsLoading(queryLoading);
    }
  }, [collectionData, queryLoading]);

  // If there's an error, log it
  useEffect(() => {
    if (error) {
      console.error('Error in collection report query:', error);
    }
  }, [error]);

  // Prepare data for CSV export
  const prepareExportData = (): ExportDataFormat[] => {
    return collections.map(item => ({
      'S.NO.': item.serial,
      'NAME OF THE MEMBER': item.member_name,
      'Bldg': item.building || '',
      'Wing': item.wing || '',
      'Flat no. / Shop no.': item.flat_number,
      'Transaction Type': item.payment_method,
      'Cheque No. / Reference No.': item.reference_number || '',
      'Cheque / Transaction Date': item.transaction_date,
      'Members Bank Name': item.bank_name || '',
      'Amount Received': item.amount,
      'Deposited in Society Bank Name': item.society_bank || '',
      'Clearing / reconcile Date': item.clearing_date || '',
      'Comment': item.comment || '',
      'Bank Comment': item.bank_comment || ''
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
                <TableHead>Bldg</TableHead>
                <TableHead>Wing</TableHead>
                <TableHead>Flat No</TableHead>
                <TableHead>Transaction Type</TableHead>
                <TableHead>Reference No</TableHead>
                <TableHead>Transaction Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Comment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {collections.map((item) => (
                <TableRow key={item.transaction_id}>
                  <TableCell>{item.serial}</TableCell>
                  <TableCell>{item.member_name}</TableCell>
                  <TableCell>{item.building}</TableCell>
                  <TableCell>{item.wing}</TableCell>
                  <TableCell>{item.flat_number}</TableCell>
                  <TableCell>{item.payment_method}</TableCell>
                  <TableCell>{item.reference_number}</TableCell>
                  <TableCell>{item.transaction_date}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end">
                      <IndianRupee className="h-4 w-4 mr-1" />
                      {item.amount.toFixed(2)}
                    </div>
                  </TableCell>
                  <TableCell>{item.comment}</TableCell>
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
