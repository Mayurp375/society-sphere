import { useState } from 'react';
import { Edit, Trash2, Eye } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import type { FlatBill } from '@/lib/database.types';

interface FlatBillsTableProps {
  societyId: string;
  flatNumber?: string;
  onRefresh?: () => void;
  onDelete?: (billId: string) => Promise<void>;
}

export default function FlatBillsTable({ 
  societyId, 
  flatNumber,
  onRefresh,
  onDelete
}: FlatBillsTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [localRefresh, setLocalRefresh] = useState(0);

  const getFlatBills = async () => {
    let query = supabase
      .from('maintenance_flat_bill')
      .select(`
        *,
        society_members!inner(
          flat_owner_name,
          tenant_name,
          member_type,
          phone,
          email
        )
      `)
      .eq('society_id', societyId);
      
    if (flatNumber) {
      query = query.eq('flat_number', flatNumber);
    }

    if (searchQuery) {
      query = query.or(`category.ilike.%${searchQuery}%,particulars.ilike.%${searchQuery}%`);
    }
    
    const { data, error } = await query.order('bill_month', { ascending: false });
    
    if (error) throw error;
    return data;
  };

  const { data: flatBills = [], refetch } = useQuery({
    queryKey: ['flat-bills', societyId, flatNumber, searchQuery, localRefresh],
    queryFn: getFlatBills,
    enabled: !!societyId,
  });

  const handleRefresh = () => {
    refetch();
    if (onRefresh) onRefresh();
  };

  const handleDelete = async (billId: string) => {
    if (onDelete) {
      await onDelete(billId);
      setLocalRefresh((prev) => prev + 1);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge variant="default" className="bg-green-500">Paid</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getMemberName = (bill: any) => {
    const member = bill.society_members;
    if (member?.member_type === 'tenant') {
      return member.tenant_name || 'N/A';
    }
    return member?.flat_owner_name || 'N/A';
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
            <TableHead>Flat Number</TableHead>
            {!flatNumber && <TableHead>Member</TableHead>}
            <TableHead>Bill Month</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Particulars</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {flatBills.map((bill) => (
            <TableRow key={bill.id}>
              <TableCell>
                {bill.wing_building_no ? `${bill.wing_building_no}-${bill.flat_number}` : bill.flat_number}
              </TableCell>
              {!flatNumber && <TableCell>{getMemberName(bill)}</TableCell>}
              <TableCell>{format(new Date(bill.bill_month), 'MMM yyyy')}</TableCell>
              <TableCell>
                <Badge variant="outline">{bill.category}</Badge>
              </TableCell>
              <TableCell className="max-w-xs truncate" title={bill.particulars}>
                {bill.particulars}
              </TableCell>
              <TableCell>₹{bill.amount.toFixed(2)}</TableCell>
              <TableCell>{getStatusBadge(bill.status)}</TableCell>
              <TableCell className="max-w-xs truncate" title={bill.additional_notes || ''}>
                {bill.additional_notes || '-'}
              </TableCell>
              <TableCell className="flex gap-2">
                <Button variant="outline" size="icon" title="Edit">
                  <Edit className="h-4 w-4" />
                </Button>
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => handleDelete(bill.id)}
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {flatBills.length === 0 && (
            <TableRow>
              <TableCell colSpan={flatNumber ? 8 : 9} className="text-center">
                No flat bills found
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
} 