
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

interface OutstandingBill {
  id: string;
  society_id: string;
  member_id: string;
  flat_number: string;
  wing_building_no: string | null;
  bill_month: string;
  bill_type: string;
  original_bill_id: string;
  outstanding_amount: number;
  due_date: string;
  status: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

interface OutstandingBillsTableProps {
  societyId: string;
}

export default function OutstandingBillsTable({ societyId }: OutstandingBillsTableProps) {
  const [localRefresh, setLocalRefresh] = useState(0);

  const { data: outstandingBills = [], refetch } = useQuery({
    queryKey: ['outstanding-bills', societyId, localRefresh],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('outstanding_bills')
        .select(`
          *,
          society_members!inner(flat_owner_name, tenant_name, member_type)
        `)
        .eq('society_id', societyId)
        .eq('status', 'pending')
        .order('due_date', { ascending: true });

      if (error) throw error;
      return data as (OutstandingBill & {
        society_members: {
          flat_owner_name: string | null;
          tenant_name: string | null;
          member_type: string | null;
        };
      })[];
    },
    enabled: !!societyId,
  });

  // Set up real-time subscription for outstanding_bills
  useEffect(() => {
    if (!societyId) return;

    const channel = supabase
      .channel('outstanding-bills-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'outstanding_bills',
          filter: `society_id=eq.${societyId}`,
        },
        () => {
          console.log('Outstanding bills changed, refreshing...');
          refetch();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [societyId, refetch]);

  const totalOutstanding = outstandingBills.reduce(
    (sum, bill) => sum + bill.outstanding_amount,
    0
  );

  const getMemberName = (bill: OutstandingBill & { society_members: any }) => {
    const member = bill.society_members;
    if (member.member_type === 'tenant' && member.tenant_name) {
      return member.tenant_name;
    }
    return member.flat_owner_name || 'Unknown';
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Outstanding Bills</h3>
        <div className="text-sm text-muted-foreground">
          Total Outstanding: <span className="font-semibold text-red-600">₹{totalOutstanding.toLocaleString()}</span>
        </div>
      </div>

      {outstandingBills.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No outstanding bills found
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Flat</TableHead>
              <TableHead>Member Name</TableHead>
              <TableHead>Bill Month</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Outstanding Amount</TableHead>
              <TableHead>Days Overdue</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {outstandingBills.map((bill) => {
              const daysOverdue = Math.floor(
                (new Date().getTime() - new Date(bill.due_date).getTime()) / (1000 * 60 * 60 * 24)
              );
              
              return (
                <TableRow key={bill.id}>
                  <TableCell>
                    {bill.wing_building_no ? `${bill.wing_building_no}-` : ''}
                    {bill.flat_number}
                  </TableCell>
                  <TableCell>{getMemberName(bill)}</TableCell>
                  <TableCell>{format(new Date(bill.bill_month), 'MMM yyyy')}</TableCell>
                  <TableCell>{format(new Date(bill.due_date), 'dd/MM/yyyy')}</TableCell>
                  <TableCell className="font-semibold text-red-600">
                    ₹{bill.outstanding_amount.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Badge variant={daysOverdue > 30 ? 'destructive' : daysOverdue > 0 ? 'secondary' : 'default'}>
                      {daysOverdue > 0 ? `${daysOverdue} days` : 'Due today'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{bill.status}</Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
