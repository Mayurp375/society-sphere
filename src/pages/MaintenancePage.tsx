import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, FileText, Download, Upload } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import PageLayout from '@/components/layout/PageLayout';
import FlatMaintenanceBillsTable from '@/components/maintenance/FlatMaintenanceBillsTable';
import OutstandingBillsTable from '@/components/maintenance/OutstandingBillsTable';

interface Society {
  id: string;
  name: string;
  address: string;
}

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
}

interface MaintenanceRequest {
  id: string;
  society_id: string;
  flat_number: string;
  request_type: string;
  description: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
}

interface AnnualMaintenanceContract {
  id: string;
  society_id: string;
  vendor_name: string;
  service_type: string;
  contract_amount: number;
  start_date: string;
  end_date: string;
  status: string;
  description: string | null;
}

const MaintenancePage = () => {
  const [selectedSocietyId, setSelectedSocietyId] = useState<string>('');
  const [isAddBillOpen, setIsAddBillOpen] = useState(false);
  const [isAddRequestOpen, setIsAddRequestOpen] = useState(false);
  const [isAddAMCOpen, setIsAddAMCOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<MaintenanceBill | null>(null);
  const [editingRequest, setEditingRequest] = useState<MaintenanceRequest | null>(null);
  const [editingAMC, setEditingAMC] = useState<AnnualMaintenanceContract | null>(null);

  const queryClient = useQueryClient();

  // Fetch societies
  const { data: societies = [] } = useQuery({
    queryKey: ['societies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('societies')
        .select('id, name, address')
        .order('name');
      if (error) throw error;
      return data as Society[];
    },
  });

  // Fetch maintenance bills
  const { data: maintenanceBills = [] } = useQuery({
    queryKey: ['maintenance-bills', selectedSocietyId],
    queryFn: async () => {
      if (!selectedSocietyId) return [];
      const { data, error } = await supabase
        .from('maintenance_bills')
        .select('*')
        .eq('society_id', selectedSocietyId)
        .order('bill_date', { ascending: false });
      if (error) throw error;
      return data as MaintenanceBill[];
    },
    enabled: !!selectedSocietyId,
  });

  // Fetch maintenance requests
  const { data: maintenanceRequests = [] } = useQuery({
    queryKey: ['maintenance-requests', selectedSocietyId],
    queryFn: async () => {
      if (!selectedSocietyId) return [];
      const { data, error } = await supabase
        .from('maintenance_requests')
        .select('*')
        .eq('society_id', selectedSocietyId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as MaintenanceRequest[];
    },
    enabled: !!selectedSocietyId,
  });

  // Fetch AMC contracts
  const { data: amcContracts = [] } = useQuery({
    queryKey: ['amc-contracts', selectedSocietyId],
    queryFn: async () => {
      if (!selectedSocietyId) return [];
      const { data, error } = await supabase
        .from('annual_maintenance_contracts')
        .select('*')
        .eq('society_id', selectedSocietyId)
        .order('start_date', { ascending: false });
      if (error) throw error;
      return data as AnnualMaintenanceContract[];
    },
    enabled: !!selectedSocietyId,
  });

  // Create/Update maintenance bill mutation
  const billMutation = useMutation({
    mutationFn: async (billData: Partial<MaintenanceBill>) => {
      if (editingBill) {
        const { data, error } = await supabase
          .from('maintenance_bills')
          .update(billData)
          .eq('id', editingBill.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('maintenance_bills')
          .insert([{ ...billData, society_id: selectedSocietyId }])
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-bills'] });
      setIsAddBillOpen(false);
      setEditingBill(null);
      toast.success(editingBill ? 'Bill updated successfully' : 'Bill created successfully');
    },
    onError: (error) => {
      toast.error('Error saving bill: ' + error.message);
    },
  });

  // Create/Update maintenance request mutation
  const requestMutation = useMutation({
    mutationFn: async (requestData: Partial<MaintenanceRequest>) => {
      if (editingRequest) {
        const { data, error } = await supabase
          .from('maintenance_requests')
          .update(requestData)
          .eq('id', editingRequest.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('maintenance_requests')
          .insert([{ ...requestData, society_id: selectedSocietyId }])
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-requests'] });
      setIsAddRequestOpen(false);
      setEditingRequest(null);
      toast.success(editingRequest ? 'Request updated successfully' : 'Request created successfully');
    },
    onError: (error) => {
      toast.error('Error saving request: ' + error.message);
    },
  });

  // Create/Update AMC contract mutation
  const amcMutation = useMutation({
    mutationFn: async (amcData: Partial<AnnualMaintenanceContract>) => {
      if (editingAMC) {
        const { data, error } = await supabase
          .from('annual_maintenance_contracts')
          .update(amcData)
          .eq('id', editingAMC.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('annual_maintenance_contracts')
          .insert([{ ...amcData, society_id: selectedSocietyId }])
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['amc-contracts'] });
      setIsAddAMCOpen(false);
      setEditingAMC(null);
      toast.success(editingAMC ? 'Contract updated successfully' : 'Contract created successfully');
    },
    onError: (error) => {
      toast.error('Error saving contract: ' + error.message);
    },
  });

  // Delete mutations
  const deleteBillMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('maintenance_bills')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-bills'] });
      toast.success('Bill deleted successfully');
    },
    onError: (error) => {
      toast.error('Error deleting bill: ' + error.message);
    },
  });

  const deleteRequestMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('maintenance_requests')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-requests'] });
      toast.success('Request deleted successfully');
    },
    onError: (error) => {
      toast.error('Error deleting request: ' + error.message);
    },
  });

  const deleteAMCMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('annual_maintenance_contracts')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['amc-contracts'] });
      toast.success('Contract deleted successfully');
    },
    onError: (error) => {
      toast.error('Error deleting contract: ' + error.message);
    },
  });

  const handleBillSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const billData = {
      bill_number: formData.get('bill_number') as string,
      flat_number: formData.get('flat_number') as string,
      amount: parseFloat(formData.get('amount') as string),
      bill_date: formData.get('bill_date') as string,
      due_date: formData.get('due_date') as string,
      status: formData.get('status') as string,
      description: formData.get('description') as string,
    };
    billMutation.mutate(billData);
  };

  const handleRequestSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const requestData = {
      flat_number: formData.get('flat_number') as string,
      request_type: formData.get('request_type') as string,
      description: formData.get('description') as string,
      status: formData.get('status') as string,
      priority: formData.get('priority') as string,
    };
    requestMutation.mutate(requestData);
  };

  const handleAMCSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const amcData = {
      vendor_name: formData.get('vendor_name') as string,
      service_type: formData.get('service_type') as string,
      contract_amount: parseFloat(formData.get('contract_amount') as string),
      start_date: formData.get('start_date') as string,
      end_date: formData.get('end_date') as string,
      status: formData.get('status') as string,
      description: formData.get('description') as string,
    };
    amcMutation.mutate(amcData);
  };

  return (
    <PageLayout title="Maintenance Management">
      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="bills" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="bills">Bills</TabsTrigger>
            <TabsTrigger value="outstanding">Outstanding</TabsTrigger>
            <TabsTrigger value="flat-bills">Flat Bills</TabsTrigger>
            <TabsTrigger value="society-bills">Society Bills</TabsTrigger>
            <TabsTrigger value="requests">Requests</TabsTrigger>
            <TabsTrigger value="amc">AMC</TabsTrigger>
          </TabsList>

          <TabsContent value="outstanding" className="mt-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
              <h2 className="text-xl font-semibold">Outstanding Bills</h2>
              
              <div className="flex flex-wrap gap-3 items-center">
                <Select 
                  value={selectedSocietyId} 
                  onValueChange={setSelectedSocietyId}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Select Society" />
                  </SelectTrigger>
                  <SelectContent>
                    {societies.map((society) => (
                      <SelectItem key={society.id} value={society.id}>
                        {society.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {selectedSocietyId && <OutstandingBillsTable societyId={selectedSocietyId} />}
            
            {!selectedSocietyId && (
              <div className="text-center py-8 text-muted-foreground">
                Please select a society to view outstanding bills
              </div>
            )}
          </TabsContent>

          <TabsContent value="bills" className="mt-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
              <h2 className="text-xl font-semibold">Maintenance Bills</h2>
              
              <div className="flex flex-wrap gap-3 items-center">
                <Select 
                  value={selectedSocietyId} 
                  onValueChange={setSelectedSocietyId}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Select Society" />
                  </SelectTrigger>
                  <SelectContent>
                    {societies.map((society) => (
                      <SelectItem key={society.id} value={society.id}>
                        {society.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Dialog open={isAddBillOpen} onOpenChange={setIsAddBillOpen}>
                  <DialogTrigger asChild>
                    <Button disabled={!selectedSocietyId}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Bill
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>{editingBill ? 'Edit' : 'Add'} Maintenance Bill</DialogTitle>
                      <DialogDescription>
                        {editingBill ? 'Update' : 'Create a new'} maintenance bill for the selected society.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleBillSubmit}>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="bill_number" className="text-right">
                            Bill Number
                          </Label>
                          <Input
                            id="bill_number"
                            name="bill_number"
                            defaultValue={editingBill?.bill_number || ''}
                            className="col-span-3"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="flat_number" className="text-right">
                            Flat Number
                          </Label>
                          <Input
                            id="flat_number"
                            name="flat_number"
                            defaultValue={editingBill?.flat_number || ''}
                            className="col-span-3"
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="amount" className="text-right">
                            Amount
                          </Label>
                          <Input
                            id="amount"
                            name="amount"
                            type="number"
                            step="0.01"
                            defaultValue={editingBill?.amount || ''}
                            className="col-span-3"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="bill_date" className="text-right">
                            Bill Date
                          </Label>
                          <Input
                            id="bill_date"
                            name="bill_date"
                            type="date"
                            defaultValue={editingBill?.bill_date || ''}
                            className="col-span-3"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="due_date" className="text-right">
                            Due Date
                          </Label>
                          <Input
                            id="due_date"
                            name="due_date"
                            type="date"
                            defaultValue={editingBill?.due_date || ''}
                            className="col-span-3"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="status" className="text-right">
                            Status
                          </Label>
                          <Select name="status" defaultValue={editingBill?.status || 'pending'}>
                            <SelectTrigger className="col-span-3">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="paid">Paid</SelectItem>
                              <SelectItem value="overdue">Overdue</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="description" className="text-right">
                            Description
                          </Label>
                          <Textarea
                            id="description"
                            name="description"
                            defaultValue={editingBill?.description || ''}
                            className="col-span-3"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit" disabled={billMutation.isPending}>
                          {billMutation.isPending ? 'Saving...' : 'Save'}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {selectedSocietyId ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bill Number</TableHead>
                    <TableHead>Flat Number</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Bill Date</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {maintenanceBills.map((bill) => (
                    <TableRow key={bill.id}>
                      <TableCell>{bill.bill_number}</TableCell>
                      <TableCell>{bill.flat_number || '-'}</TableCell>
                      <TableCell>₹{bill.amount}</TableCell>
                      <TableCell>{format(new Date(bill.bill_date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>{format(new Date(bill.due_date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>
                        <Badge variant={bill.status === 'paid' ? 'default' : bill.status === 'overdue' ? 'destructive' : 'secondary'}>
                          {bill.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="flex gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => {
                            setEditingBill(bill);
                            setIsAddBillOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => deleteBillMutation.mutate(bill.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {maintenanceBills.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center">
                        No bills found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Please select a society to view maintenance bills
              </div>
            )}
          </TabsContent>

          <TabsContent value="flat-bills" className="mt-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
              <h2 className="text-xl font-semibold">Flat-wise Bills</h2>
              
              <div className="flex flex-wrap gap-3 items-center">
                <Select 
                  value={selectedSocietyId} 
                  onValueChange={setSelectedSocietyId}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Select Society" />
                  </SelectTrigger>
                  <SelectContent>
                    {societies.map((society) => (
                      <SelectItem key={society.id} value={society.id}>
                        {society.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {selectedSocietyId && <FlatMaintenanceBillsTable societyId={selectedSocietyId} />}
            
            {!selectedSocietyId && (
              <div className="text-center py-8 text-muted-foreground">
                Please select a society to view flat-wise bills
              </div>
            )}
          </TabsContent>

          <TabsContent value="society-bills" className="mt-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
              <h2 className="text-xl font-semibold">Society-wide Bills</h2>
              
              <div className="flex flex-wrap gap-3 items-center">
                <Select 
                  value={selectedSocietyId} 
                  onValueChange={setSelectedSocietyId}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Select Society" />
                  </SelectTrigger>
                  <SelectContent>
                    {societies.map((society) => (
                      <SelectItem key={society.id} value={society.id}>
                        {society.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {selectedSocietyId ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bill Number</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Bill Date</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {maintenanceBills.filter(bill => !bill.flat_number).map((bill) => (
                    <TableRow key={bill.id}>
                      <TableCell>{bill.bill_number}</TableCell>
                      <TableCell>₹{bill.amount}</TableCell>
                      <TableCell>{format(new Date(bill.bill_date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>{format(new Date(bill.due_date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>
                        <Badge variant={bill.status === 'paid' ? 'default' : bill.status === 'overdue' ? 'destructive' : 'secondary'}>
                          {bill.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{bill.description || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {maintenanceBills.filter(bill => !bill.flat_number).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center">
                        No society-wide bills found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Please select a society to view society-wide bills
              </div>
            )}
          </TabsContent>

          <TabsContent value="requests" className="mt-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
              <h2 className="text-xl font-semibold">Maintenance Requests</h2>
              
              <div className="flex flex-wrap gap-3 items-center">
                <Select 
                  value={selectedSocietyId} 
                  onValueChange={setSelectedSocietyId}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Select Society" />
                  </SelectTrigger>
                  <SelectContent>
                    {societies.map((society) => (
                      <SelectItem key={society.id} value={society.id}>
                        {society.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Dialog open={isAddRequestOpen} onOpenChange={setIsAddRequestOpen}>
                  <DialogTrigger asChild>
                    <Button disabled={!selectedSocietyId}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Request
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>{editingRequest ? 'Edit' : 'Add'} Maintenance Request</DialogTitle>
                      <DialogDescription>
                        {editingRequest ? 'Update' : 'Create a new'} maintenance request for the selected society.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleRequestSubmit}>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="flat_number" className="text-right">
                            Flat Number
                          </Label>
                          <Input
                            id="flat_number"
                            name="flat_number"
                            defaultValue={editingRequest?.flat_number || ''}
                            className="col-span-3"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="request_type" className="text-right">
                            Type
                          </Label>
                          <Select name="request_type" defaultValue={editingRequest?.request_type || 'plumbing'}>
                            <SelectTrigger className="col-span-3">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="plumbing">Plumbing</SelectItem>
                              <SelectItem value="electrical">Electrical</SelectItem>
                              <SelectItem value="carpentry">Carpentry</SelectItem>
                              <SelectItem value="painting">Painting</SelectItem>
                              <SelectItem value="cleaning">Cleaning</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="priority" className="text-right">
                            Priority
                          </Label>
                          <Select name="priority" defaultValue={editingRequest?.priority || 'medium'}>
                            <SelectTrigger className="col-span-3">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low">Low</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="high">High</SelectItem>
                              <SelectItem value="urgent">Urgent</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="status" className="text-right">
                            Status
                          </Label>
                          <Select name="status" defaultValue={editingRequest?.status || 'pending'}>
                            <SelectTrigger className="col-span-3">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="in_progress">In Progress</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="description" className="text-right">
                            Description
                          </Label>
                          <Textarea
                            id="description"
                            name="description"
                            defaultValue={editingRequest?.description || ''}
                            className="col-span-3"
                            required
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit" disabled={requestMutation.isPending}>
                          {requestMutation.isPending ? 'Saving...' : 'Save'}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {selectedSocietyId ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Flat Number</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {maintenanceRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell>{request.flat_number}</TableCell>
                      <TableCell className="capitalize">{request.request_type}</TableCell>
                      <TableCell>
                        <Badge variant={
                          request.priority === 'urgent' ? 'destructive' :
                          request.priority === 'high' ? 'secondary' :
                          'default'
                        }>
                          {request.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          request.status === 'completed' ? 'default' :
                          request.status === 'in_progress' ? 'secondary' :
                          request.status === 'cancelled' ? 'destructive' :
                          'outline'
                        }>
                          {request.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{request.description}</TableCell>
                      <TableCell>{format(new Date(request.created_at), 'dd/MM/yyyy')}</TableCell>
                      <TableCell className="flex gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => {
                            setEditingRequest(request);
                            setIsAddRequestOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => deleteRequestMutation.mutate(request.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {maintenanceRequests.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center">
                        No requests found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Please select a society to view maintenance requests
              </div>
            )}
          </TabsContent>

          <TabsContent value="amc" className="mt-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
              <h2 className="text-xl font-semibold">Annual Maintenance Contracts</h2>
              
              <div className="flex flex-wrap gap-3 items-center">
                <Select 
                  value={selectedSocietyId} 
                  onValueChange={setSelectedSocietyId}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Select Society" />
                  </SelectTrigger>
                  <SelectContent>
                    {societies.map((society) => (
                      <SelectItem key={society.id} value={society.id}>
                        {society.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Dialog open={isAddAMCOpen} onOpenChange={setIsAddAMCOpen}>
                  <DialogTrigger asChild>
                    <Button disabled={!selectedSocietyId}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Contract
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>{editingAMC ? 'Edit' : 'Add'} AMC Contract</DialogTitle>
                      <DialogDescription>
                        {editingAMC ? 'Update' : 'Create a new'} annual maintenance contract for the selected society.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAMCSubmit}>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="vendor_name" className="text-right">
                            Vendor Name
                          </Label>
                          <Input
                            id="vendor_name"
                            name="vendor_name"
                            defaultValue={editingAMC?.vendor_name || ''}
                            className="col-span-3"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="service_type" className="text-right">
                            Service Type
                          </Label>
                          <Select name="service_type" defaultValue={editingAMC?.service_type || 'elevator'}>
                            <SelectTrigger className="col-span-3">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="elevator">Elevator</SelectItem>
                              <SelectItem value="generator">Generator</SelectItem>
                              <SelectItem value="water_pump">Water Pump</SelectItem>
                              <SelectItem value="security">Security</SelectItem>
                              <SelectItem value="cleaning">Cleaning</SelectItem>
                              <SelectItem value="gardening">Gardening</SelectItem>
                              <SelectItem value="pest_control">Pest Control</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="contract_amount" className="text-right">
                            Amount
                          </Label>
                          <Input
                            id="contract_amount"
                            name="contract_amount"
                            type="number"
                            step="0.01"
                            defaultValue={editingAMC?.contract_amount || ''}
                            className="col-span-3"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="start_date" className="text-right">
                            Start Date
                          </Label>
                          <Input
                            id="start_date"
                            name="start_date"
                            type="date"
                            defaultValue={editingAMC?.start_date || ''}
                            className="col-span-3"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="end_date" className="text-right">
                            End Date
                          </Label>
                          <Input
                            id="end_date"
                            name="end_date"
                            type="date"
                            defaultValue={editingAMC?.end_date || ''}
                            className="col-span-3"
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="status" className="text-right">
                            Status
                          </Label>
                          <Select name="status" defaultValue={editingAMC?.status || 'active'}>
                            <SelectTrigger className="col-span-3">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="expired">Expired</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="description" className="text-right">
                            Description
                          </Label>
                          <Textarea
                            id="description"
                            name="description"
                            defaultValue={editingAMC?.description || ''}
                            className="col-span-3"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit" disabled={amcMutation.isPending}>
                          {amcMutation.isPending ? 'Saving...' : 'Save'}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {selectedSocietyId ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Service Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>End Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {amcContracts.map((contract) => (
                    <TableRow key={contract.id}>
                      <TableCell>{contract.vendor_name}</TableCell>
                      <TableCell className="capitalize">{contract.service_type.replace('_', ' ')}</TableCell>
                      <TableCell>₹{contract.contract_amount}</TableCell>
                      <TableCell>{format(new Date(contract.start_date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>{format(new Date(contract.end_date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>
                        <Badge variant={
                          contract.status === 'active' ? 'default' :
                          contract.status === 'expired' ? 'secondary' :
                          'destructive'
                        }>
                          {contract.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="flex gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => {
                            setEditingAMC(contract);
                            setIsAddAMCOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => deleteAMCMutation.mutate(contract.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {amcContracts.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center">
                        No contracts found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Please select a society to view AMC contracts
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  );
};

export default MaintenancePage;
