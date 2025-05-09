
import React, { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { IndianRupee } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { financeService } from '@/services/financeService';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

interface CollectionReportProps {
  societyId: string;
  startDate?: string;
  endDate?: string;
  refreshKey?: number; 
}

interface CollectionRecord {
  serial: number;
  flat_number: string;
  member_name: string;
  collection_type: string;
  description: string;
  amount: number;
  payment_method: string;
  reference: string;
  collection_date: string;
  society_id: string;
  created_at: string;
}

// Define the export data format that matches what we're actually returning
interface ExportDataFormat {
  'S.NO.': number;
  'Flat Number': string;
  'Member Name': string;
  'Collection Type': string;
  'Description': string;
  'Amount (₹)': number;
  'Payment Method': string;
  'Reference': string;
  'Collection Date': string;
  'Created At': string;
}

const CollectionReport = ({ societyId, startDate, endDate, refreshKey = 0 }: CollectionReportProps) => {
  const { isAuthenticated } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [collections, setCollections] = useState<CollectionRecord[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);

  // Use React Query to fetch the collection data
  const { data: collectionData, isLoading: queryLoading, error } = useQuery({
    queryKey: ['collections', societyId, startDate, endDate, refreshKey, isAuthenticated],
    queryFn: async () => {
      if (!societyId || !startDate || !endDate || !isAuthenticated) return { data: [], totalAmount: 0, count: 0 };
      
      try {
        console.log(`Fetching collections for society: ${societyId}, from ${startDate} to ${endDate}`);
        const result = await financeService.getCollectionDetails(
          societyId,
          startDate || '',
          endDate || ''
        );
        
        console.log('Collection data received:', result);
        return result;
      } catch (err) {
        console.error('Error fetching collection details:', err);
        throw err;
      }
    },
    enabled: !!(societyId && startDate && endDate && isAuthenticated)
  });

  // Update collections state when query data is available
  useEffect(() => {
    if (collectionData) {
      const formattedCollections: CollectionRecord[] = (collectionData.data || []).map((item: any, index: number) => ({
        serial: index + 1,
        flat_number: item.flat_number || '',
        member_name: item.member_name || '',
        collection_type: item.collection_type || '',
        description: item.description || '',
        amount: item.amount || 0,
        payment_method: item.payment_method || '',
        reference: item.reference || '',
        collection_date: item.collection_date || '',
        society_id: item.society_id || '',
        created_at: item.created_at || '',
      }));

      setCollections(formattedCollections);
      setTotalAmount(collectionData.totalAmount || 0);
      setIsLoading(false);
    } else {
      setIsLoading(queryLoading);
    }
  }, [collectionData, queryLoading]);

  // If there's an error, log it and show toast
  useEffect(() => {
    if (error) {
      console.error('Error in collection report query:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load collection details",
      });
    }
  }, [error]);

  // Prepare data for CSV export
  const prepareExportData = (): ExportDataFormat[] => {
    return collections.map(item => ({
      'S.NO.': item.serial,
      'Flat Number': item.flat_number,
      'Member Name': item.member_name,
      'Collection Type': item.collection_type,
      'Description': item.description,
      'Amount (₹)': item.amount,
      'Payment Method': item.payment_method,
      'Reference': item.reference,
      'Collection Date': item.collection_date,
      'Created At': item.created_at,
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-medium">Total Collection: <span className="text-green-500 font-bold flex items-center">
            <IndianRupee className="h-4 w-4 mr-1" />{totalAmount.toFixed(2)}
          </span></h3>
        </div>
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
      ) : (
        <div className="border rounded-md overflow-x-auto">
          {!isAuthenticated ? (
            <div className="text-center p-8 text-muted-foreground">
              Please log in to view collection data.
            </div>
          ) : collections.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No collection data available for the selected period.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>S.No</TableHead>
                  <TableHead>Flat Number</TableHead>
                  <TableHead>Member Name</TableHead>
                  <TableHead>Collection Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount (₹)</TableHead>
                  <TableHead>Payment Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Collection Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {collections.map((item) => (
                  <TableRow key={item.serial}>
                    <TableCell>{item.serial}</TableCell>
                    <TableCell>{item.flat_number}</TableCell>
                    <TableCell>{item.member_name}</TableCell>
                    <TableCell>{item.collection_type}</TableCell>
                    <TableCell>{item.description}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end">
                        <IndianRupee className="h-4 w-4 mr-1" />
                        {item.amount.toFixed(2)}
                      </div>
                    </TableCell>
                    <TableCell>{item.payment_method}</TableCell>
                    <TableCell>{item.reference}</TableCell>
                    <TableCell>{item.collection_date}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      )}
    </div>
  );
};

export default CollectionReport;
