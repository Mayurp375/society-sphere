import React, { useState, useEffect } from 'react';
import { Edit, Trash2, Eye, ChevronDown, ChevronRight } from 'lucide-react';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { openBillPDF } from '@/lib/pdf-generator';

interface MaintenanceBill {
  id: string;
  society_id: string;
  flat_number: string | null;
  bill_number: string;
  registration_no?: string;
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
  onDelete?: (billId: string) => Promise<void>;
}

export default function MaintenanceBillsTable({ 
  societyId, 
  flatNumber,
  onRefresh,
  onDelete
}: MaintenanceBillsTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [localRefresh, setLocalRefresh] = useState(0);
  const [editBillId, setEditBillId] = useState<string | null>(null);
  const [editBill, setEditBill] = useState<MaintenanceBill | null>(null);
  const [editFields, setEditFields] = useState<Omit<MaintenanceBill, 'id' | 'society_id'>>({
    flat_number: '',
    bill_number: '',
    registration_no: '',
    amount: 0,
    bill_date: '',
    due_date: '',
    status: '',
    description: '',
    category: '',
    particulars: '',
  });
  const [editLoading, setEditLoading] = useState(false);

  const getBills = async () => {
    let query = supabase
      .from('maintenance_bills')
      .select('*')
      .eq('society_id', societyId);
      
    if (flatNumber) {
      query = query.or(`flat_number.eq.${flatNumber}`);
    }

    if (searchQuery) {
      let orFilters = [
        `bill_number.ilike.%${searchQuery}%`,
        `description.ilike.%${searchQuery}%`,
        `flat_number.ilike.%${searchQuery}%`,
        `category.ilike.%${searchQuery}%`
      ];
      if (searchQuery.toLowerCase() === 'paid' || searchQuery.toLowerCase() === 'unpaid') {
        orFilters.push(`status.eq.${searchQuery.toLowerCase()}`);
      } else {
        orFilters.push(`status.ilike.%${searchQuery}%`);
      }
      query = query.or(orFilters.join(','));
    }
    
    const { data, error } = await query.order('bill_date', { ascending: false });
    
    if (error) throw error;
    return data;
  };

  const { data: bills = [] } = useQuery({
    queryKey: ['maintenance-bills', societyId, flatNumber, searchQuery, localRefresh],
    queryFn: getBills,
    enabled: !!societyId,
  });

  // Helper to get flat owner name from bill (using memberData from PDF preview logic)
  const [ownerNames, setOwnerNames] = useState<Record<string, string>>({});
  // Fetch owner names when bills change
  // import { useEffect } from 'react'; // Moved to top
  useEffect(() => {
    async function fetchOwnerNames() {
      const names: Record<string, string> = {};
      for (const bill of bills) {
        if (bill.flat_number) {
          const { data } = await supabase
            .from('society_members')
            .select('flat_owner_name')
            .eq('society_id', societyId)
            .eq('flat_number', bill.flat_number)
            .single();
          names[bill.id] = data?.flat_owner_name || '';
        } else {
          names[bill.id] = '';
        }
      }
      setOwnerNames(names);
    }
    if (bills.length > 0) fetchOwnerNames();
  }, [bills, societyId]);

  // Make sure the onRefresh function calls our refetch method

  // Handler for delete that refreshes after delete
  const handleDelete = async (billId: string) => {
    if (onDelete) {
      await onDelete(billId);
      setLocalRefresh((prev) => prev + 1); // trigger refetch
    }
  };

  // Handler for PDF preview
  const handlePreviewBill = async (bill: MaintenanceBill) => {
    try {
      // Fetch society information
      const { data: societyData } = await supabase
        .from('societies')
        .select('name, address')
        .eq('id', societyId)
        .single();

      // Fetch member information if flat-specific bill
      let memberData = null;
      if (bill.flat_number) {
        const { data } = await supabase
          .from('society_members')
          .select('id, flat_number, wing_building_no, flat_owner_name, tenant_name, member_type , email ,phone')
          .eq('society_id', societyId)
          .eq('flat_number', bill.flat_number)
          .single();
        memberData = data;
      }

      const societyInfo = {
        name: societyData?.name || 'Society Name',
        address: societyData?.address || 'Society Address'
      };

      const memberInfo = memberData ? {
        flat_number: memberData.flat_number,
        wing_building_no: memberData.wing_building_no,
        owner_name: memberData.flat_owner_name,
        tenant_name: memberData.tenant_name,
        member_type: memberData.member_type,
        email: memberData.email ? memberData.email : 'N/A',
        phone: memberData.phone ? memberData.phone : 'N/A',
        member_id: memberData.id,

      } : undefined;

      await openBillPDF(bill as any, societyInfo, memberInfo);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF preview');
    }
  };

  // Handler for edit save
  const handleEditSave = async () => {
    if (!editBill) return;
    setEditLoading(true);
    try {
      const { error } = await supabase
        .from('maintenance_bills')
        .update({
          flat_number: editFields.flat_number,
          bill_number: editFields.bill_number,
          amount: editFields.amount,
          bill_date: editFields.bill_date,
          due_date: editFields.due_date,
          status: editFields.status,
          description: editFields.description,
          category: editFields.category,
          particulars: editFields.particulars,
        })
        .eq('id', editBill.id);
      if (error) throw error;
      setEditBill(null);
      setLocalRefresh((prev) => prev + 1);
      if (onRefresh) onRefresh();
    } catch (error) {
      alert('Failed to update bill.');
      console.error(error);
    } finally {
      setEditLoading(false);
    }
  };

  // Handler for edit open
  const handleEditOpen = (bill: MaintenanceBill) => {
    setEditBill(bill);
    setEditFields({
      flat_number: bill.flat_number,
      bill_number: bill.bill_number,
      registration_no: bill.registration_no || '',
      amount: bill.amount,
      bill_date: bill.bill_date,
      due_date: bill.due_date,
      status: bill.status,
      description: bill.description || '',
      category: bill.category || '',
      particulars: bill.particulars || '',
    });
  };

  // Handler for edit cancel
  const handleEditCancel = () => {
    setEditBill(null);
  };

  // Group bills by flat_number
  const groupedBills: Record<string, MaintenanceBill[]> = {};
  bills.forEach(bill => {
    const key = bill.flat_number || 'Society';
    if (!groupedBills[key]) groupedBills[key] = [];
    groupedBills[key].push(bill);
  });

  // Track collapsed state for each flat
  const [collapsedFlats, setCollapsedFlats] = useState<Record<string, boolean>>({});
  const toggleCollapse = (flatNo: string) => {
    setCollapsedFlats(prev => ({
      ...prev,
      [flatNo]: !prev[flatNo]
    }));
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
            {!flatNumber && <TableHead>Flat Number</TableHead>}
            <TableHead>Flat Owner Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Particulars</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Object.entries(groupedBills).map(([flatNo, billsArr]) => (
            <React.Fragment key={flatNo}>
              {/* Collapsible Flat member header row */}
              <TableRow>
                <TableCell colSpan={10} className="bg-gray-50 font-bold text-blue-900 cursor-pointer" onClick={() => toggleCollapse(flatNo)}>
                  <span className="flex items-center">
                    {collapsedFlats[flatNo] ? <ChevronRight className="mr-2 h-4 w-4" /> : <ChevronDown className="mr-2 h-4 w-4" />}
                    Flat: {flatNo} &nbsp;|&nbsp; Owner: {ownerNames[billsArr[0].id] || '-'}
                  </span>
                </TableCell>
              </TableRow>
              {/* Bills for this flat, shown only if not collapsed */}
              {!collapsedFlats[flatNo] && billsArr.map((bill) => (
                <TableRow key={bill.id}>
                  <TableCell>
                    <button
                      onClick={() => handlePreviewBill(bill)}
                      className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer font-semibold"
                      style={{ fontSize: '1rem' }}
                    >
                      {bill.bill_number}
                    </button>
                  </TableCell>
                  {!flatNumber && <TableCell className="font-medium">{bill.flat_number || 'Society'}</TableCell>}
                  <TableCell className="text-sm text-gray-700">{ownerNames[bill.id] || '-'}</TableCell>
                  <TableCell className="capitalize text-sm text-gray-700">{bill.category || '-'}</TableCell>
                  <TableCell className="text-xs text-gray-600">{bill.particulars || '-'}</TableCell>
                  <TableCell className="font-bold text-right text-blue-900">₹{bill.amount}</TableCell>
                  <TableCell className="text-xs text-gray-500">{format(new Date(bill.bill_date), 'dd/MM/yyyy')}</TableCell>
                  <TableCell className="text-xs text-gray-500">{format(new Date(bill.due_date), 'dd/MM/yyyy')}</TableCell>
                  <TableCell>
                    <select
                      value={bill.status}
                      className={
                        'px-2 py-1 rounded border w-24 ' +
                        (bill.status === 'paid'
                          ? 'bg-green-100 text-green-800 border-green-400'
                          : 'bg-gray-100 text-gray-800 border-gray-300')
                      }
                      onChange={async (e) => {
                        const newStatus = e.target.value;
                        const { error } = await supabase
                          .from('maintenance_bills')
                          .update({ status: newStatus })
                          .eq('id', bill.id);
                        if (!error) {
                          setLocalRefresh((prev) => prev + 1);
                        }
                      }}
                    >
                      <option value="unpaid">Unpaid</option>
                      <option value="paid">Paid</option>
                    </select>
                  </TableCell>
                  <TableCell className="flex gap-2 items-center">
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={() => handlePreviewBill(bill)}
                      title="Preview PDF"
                      className="hover:bg-blue-100"
                    >
                      <Eye className="h-4 w-4 text-blue-700" />
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => handleEditOpen(bill)} className="hover:bg-yellow-100">
                      <Edit className="h-4 w-4 text-yellow-700" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDelete(bill.id)}
                      className="hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </React.Fragment>
          ))}
          {bills.length === 0 && (
            <TableRow>
              <TableCell colSpan={flatNumber ? 8 : 10} className="text-center">
                No bills found
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Edit Bill Dialog */}
      {editBill && (
        <Dialog open={!!editBill} onOpenChange={val => !val && handleEditCancel()}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Edit Maintenance Bill</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Bill Number</label>
                <Input
                  type="text"
                  value={editFields.bill_number}
                  onChange={e => setEditFields(f => ({ ...f, bill_number: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Amount</label>
                <Input
                  type="number"
                  value={editFields.amount}
                  onChange={e => setEditFields(f => ({ ...f, amount: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Bill Date</label>
                <Input
                  type="date"
                  value={editFields.bill_date?.slice(0, 10)}
                  onChange={e => setEditFields(f => ({ ...f, bill_date: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Due Date</label>
                <Input
                  type="date"
                  value={editFields.due_date?.slice(0, 10)}
                  onChange={e => setEditFields(f => ({ ...f, due_date: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <Input
                  type="text"
                  value={editFields.category}
                  onChange={e => setEditFields(f => ({ ...f, category: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Particulars</label>
                <Input
                  type="text"
                  value={editFields.particulars}
                  onChange={e => setEditFields(f => ({ ...f, particulars: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <Input
                  type="text"
                  value={editFields.status}
                  onChange={e => setEditFields(f => ({ ...f, status: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <Input
                  type="text"
                  value={editFields.description}
                  onChange={e => setEditFields(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button
                  className="px-4 py-1 rounded bg-gray-200 hover:bg-gray-300"
                  onClick={handleEditCancel}
                  disabled={editLoading}
                  type="button"
                >
                  Cancel
                </Button>
                <Button
                  className="px-4 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                  onClick={handleEditSave}
                  disabled={editLoading}
                  type="button"
                >
                  {editLoading ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
