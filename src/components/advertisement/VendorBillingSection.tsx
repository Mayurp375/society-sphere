
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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

interface VendorBilling {
  id: string;
  vendorName: string;
  adTitle: string;
  amount: number;
  billingDate: string;
  dueDate: string;
  status: 'pending' | 'paid' | 'overdue';
  invoiceNumber: string;
}

interface VendorBillingSectionProps {
  vendorBilling: VendorBilling[];
  setVendorBilling: React.Dispatch<React.SetStateAction<VendorBilling[]>>;
}

export const VendorBillingSection: React.FC<VendorBillingSectionProps> = ({
  vendorBilling,
  setVendorBilling
}) => {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingBilling, setEditingBilling] = useState<VendorBilling | null>(null);
  const [formData, setFormData] = useState({
    vendorName: '',
    adTitle: '',
    amount: '',
    billingDate: '',
    dueDate: '',
    status: 'pending' as 'pending' | 'paid' | 'overdue',
    invoiceNumber: ''
  });

  const resetForm = () => {
    setFormData({
      vendorName: '',
      adTitle: '',
      amount: '',
      billingDate: '',
      dueDate: '',
      status: 'pending',
      invoiceNumber: ''
    });
  };

  const handleEdit = (billing: VendorBilling) => {
    setEditingBilling(billing);
    setFormData({
      vendorName: billing.vendorName,
      adTitle: billing.adTitle,
      amount: billing.amount.toString(),
      billingDate: billing.billingDate,
      dueDate: billing.dueDate,
      status: billing.status,
      invoiceNumber: billing.invoiceNumber
    });
    setIsCreateDialogOpen(true);
  };

  const handleSubmit = () => {
    const billingData: VendorBilling = {
      id: editingBilling?.id || Date.now().toString(),
      vendorName: formData.vendorName,
      adTitle: formData.adTitle,
      amount: parseFloat(formData.amount),
      billingDate: formData.billingDate,
      dueDate: formData.dueDate,
      status: formData.status,
      invoiceNumber: formData.invoiceNumber
    };

    if (editingBilling) {
      setVendorBilling(vendorBilling.map(billing => 
        billing.id === editingBilling.id ? billingData : billing
      ));
    } else {
      setVendorBilling([billingData, ...vendorBilling]);
    }

    resetForm();
    setEditingBilling(null);
    setIsCreateDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    setVendorBilling(vendorBilling.filter(billing => billing.id !== id));
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-green-100 text-green-800',
      overdue: 'bg-red-100 text-red-800'
    };
    return colors[status as keyof typeof colors] || colors.pending;
  };

  const totalAmount = vendorBilling.reduce((sum, billing) => sum + billing.amount, 0);
  const paidAmount = vendorBilling.filter(b => b.status === 'paid').reduce((sum, billing) => sum + billing.amount, 0);
  const pendingAmount = vendorBilling.filter(b => b.status === 'pending').reduce((sum, billing) => sum + billing.amount, 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Vendor Billing & Advertisement Costs</CardTitle>
            <p className="text-sm text-muted-foreground">
              Manage vendor payments and advertisement costs
            </p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
            setIsCreateDialogOpen(open);
            if (!open) {
              resetForm();
              setEditingBilling(null);
            }
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Vendor Bill
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingBilling ? 'Edit Vendor Bill' : 'Add New Vendor Bill'}
                </DialogTitle>
                <DialogDescription>
                  {editingBilling 
                    ? 'Update the vendor billing information'
                    : 'Add a new vendor bill for advertisement costs'
                  }
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="vendorName">Vendor Name</Label>
                  <Input
                    id="vendorName"
                    value={formData.vendorName}
                    onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                    placeholder="Vendor company name"
                  />
                </div>
                
                <div>
                  <Label htmlFor="adTitle">Advertisement Title</Label>
                  <Input
                    id="adTitle"
                    value={formData.adTitle}
                    onChange={(e) => setFormData({ ...formData, adTitle: e.target.value })}
                    placeholder="Related advertisement"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="amount">Amount (₹)</Label>
                    <Input
                      id="amount"
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="invoiceNumber">Invoice Number</Label>
                    <Input
                      id="invoiceNumber"
                      value={formData.invoiceNumber}
                      onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                      placeholder="INV-001"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="billingDate">Billing Date</Label>
                    <Input
                      id="billingDate"
                      type="date"
                      value={formData.billingDate}
                      onChange={(e) => setFormData({ ...formData, billingDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="dueDate">Due Date</Label>
                    <Input
                      id="dueDate"
                      type="date"
                      value={formData.dueDate}
                      onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="status">Payment Status</Label>
                  <Select 
                    value={formData.status} 
                    onValueChange={(value: 'pending' | 'paid' | 'overdue') => 
                      setFormData({ ...formData, status: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="overdue">Overdue</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex justify-end space-x-2 pt-4">
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSubmit}>
                    {editingBilling ? 'Update Bill' : 'Add Bill'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        
        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div className="bg-blue-50 p-3 rounded-lg">
            <div className="text-sm text-blue-600">Total Amount</div>
            <div className="text-lg font-semibold text-blue-900">₹{totalAmount.toLocaleString()}</div>
          </div>
          <div className="bg-green-50 p-3 rounded-lg">
            <div className="text-sm text-green-600">Paid Amount</div>
            <div className="text-lg font-semibold text-green-900">₹{paidAmount.toLocaleString()}</div>
          </div>
          <div className="bg-yellow-50 p-3 rounded-lg">
            <div className="text-sm text-yellow-600">Pending Amount</div>
            <div className="text-lg font-semibold text-yellow-900">₹{pendingAmount.toLocaleString()}</div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vendor Details</TableHead>
              <TableHead>Advertisement</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Billing Period</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vendorBilling.map((billing) => (
              <TableRow key={billing.id}>
                <TableCell>
                  <div>
                    <div className="font-medium">{billing.vendorName}</div>
                    <div className="text-sm text-muted-foreground">
                      Invoice: {billing.invoiceNumber}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="font-medium">{billing.adTitle}</div>
                </TableCell>
                <TableCell>
                  <div className="font-semibold">₹{billing.amount.toLocaleString()}</div>
                </TableCell>
                <TableCell>
                  <div className="text-sm">
                    <div>Billed: {new Date(billing.billingDate).toLocaleDateString()}</div>
                    <div className="text-muted-foreground">
                      Due: {new Date(billing.dueDate).toLocaleDateString()}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge className={getStatusBadge(billing.status)}>
                    {billing.status.charAt(0).toUpperCase() + billing.status.slice(1)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleEdit(billing)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleDelete(billing.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        
        {vendorBilling.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No vendor billing records found
          </div>
        )}
      </CardContent>
    </Card>
  );
};
