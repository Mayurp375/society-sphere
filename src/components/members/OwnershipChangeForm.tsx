
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { OwnershipHistory } from '@/lib/database.types';
import { addOwnershipRecord, getOwnershipHistory, updateOwnershipRecord } from '@/lib/database-operations';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';

interface OwnershipChangeFormProps {
  isOpen: boolean;
  onClose: (refreshData: boolean) => void;
  societyMemberId: string;
  currentOwnerName?: string;
}

// Extend the OwnershipHistory type for our internal usage to include the status field
interface ExtendedOwnershipHistory extends OwnershipHistory {
  status?: string;
}

const OwnershipChangeForm: React.FC<OwnershipChangeFormProps> = ({
  isOpen,
  onClose,
  societyMemberId,
  currentOwnerName = '' // Default to empty string if not provided
}) => {
  const { toast } = useToast();
  
  const [ownershipHistory, setOwnershipHistory] = useState<ExtendedOwnershipHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    owner_name: '',
    buying_date: '',
    has_documents: false
  });
  
  const fetchOwnershipHistory = async () => {
    setIsLoading(true);
    try {
      const data = await getOwnershipHistory(societyMemberId);
      setOwnershipHistory(data);
    } catch (error) {
      console.error('Error fetching ownership history:', error);
      toast({
        title: "Error",
        description: "Failed to load ownership history.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    if (isOpen && societyMemberId) {
      fetchOwnershipHistory();
    }
  }, [isOpen, societyMemberId]);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleAddOwnership = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!formData.owner_name || !formData.buying_date) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const newRecord = await addOwnershipRecord({
        owner_name: formData.owner_name,
        buying_date: formData.buying_date,
        transfer_date: null,
        has_documents: formData.has_documents,
        society_member_id: societyMemberId
      });
      
      // If there are previous ownership records, update the latest one with a transfer date
      if (ownershipHistory.length > 0) {
        const latestRecord = ownershipHistory[0];
        await updateOwnershipRecord(latestRecord.id, {
          transfer_date: formData.buying_date
        });
      }
      
      await fetchOwnershipHistory();
      
      // Reset form
      setFormData({
        owner_name: '',
        buying_date: '',
        has_documents: false
      });
      
      toast({
        title: "Success",
        description: "Ownership record added successfully."
      });
    } catch (error) {
      console.error('Error adding ownership record:', error);
      toast({
        title: "Error",
        description: "Failed to add ownership record.",
        variant: "destructive",
      });
    }
  };
  
  const handleUpdateTransferDate = async (id: string, transferDate: string) => {
    try {
      await updateOwnershipRecord(id, {
        transfer_date: transferDate
      });
      await fetchOwnershipHistory();
      toast({
        title: "Success",
        description: "Transfer date updated successfully."
      });
    } catch (error) {
      console.error('Error updating transfer date:', error);
      toast({
        title: "Error",
        description: "Failed to update transfer date.",
        variant: "destructive",
      });
    }
  };
  
  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString();
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Ownership History</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleAddOwnership} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="owner_name">Owner Name</Label>
              <Input
                id="owner_name"
                name="owner_name"
                value={formData.owner_name}
                onChange={handleInputChange}
                placeholder="Owner's Name"
              />
            </div>
            
            <div>
              <Label htmlFor="buying_date">Buying Date</Label>
              <Input
                id="buying_date"
                name="buying_date"
                value={formData.buying_date}
                onChange={handleInputChange}
                type="date"
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="has_documents" 
              checked={formData.has_documents}
              onCheckedChange={(checked) => 
                setFormData(prev => ({ ...prev, has_documents: checked === true }))
              }
            />
            <Label htmlFor="has_documents">Has Share Documents</Label>
          </div>
          
          <Button type="submit" className="w-full">Add Ownership Record</Button>
        </form>
        
        <div className="border rounded-md mt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Owner Name</TableHead>
                <TableHead>Buying Date</TableHead>
                <TableHead>Transfer Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Documents</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">Loading...</TableCell>
                </TableRow>
              ) : ownershipHistory.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">No ownership records found</TableCell>
                </TableRow>
              ) : (
                ownershipHistory.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>{record.owner_name}</TableCell>
                    <TableCell>{formatDate(record.buying_date)}</TableCell>
                    <TableCell>{formatDate(record.transfer_date)}</TableCell>
                    <TableCell>
                      {record.transfer_date ? 'Sold' : 'Current'}
                    </TableCell>
                    <TableCell>{record.has_documents ? 'Yes' : 'No'}</TableCell>
                    <TableCell>
                      {!record.transfer_date && record.id !== ownershipHistory[0]?.id && (
                        <div className="flex items-center space-x-2">
                          <Input 
                            type="date" 
                            className="w-32"
                            max={new Date().toISOString().split('T')[0]}
                            onChange={(e) => {
                              if (e.target.value) {
                                handleUpdateTransferDate(record.id, e.target.value);
                              }
                            }}
                          />
                          <Button size="sm">Set</Button>
                        </div>
                      )}
                      {!record.transfer_date && record.id === ownershipHistory[0]?.id && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            // Pre-fill the ownership form with the next owner data
                            setFormData(prev => ({
                              ...prev,
                              owner_name: '',
                              buying_date: new Date().toISOString().split('T')[0]
                            }));
                            toast({
                              title: "Transfer Ownership",
                              description: "Please fill in the new owner details below",
                            });
                          }}
                        >
                          Transfer
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onClose(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default OwnershipChangeForm;
