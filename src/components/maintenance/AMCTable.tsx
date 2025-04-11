
import React, { useState } from 'react';
import { format, differenceInDays } from 'date-fns';
import { 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Edit, 
  Eye, 
  RefreshCw 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { type AnnualMaintenanceContract } from '@/lib/database.types';
import { updateAnnualMaintenanceContract } from '@/lib/database-operations';
import { toast } from 'sonner';

interface AMCTableProps {
  contracts: AnnualMaintenanceContract[];
  onRefresh: () => void;
}

const AMCTable: React.FC<AMCTableProps> = ({ contracts, onRefresh }) => {
  const [selectedContract, setSelectedContract] = useState<AnnualMaintenanceContract | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [isRenewing, setIsRenewing] = useState(false);

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'expired':
        return 'bg-red-500';
      case 'pending_renewal':
        return 'bg-amber-500';
      default:
        return 'bg-gray-500';
    }
  };
  
  const getDaysRemaining = (endDate: string) => {
    const end = new Date(endDate);
    const today = new Date();
    return differenceInDays(end, today);
  };
  
  const getBadgeForDaysRemaining = (days: number) => {
    if (days < 0) {
      return <Badge variant="destructive">Expired</Badge>;
    } else if (days <= 15) {
      return <Badge variant="destructive" className="bg-amber-500">Expiring Soon</Badge>;
    } else if (days <= 30) {
      return <Badge variant="outline" className="border-amber-500 text-amber-500">Renewal Due</Badge>;
    } else {
      return <Badge variant="outline" className="border-green-500 text-green-500">Active</Badge>;
    }
  };

  const showContractDetails = (contract: AnnualMaintenanceContract) => {
    setSelectedContract(contract);
    setDetailsOpen(true);
  };

  const handleRenewContract = async (id: string, endDate: string) => {
    setIsRenewing(true);
    try {
      // Calculate new end date (1 year from current end date)
      const currentEndDate = new Date(endDate);
      const newEndDate = new Date(currentEndDate);
      newEndDate.setFullYear(newEndDate.getFullYear() + 1);
      
      await updateAnnualMaintenanceContract(id, {
        start_date: currentEndDate.toISOString(),
        end_date: newEndDate.toISOString(),
        status: 'active',
      });
      
      toast.success('Contract renewed successfully');
      onRefresh();
    } catch (error) {
      console.error('Error renewing contract:', error);
      toast.error('Failed to renew contract');
    } finally {
      setIsRenewing(false);
    }
  };

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vendor Name</TableHead>
              <TableHead>Service Type</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>End Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Value (₹)</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contracts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  No AMC contracts found. Add your first AMC vendor.
                </TableCell>
              </TableRow>
            ) : (
              contracts.map((contract) => {
                const daysRemaining = getDaysRemaining(contract.end_date);
                
                return (
                  <TableRow key={contract.id}>
                    <TableCell className="font-medium">{contract.vendor_name}</TableCell>
                    <TableCell>{contract.service_type}</TableCell>
                    <TableCell>{format(new Date(contract.start_date), 'dd MMM yyyy')}</TableCell>
                    <TableCell>{format(new Date(contract.end_date), 'dd MMM yyyy')}</TableCell>
                    <TableCell>
                      {getBadgeForDaysRemaining(daysRemaining)}
                    </TableCell>
                    <TableCell>{contract.contract_value.toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => showContractDetails(contract)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        
                        {daysRemaining < 30 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-amber-500 hover:text-amber-600 hover:bg-amber-50"
                            disabled={isRenewing}
                            onClick={() => handleRenewContract(contract.id, contract.end_date)}
                          >
                            <RefreshCw className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      
      {/* Contract Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Contract Details</DialogTitle>
            <DialogDescription>
              Detailed information about the maintenance contract
            </DialogDescription>
          </DialogHeader>
          
          {selectedContract && (
            <div className="space-y-4">
              <div className="flex justify-between">
                <div>
                  <h3 className="text-lg font-semibold">{selectedContract.vendor_name}</h3>
                  <p className="text-sm text-muted-foreground">{selectedContract.service_type}</p>
                </div>
                <Badge 
                  className={getStatusBadgeColor(selectedContract.status)}
                >
                  {selectedContract.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>
              
              <div className="border rounded-lg p-4 space-y-3">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Description</h4>
                  <p>{selectedContract.description}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Contract Period</h4>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>{format(new Date(selectedContract.start_date), 'dd MMM yyyy')}</span>
                      <span>to</span>
                      <span>{format(new Date(selectedContract.end_date), 'dd MMM yyyy')}</span>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Contract Value</h4>
                    <p>₹{selectedContract.contract_value.toLocaleString()}</p>
                  </div>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Payment Terms</h4>
                  <p>{selectedContract.payment_terms || 'Not specified'}</p>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Contact Information</h4>
                  <p>Person: {selectedContract.contact_person || 'Not specified'}</p>
                  <p>Phone: {selectedContract.contact_phone || 'Not specified'}</p>
                  <p>Email: {selectedContract.contact_email || 'Not specified'}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AMCTable;
