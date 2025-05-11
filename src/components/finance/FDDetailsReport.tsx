
import { useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { IndianRupee } from 'lucide-react';
import CsvExporter from '@/components/data/CsvExporter';
import { financeService } from '@/services/financeService';
import { toast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { calculateDaysLeft } from "@/lib/utils";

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

  // Use React Query for fetching FD details
  const {
    data: fdDetails = [],
    isLoading,
    error
  } = useQuery({
    queryKey: ['fdDetails', societyId, startDate, endDate, refreshKey, isAuthenticated],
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

  // Prepare data for CSV export
  const prepareExportData = (): ExportDataFormat[] => {
    const today = new Date().toLocaleDateString();

    return fdDetails.map(fd => ({
      'Sr. No.': fd.id,
      'BANK NAME': fd.bank_name,
      'FD / RECEIPT NO.': String(fd.reference_number),
      'AMOUNT': fd.amount,
      'Source of Funds': fd.source_of_funds,
      'FD DATE': fd.fd_date,
      'FD MATURITY DATE': fd.maturity_date,
      'INTEREST RATE': fd.interest_rate,
      'Todays date': today,
      'No of days left for maturity': calculateDaysLeft(fd.maturity_date),
      'COMMENT IF ANY': String(fd.comments || '')
    }));
  };

  const totalFDAmount = fdDetails.reduce((sum, fd) => sum + fd.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-medium">Total Fixed Deposits: <span className="text-blue-500 font-bold flex items-center">
            <IndianRupee className="h-4 w-4 mr-1" />{totalFDAmount.toFixed(2)}
          </span></h3>
        </div>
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
