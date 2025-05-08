
import { useState } from 'react';
import { Edit, Trash2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';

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

interface MaintenanceBillsTableProps {
  societyId: string;
  flatNumber?: string;
  onRefresh?: () => void;
}

export default function MaintenanceBillsTable({ 
  societyId, 
  flatNumber,
  onRefresh 
}: MaintenanceBillsTableProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const getBills = async () => {
    let query = supabase
      .from('maintenance_bills')
      .select('*')
      .eq('society_id', societyId);
      
    if (flatNumber) {
      query = query.eq('flat_number', flatNumber);
    }

    if (searchQuery) {
      query = query.or(`bill_number.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
    }
    
    const { data, error } = await query.order('bill_date', { ascending: false });
    
    if (error) throw error;
    return data;
  };

  const { data: bills = [], refetch } = useQuery({
    queryKey: ['maintenance-bills', societyId, flatNumber, searchQuery],
    queryFn: getBills,
    enabled: !!societyId,
  });

  // Make sure the onRefresh function calls our refetch method
  const handleRefresh = () => {
    refetch();
    if (onRefresh) onRefresh();
  };

  return (
    <div>
      <div className="mb-4 flex justify-between items-center">
        <input
          type="text"
          placeholder="Search bills..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="border rounded-md px-4 py-2 w-full sm:w-1/3"
        />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Bill Number</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Due Date</TableHead>
            {!flatNumber && <TableHead>Flat Number</TableHead>}
            <TableHead>Category</TableHead>
            <TableHead>Particulars</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {bills.map((bill) => (
            <TableRow key={bill.id}>
              <TableCell>{bill.bill_number}</TableCell>
              <TableCell>{format(new Date(bill.bill_date), 'dd/MM/yyyy')}</TableCell>
              <TableCell>{format(new Date(bill.due_date), 'dd/MM/yyyy')}</TableCell>
              {!flatNumber && <TableCell>{bill.flat_number || '-'}</TableCell>}
              <TableCell>{bill.category || '-'}</TableCell>
              <TableCell>{bill.particulars || '-'}</TableCell>
              <TableCell>₹{bill.amount}</TableCell>
              <TableCell>{bill.status}</TableCell>
              <TableCell>{bill.description || '-'}</TableCell>
              <TableCell className="flex gap-2">
                <Button variant="outline" size="icon">
                  <Edit className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {bills.length === 0 && (
            <TableRow>
              <TableCell colSpan={10} className="text-center">
                No bills found
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
