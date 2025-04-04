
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
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { FamilyMember } from './MemberDetailDialog';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface FamilyMemberFormProps {
  isOpen: boolean;
  onClose: (refreshData: boolean) => void;
  societyMemberId: string;
  familyMember: FamilyMember | null;
}

const FamilyMemberForm: React.FC<FamilyMemberFormProps> = ({
  isOpen,
  onClose,
  societyMemberId,
  familyMember
}) => {
  const { toast } = useToast();
  const isEditing = !!familyMember;
  
  const [formData, setFormData] = useState<Partial<FamilyMember>>({
    name: '',
    age: 0,
    sex: 'Male',
    relation: 'Self',
    society_member_id: societyMemberId,
  });
  
  useEffect(() => {
    if (familyMember) {
      setFormData({
        ...familyMember,
      });
    }
  }, [familyMember]);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'age' ? parseInt(value, 10) || 0 : value,
    });
  };
  
  const handleSelectChange = (name: string, value: string) => {
    setFormData({
      ...formData,
      [name]: value,
    });
  };
  
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    try {
      let result;
      
      if (isEditing && familyMember) {
        // Update existing family member
        result = await supabase
          .from('family_members')
          .update({
            name: formData.name,
            age: formData.age,
            sex: formData.sex,
            relation: formData.relation,
          })
          .eq('id', familyMember.id);
      } else {
        // Create new family member
        result = await supabase
          .from('family_members')
          .insert([{
            name: formData.name,
            age: formData.age,
            sex: formData.sex,
            relation: formData.relation,
            society_member_id: societyMemberId,
          }]);
      }
      
      if (result.error) {
        throw result.error;
      }
      
      toast({
        title: isEditing ? "Member Updated" : "Member Added",
        description: isEditing
          ? "Family member has been updated successfully."
          : "New family member has been added successfully.",
      });
      
      onClose(true);
    } catch (error) {
      console.error('Error saving family member:', error);
      toast({
        title: "Error",
        description: "Failed to save family member.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Family Member' : 'Add Family Member'}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="age">Age</Label>
              <Input
                id="age"
                name="age"
                type="number"
                value={formData.age}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="sex">Gender</Label>
              <Select 
                value={formData.sex} 
                onValueChange={(value) => handleSelectChange('sex', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="relation">Relation</Label>
              <Select 
                value={formData.relation} 
                onValueChange={(value) => handleSelectChange('relation', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Relation" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Self">Self</SelectItem>
                  <SelectItem value="Spouse">Spouse</SelectItem>
                  <SelectItem value="Son">Son</SelectItem>
                  <SelectItem value="Daughter">Daughter</SelectItem>
                  <SelectItem value="Father">Father</SelectItem>
                  <SelectItem value="Mother">Mother</SelectItem>
                  <SelectItem value="Brother">Brother</SelectItem>
                  <SelectItem value="Sister">Sister</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onClose(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {isEditing ? 'Update' : 'Add'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default FamilyMemberForm;
