import React, { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { IndianRupee, Pencil, Trash2 } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { financeService } from '@/services/financeService';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { formatDate } from '@/lib/utils';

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
  'Amount': number;
  'Payment Method': string;
  'Reference': string;
  'Collection Date': string;
}

const CollectionReport = ({ societyId, startDate, endDate, refreshKey = 0 }: CollectionReportProps) => {
  const { isAuthenticated } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [collections, setCollections] = useState<CollectionRecord[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<CollectionRecord | null>(null);
  const [editFields, setEditFields] = useState<{ description: string; amount: number; payment_method: string; reference: string }>({
    description: '',
    amount: 0,
    payment_method: '',
    reference: '',
  });
  const [editLoading, setEditLoading] = useState(false);
  const [refreshCollection, setRefreshCollection] = useState(0);
  const [societyInfo, setSocietyInfo] = useState<{ name: string; address: string } | null>(null);

  // Use React Query to fetch the collection data
  const { data: collectionData, isLoading: queryLoading, error } = useQuery({
    queryKey: ['collections', societyId, startDate, endDate, refreshKey, isAuthenticated, refreshCollection],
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

  // Fetch society info for CSV header
  useEffect(() => {
    const fetchSocietyInfo = async () => {
      if (!societyId) {
        setSocietyInfo(null);
        return;
      }
      const { data, error } = await supabase
        .from('societies')
        .select('name, address')
        .eq('id', societyId)
        .single();
      if (!error && data) {
        setSocietyInfo({ name: data.name || '', address: data.address || '' });
      } else {
        setSocietyInfo(null);
      }
    };
    fetchSocietyInfo();
  }, [societyId]);

  // Prepare data for CSV export with custom header
  const prepareExportData = () => {
    // Header rows
    const rows: any[] = [];
    // Title row (A1)
    rows.push([
      'Collection Report', '', '', '', '', '', '', '', ''
    ]);
    // Society name (A2)
    rows.push([
      societyInfo?.name || '', '', '', '', '', '', 'Month:', getMonthName(startDate), ''
    ]);
    // Address (A3)
    rows.push([
      societyInfo?.address || '', '', '', '', '', '', 'Exported Date:', formatDate(new Date().toLocaleDateString()) , ''
    ]);
    // Empty row
    rows.push(['', '', '', '', '', '', '', '', '']);
    // Column headers
    rows.push([
      'S.NO.',
      'Flat Number',
      'Member Name',
      'Collection Type',
      'Description',
      'Amount',
      'Payment Method',
      'Reference',
      'Collection Date'
    ]);
    // Data rows
    collections.forEach(item => {
      rows.push([
        item.serial,
        item.flat_number,
        item.member_name,
        item.collection_type,
        item.description,
        item.amount,
        item.payment_method,
        item.reference,
        item.collection_date
      ]);
    });
    return rows;
  };

  // Helper to get month name from startDate
  function getMonthName(dateStr?: string) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  }

  const handleEdit = (record: CollectionRecord) => {
    setEditRecord(record);
    setEditFields({
      description: record.description,
      amount: record.amount,
      payment_method: record.payment_method,
      reference: record.reference,
    });
    setEditModalOpen(true);
  };

  const handleEditFieldChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditFields((prev) => ({
      ...prev,
      [name]: name === 'amount' ? Number(value) : value,
    }));
  };

  const handleEditSave = async () => {
    if (!editRecord) return;
    setEditLoading(true);
    try {
      // Update collection_report row
      await financeService.updateCollection(editRecord, editFields);
      // Update local state
      setCollections((prev) =>
        prev.map((item) =>
          item.serial === editRecord.serial
            ? {
                ...item,
                description: editFields.description,
                amount: editFields.amount,
                payment_method: editFields.payment_method,
                reference: editFields.reference,
              }
            : item
        )
      );
      setEditModalOpen(false);
      setEditRecord(null);
      setRefreshCollection((prev) => prev + 1); // Trigger refetch to refresh total
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to update collection",
      });
      console.error(error);
    } finally {
      setEditLoading(false);
    }
  };

  const handleEditCancel = () => {
    setEditModalOpen(false);
    setEditRecord(null);
  };

  const handleDelete = async () => {
    if (!editRecord) return;
    const confirmed = window.confirm('Are you sure you want to delete this collection?');
    if (!confirmed) return;
    try {
      await financeService.deleteCollection({
        societyId: editRecord.society_id,
        reference: editRecord.reference,
      });
      setCollections((prev) => prev.filter(item => item.serial !== editRecord.serial));
      setEditModalOpen(false);
      setEditRecord(null);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to delete collection",
      });
      console.error(error);
    }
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
          data={prepareExportData()}
          filename="collection_report"
          buttonText="Export Report"
          onBeforeExport={prepareExportData}
          disabled={isLoading || collections.length === 0}
          // isRaw prop removed as it is not defined in CsvExporterProps
          // Removed unsupported merges property
        />
      </div>
      
      {editModalOpen && editRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md relative">
            <h2 className="text-lg font-semibold mb-4 flex items-center justify-between">
              Edit Collection
              <button
                className="ml-2 text-red-600 hover:text-red-800"
                onClick={handleDelete}
                title="Delete Collection"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </h2>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Description</label>
              <input
                type="text"
                name="description"
                value={editFields.description}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
              />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Amount</label>
              <input
                type="number"
                name="amount"
                value={editFields.amount}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
                min={0}
              />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Payment Method</label>
              <input
                type="text"
                name="payment_method"
                value={editFields.payment_method}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Reference</label>
              <input
                type="text"
                name="reference"
                value={editFields.reference}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                className="px-4 py-1 rounded bg-gray-200 hover:bg-gray-300"
                onClick={handleEditCancel}
                disabled={editLoading}
              >
                Cancel
              </button>
              <button
                className="px-4 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                onClick={handleEditSave}
                disabled={editLoading}
              >
                {editLoading ? 'Saving...' : 'Save'}
              </button>
            </div>
            <button
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
              onClick={handleEditCancel}
              aria-label="Close"
            >
              ×
            </button>
          </div>
        </div>
      )}
      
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
                  <TableHead className="text-center">Action</TableHead>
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
                    <TableCell className="text-center">
                      <button
                        className="inline-flex items-center justify-center p-2 rounded hover:bg-blue-100"
                        onClick={() => handleEdit(item)}
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4 text-blue-600" />
                      </button>
                    </TableCell>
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
