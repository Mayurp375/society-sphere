
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Trash2, IndianRupee } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';

interface MaintenanceBill {
  id: string;
  bill_number: string;
  flat_number: string | null;
  amount: number;
  paid_amount: number;
  outstanding_amount: number;
  bill_date: string;
  due_date: string;
  status: string;
  category: string;
  particulars: string;
  description: string | null;
}

interface MaintenanceBillsTableProps {
  societyId: string;
  flatNumber?: string;
  onRefresh?: () => void;
  onDelete?: (billId: string) => void;
}

const MaintenanceBillsTable = ({ 
  societyId, 
  flatNumber, 
  onRefresh, 
  onDelete 
}: MaintenanceBillsTableProps) => {
  const [bills, setBills] = useState<MaintenanceBill[]>([]);

  const { 
    data: billsData, 
    isLoading, 
    refetch: refetchBills 
  } = useQuery({
    queryKey: ['maintenance-bills', societyId, flatNumber],
    queryFn: async () => {
      if (!societyId) return [];
      
      let query = supabase
        .from('maintenance_bills')
        .select('*')
        .eq('society_id', societyId);

      if (flatNumber) {
        query = query.eq('flat_number', flatNumber);
      }

      const { data, error } = await query
        .order('created_at', { ascending: false });
        
      if (error) {
        console.error('Error fetching maintenance bills:', error);
        toast({ variant: "destructive", title: "Failed to fetch maintenance bills" });
        return [];
      }
      
      return data || [];
    },
    enabled: !!societyId,
  });

  useEffect(() => {
    if (billsData) {
      setBills(billsData);
    }
  }, [billsData]);

  useEffect(() => {
    refetchBills();
  }, [onRefresh, refetchBills]);

  const handleDelete = async (billId: string) => {
    if (onDelete) {
      onDelete(billId);
      refetchBills();
    }
  };

  const renderFormattedDate = (date: string) => {
    try {
      return format(new Date(date), 'dd-MMM-yy');
    } catch {
      return date;
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-40">
        <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (bills.length === 0) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No maintenance bills found.
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Bill Number</TableHead>
          <TableHead>Flat</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Bill Date</TableHead>
          <TableHead>Due Date</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead className="text-right">Paid</TableHead>
          <TableHead className="text-right">Outstanding</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {bills.map((bill) => (
          <TableRow key={bill.id}>
            <TableCell className="font-medium">{bill.bill_number}</TableCell>
            <TableCell>{bill.flat_number || 'Society'}</TableCell>
            <TableCell>{bill.category}</TableCell>
            <TableCell>{renderFormattedDate(bill.bill_date)}</TableCell>
            <TableCell>{renderFormattedDate(bill.due_date)}</TableCell>
            <TableCell>
              <span className={`inline-block text-xs px-2 py-1 rounded-full ${
                bill.status === 'paid' ? 'bg-green-100 text-green-700' :
                bill.status === 'partial' ? 'bg-yellow-100 text-yellow-700' :
                'bg-red-100 text-red-700'
              }`}>
                {bill.status?.charAt(0).toUpperCase() + bill.status?.slice(1)}
              </span>
            </TableCell>
            <TableCell className="text-right font-semibold flex items-center justify-end">
              <IndianRupee className="h-4 w-4 mr-1" />
              {bill.amount.toFixed(2)}
            </TableCell>
            <TableCell className="text-right font-semibold text-green-600">
              ₹{bill.paid_amount?.toFixed(2) || '0.00'}
            </TableCell>
            <TableCell className="text-right font-semibold text-red-600">
              ₹{bill.outstanding_amount?.toFixed(2) || bill.amount.toFixed(2)}
            </TableCell>
            <TableCell>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDelete(bill.id)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default MaintenanceBillsTable;
