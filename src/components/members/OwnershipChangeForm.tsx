
import React, { useState } from 'react';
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
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Checkbox } from '@/components/ui/checkbox';

interface OwnershipChangeFormProps {
  isOpen: boolean;
  onClose: (refreshData: boolean) => void;
  societyMemberId: string;
  currentOwnerName: string;
}

const OwnershipChangeForm: React.FC<OwnershipChangeFormProps> = ({
  isOpen,
  onClose,
  societyMemberId,
  currentOwnerName
}) => {
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    owner_name: '',
    buying_date: new Date().toISOString().split('T')[0], // Today's date in YYYY-MM-DD
    has_documents: false,
  });
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };
  
  const handleCheckboxChange = (checked: boolean) => {
    setFormData({
      ...formData,
      has_documents: checked,
    });
  };
  
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    try {
      // First, update any existing ownership records to add transfer date (today)
      const today = new Date().toISOString().split('T')[0];
      
      // Check if there are any existing ownership records with null transfer_date
      const { data: existingRecords, error: fetchError } = await supabase
        .from('ownership_history')
        .select('id')
        .eq('society_member_id', societyMemberId)
        .is('transfer_date', null);
      
      if (fetchError) {
        throw fetchError;
      }
      
      // Update any existing "current owner" records to add transfer date
      if (existingRecords && existingRecords.length > 0) {
        const { error: updateError } = await supabase
          .from('ownership_history')
          .update({ transfer_date: today })
          .eq('society_member_id', societyMemberId)
          .is('transfer_date', null);
        
        if (updateError) {
          throw updateError;
        }
      }
      
      // Insert new ownership record
      const { error: insertError } = await supabase
        .from('ownership_history')
        .insert([{
          owner_name: formData.owner_name,
          buying_date: formData.buying_date,
          transfer_date: null, // null as this is the current owner
          has_documents: formData.has_documents,
          society_member_id: societyMemberId,
        }]);
      
      if (insertError) {
        throw insertError;
      }
      
      // Update society_member with new owner name
      const { error: updateMemberError } = await supabase
        .from('society_members')
        .update({
          flat_owner_name: formData.owner_name
        })
        .eq('id', societyMemberId);
      
      if (updateMemberError) {
        throw updateMemberError;
      }
      
      toast({
        title: "Ownership Updated",
        description: "Ownership has been transferred successfully.",
      });
      
      onClose(true);
    } catch (error) {
      console.error('Error changing ownership:', error);
      toast({
        title: "Error",
        description: "Failed to update ownership information.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Change Ownership</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Current Owner</Label>
              <Input
                value={currentOwnerName}
                disabled
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="owner_name">New Owner Name</Label>
              <Input
                id="owner_name"
                name="owner_name"
                value={formData.owner_name}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="buying_date">Buying Date</Label>
              <Input
                id="buying_date"
                name="buying_date"
                type="date"
                value={formData.buying_date}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="has_documents"
                checked={formData.has_documents}
                onCheckedChange={handleCheckboxChange}
              />
              <Label htmlFor="has_documents">Has Share Documents</Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onClose(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Change Ownership
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default OwnershipChangeForm;
