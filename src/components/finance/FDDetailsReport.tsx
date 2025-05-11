import { useEffect, useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { IndianRupee, Pencil, Trash2 } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { financeService } from '@/services/financeService';
import { toast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { calculateDaysLeft } from "@/lib/utils";
import { supabase } from '@/integrations/supabase/client';

interface FDDetailsReportProps {
  societyId: string;
  startDate?: string;
  endDate?: string;
  refreshKey?: number;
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
  interest_rate: number;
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
  'INTEREST RATE': number;
  'Todays date': string;
  'No of days left for maturity': number;
  'COMMENT IF ANY': string;
}

const FDDetailsReport = ({ societyId, startDate, endDate, refreshKey = 0 }: FDDetailsReportProps) => {
  const { isAuthenticated } = useAuth();

  // Edit modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editFD, setEditFD] = useState<any>(null);
  const [editFields, setEditFields] = useState<{ bank_name: string; reference_number: string; amount: number; source_of_funds: string; fd_date: string; interest_rate: number; maturity_date: string; comments: string }>({
    bank_name: '',
    reference_number: '',
    amount: 0,
    source_of_funds: '',
    fd_date: '',
    interest_rate: 0,
    maturity_date: '',
    comments: '',
  });
  const [editLoading, setEditLoading] = useState(false);
  const [refreshFd, setRefreshFd] = useState(0);
  const [societyInfo, setSocietyInfo] = useState<{ name: string; address: string } | null>(null);

  // Use React Query for fetching FD details
  const {
    data: fdDetails = [],
    isLoading,
    error
  } = useQuery({
    queryKey: ['fdDetails', societyId, startDate, endDate, refreshKey, isAuthenticated, refreshFd],
    queryFn: async () => {
      if (!societyId || !startDate || !endDate || !isAuthenticated) return [];
      try {
        console.log(`Fetching FD details for society: ${societyId}, from ${startDate} to ${endDate}`);
        const data = await financeService.getFDDetails(
          societyId,
          startDate,
          endDate
        );

        console.log('FD details received:', data);
        return data;
      } catch (error) {
        console.error('Error fetching FD details:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load FD details",
        });
        throw error;
      }
    },
    enabled: !!(societyId && startDate && endDate && isAuthenticated)
  });

  // Show error if any
  useEffect(() => {
    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load FD details",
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

  // Helper to get month name from startDate
  function getMonthName(dateStr?: string) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  }

  // Helper to format date as DD-MMM-YYYY
  function formatDate(dateStr: string) {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString();
    } catch {
      return dateStr;
    }
  }

  // Prepare data for CSV export with custom header
  const prepareExportData = () => {
    // Header rows
    const rows: any[] = [];
    // Title row (A1)
    rows.push([
      'FD Details Report', '', '', '', '', '', '', '', '', ''
    ]);
    // Society name (A2)
    rows.push([
      societyInfo?.name || '', '', '', '', '', '', 'Month:', getMonthName(startDate), '', ''
    ]);
    // Address (A3)
    rows.push([
      societyInfo?.address || '', '', '', '', '', '', 'Exported Date:', formatDate(new Date().toLocaleDateString()), '', ''
    ]);
    // Empty row
    rows.push(['', '', '', '', '', '', '', '', '', '']);
    // Column headers
    rows.push([
      'Sr. No.',
      'BANK NAME',
      'FD / RECEIPT NO.',
      'AMOUNT',
      'Source of Funds',
      'FD DATE',
      'FD MATURITY DATE',
      'INTEREST RATE',
      'Todays date',
      'No of days left for maturity',
      'COMMENT IF ANY'
    ]);
    // Data rows
    fdDetails.forEach((fd, idx) => {
      rows.push([
        idx + 1,
        fd.bank_name,
        fd.reference_number,
        fd.amount,
        fd.source_of_funds,
        fd.fd_date,
        fd.maturity_date,
        fd.interest_rate,
        formatDate(new Date().toLocaleDateString()),
        calculateDaysLeft(fd.maturity_date),
        fd.comments || ''
      ]);
    });
    return rows;
  };

  const totalFDAmount = fdDetails.reduce((sum, fd) => sum + fd.amount, 0);

  // Edit handlers
  const handleEdit = (fd: any) => {
    setEditFD(fd);
    setEditFields({
      bank_name: fd.bank_name,
      reference_number: fd.reference_number,
      amount: fd.amount,
      source_of_funds: fd.source_of_funds,
      fd_date: fd.fd_date,
      interest_rate: fd.interest_rate,
      maturity_date: fd.maturity_date,
      comments: fd.comments || '',
    });
    setEditModalOpen(true);
  };

  const handleEditFieldChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditFields((prev) => ({
      ...prev,
      [name]: name === 'amount' || name === 'interest_rate' ? Number(value) : value,
    }));
  };

  const handleEditSave = async () => {
    if (!editFD) return;
    setEditLoading(true);
    try {
      await financeService.updateFD(editFD, editFields);
      setEditModalOpen(false);
      setEditFD(null);
      setRefreshFd((prev) => prev + 1); // Trigger refetch to refresh total
      toast({ title: "FD updated successfully" });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to update FD",
      });
      console.error(error);
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!editFD) return;
    const confirmed = window.confirm('Are you sure you want to delete this FD?');
    if (!confirmed) return;
    try {
      await financeService.deleteFD(editFD);
      setEditModalOpen(false);
      setEditFD(null);
      setRefreshFd((prev) => prev + 1); // Trigger refetch to refresh total
      toast({ title: "FD deleted successfully" });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to delete FD",
      });
      console.error(error);
    }
  };

  const handleEditCancel = () => {
    setEditModalOpen(false);
    setEditFD(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-medium">Total Fixed Deposits: <span className="text-blue-500 font-bold flex items-center">
            <IndianRupee className="h-4 w-4 mr-1" />{totalFDAmount.toFixed(2)}
          </span></h3>
        </div>
        <CsvExporter
          data={prepareExportData()}
          filename="fd_details_report"
          buttonText="Export Report"
          onBeforeExport={prepareExportData}
          disabled={isLoading || fdDetails.length === 0}
        />
      </div>

      {editModalOpen && editFD && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md relative">
            <h2 className="text-lg font-semibold mb-4 flex items-center justify-between">
              Edit FD
              <button
                className="ml-2 text-red-600 hover:text-red-800"
                onClick={handleDelete}
                title="Delete FD"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </h2>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Bank Name</label>
              <input
                type="text"
                name="bank_name"
                value={editFields.bank_name}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
              />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">FD/Receipt No</label>
              <input
                type="text"
                name="reference_number"
                value={editFields.reference_number}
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
              <label className="block text-sm font-medium mb-1">Source of Funds</label>
              <input
                type="text"
                name="source_of_funds"
                value={editFields.source_of_funds}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
              />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">FD Date</label>
              <input
                type="date"
                name="fd_date"
                value={editFields.fd_date}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
              />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Interest Rate (%)</label>
              <input
                type="number"
                name="interest_rate"
                value={editFields.interest_rate}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
                min={0}
              />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Maturity Date</label>
              <input
                type="date"
                name="maturity_date"
                value={editFields.maturity_date}
                onChange={handleEditFieldChange}
                className="w-full border rounded px-2 py-1"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Comments</label>
              <textarea
                name="comments"
                value={editFields.comments}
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
      ) : fdDetails.length === 0 ? (
        <div className="text-center p-8 text-muted-foreground">
          {!isAuthenticated ? "Please log in to view FD details." : "No FD details available for the selected period."}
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
                <TableHead>Interest Rate</TableHead>
                <TableHead>Maturity Date</TableHead>
                <TableHead className="text-right">Days Left</TableHead>
                <TableHead>Comment</TableHead>
                <TableHead className="text-center">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fdDetails.map((fd) => (
                <TableRow key={fd.id}>
                  <TableCell>{fd.id}</TableCell>
                  <TableCell>{fd.bank_name}</TableCell>
                  <TableCell>{fd.reference_number}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end">
                      <IndianRupee className="h-4 w-4 mr-1" />
                      {fd.amount.toFixed(2)}
                    </div>
                  </TableCell>
                  <TableCell>{fd.source_of_funds}</TableCell>
                  <TableCell>{fd.fd_date}</TableCell>
                  <TableCell>{fd.interest_rate}%</TableCell>
                  <TableCell>{fd.maturity_date}</TableCell>
                  <TableCell className="text-right">{calculateDaysLeft(fd.maturity_date)}</TableCell>
                  <TableCell>{fd.comments}</TableCell>
                  <TableCell className="text-center">
                    <button
                      className="inline-flex items-center justify-center p-2 rounded hover:bg-blue-100"
                      onClick={() => handleEdit(fd)}
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4 text-blue-600" />
                    </button>
                  </TableCell>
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
