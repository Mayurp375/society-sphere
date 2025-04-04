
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
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

interface RoleChangeFormProps {
  isOpen: boolean;
  onClose: (refreshData: boolean) => void;
  societyMemberId: string;
  currentRole: string;
}

const RoleChangeForm: React.FC<RoleChangeFormProps> = ({
  isOpen,
  onClose,
  societyMemberId,
  currentRole
}) => {
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    role: 'Regular Member',
    remarks: '',
  });
  
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      remarks: e.target.value,
    });
  };
  
  const handleSelectChange = (value: string) => {
    setFormData({
      ...formData,
      role: value,
    });
  };
  
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // Don't do anything if the role hasn't changed
    if (formData.role === currentRole) {
      toast({
        title: "No Change",
        description: "The selected role is the same as the current role.",
      });
      onClose(false);
      return;
    }
    
    try {
      // Insert new role history entry
      const today = new Date().toISOString();
      
      // Use the role_history table that was just created
      const { error } = await supabase.rpc('insert_role_history', {
        p_society_member_id: societyMemberId,
        p_role: formData.role,
        p_date: today,
        p_remarks: formData.remarks || null
      });
      
      if (error) {
        // If the rpc function isn't available yet, use direct insert
        const insertResult = await supabase
          .from('role_history')
          .insert({
            society_member_id: societyMemberId,
            role: formData.role,
            date: today,
            remarks: formData.remarks || null
          });
          
        if (insertResult.error) throw insertResult.error;
      }
      
      // Also update the society_member record with the new role
      const { error: updateError } = await supabase
        .from('society_members')
        .update({ member_type: formData.role })
        .eq('id', societyMemberId);
        
      if (updateError) throw updateError;
      
      toast({
        title: "Role Updated",
        description: "Member's role has been updated successfully.",
      });
      
      onClose(true);
    } catch (error) {
      console.error('Error changing role:', error);
      toast({
        title: "Error",
        description: "Failed to update member's role.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Change Role</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Current Role</Label>
              <Input
                value={currentRole}
                disabled
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="role">New Role</Label>
              <Select 
                value={formData.role} 
                onValueChange={handleSelectChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Regular Member">Regular Member</SelectItem>
                  <SelectItem value="Committee Member">Committee Member</SelectItem>
                  <SelectItem value="SCT">SCT</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="remarks">Remarks</Label>
              <Textarea
                id="remarks"
                value={formData.remarks}
                onChange={handleTextChange}
                placeholder="Optional notes about this role change"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onClose(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={formData.role === currentRole}>
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default RoleChangeForm;
