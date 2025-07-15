
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Edit, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Database } from "@/integrations/supabase/types";

type MaintenanceBill = Database['public']['Tables']['maintenance_bills']['Row'];

interface MaintenanceBillsTableProps {
  bills: MaintenanceBill[];
  onRefresh: () => void;
  onDelete: (id: string) => void;
  onEdit?: (bill: MaintenanceBill) => void;
}

export default function MaintenanceBillsTable({ 
  bills,
  onRefresh,
  onDelete,
  onEdit 
}: MaintenanceBillsTableProps) {
  const { toast } = useToast();
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  const handleStatusChange = async (billId: string, newStatus: string) => {
    setUpdatingStatus(billId);
    try {
      const { error } = await supabase
        .from('maintenance_bills')
        .update({ status: newStatus })
        .eq('id', billId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Bill status updated successfully",
      });
      
      onRefresh();
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: "Error",
        description: "Failed to update bill status",
        variant: "destructive",
      });
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleDelete = async (billId: string) => {
    try {
      const { error } = await supabase
        .from('maintenance_bills')
        .delete()
        .eq('id', billId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Bill deleted successfully",
      });
      
      onRefresh();
      onDelete(billId);
    } catch (error) {
      console.error('Error deleting bill:', error);
      toast({
        title: "Error",
        description: "Failed to delete bill",
        variant: "destructive",
      });
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'paid':
        return 'default';
      case 'pending':
        return 'secondary';
      case 'unpaid':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency', 
      currency: 'INR'
    }).format(amount);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Bill Number
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Flat Number
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Category
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Amount
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Bill Date
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Due Date
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Status
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill) => (
                <tr key={bill.id} className="border-b">
                  <td className="p-4 align-middle">
                    <span className="font-medium">{bill.bill_number}</span>
                  </td>
                  <td className="p-4 align-middle">
                    {bill.flat_number || 'N/A'}
                  </td>
                  <td className="p-4 align-middle">
                    <Badge variant="outline">{bill.category}</Badge>
                  </td>
                  <td className="p-4 align-middle font-medium">
                    {formatCurrency(bill.amount)}
                  </td>
                  <td className="p-4 align-middle text-muted-foreground">
                    {formatDate(bill.bill_date)}
                  </td>
                  <td className="p-4 align-middle text-muted-foreground">
                    {formatDate(bill.due_date)}
                  </td>
                  <td className="p-4 align-middle">
                    <Select
                      value={bill.status || 'pending'}
                      onValueChange={(value) => handleStatusChange(bill.id, value)}
                      disabled={updatingStatus === bill.id}
                    >
                      <SelectTrigger className="w-[120px]">
                        <SelectValue>
                          <Badge variant={getStatusBadgeVariant(bill.status || 'pending')}>
                            {bill.status || 'pending'}
                          </Badge>
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">
                          <Badge variant="secondary">pending</Badge>
                        </SelectItem>
                        <SelectItem value="unpaid">
                          <Badge variant="destructive">unpaid</Badge>
                        </SelectItem>
                        <SelectItem value="paid">
                          <Badge variant="default">paid</Badge>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="p-4 align-middle">
                    <div className="flex items-center gap-2">
                      {onEdit && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEdit(bill)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(bill.id)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      
      {bills.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No maintenance bills found
        </div>
      )}
    </div>
  );
}
