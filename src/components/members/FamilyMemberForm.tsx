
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
import { FamilyMember } from '@/lib/database.types';
import { addFamilyMember, deleteFamilyMember, getFamilyMembers } from '@/lib/database-operations';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Trash2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';

interface FamilyMemberFormProps {
  isOpen: boolean;
  onClose: (refreshData: boolean) => void;
  societyMemberId: string;
  familyMemberId?: string | null; // Added this prop to fix TypeScript error
}

const FamilyMemberForm: React.FC<FamilyMemberFormProps> = ({
  isOpen,
  onClose,
  societyMemberId,
  familyMemberId = null // Default to null if not provided
}) => {
  const { toast } = useToast();
  
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    sex: 'Male',
    relation: ''
  });
  
  const fetchFamilyMembers = async () => {
    setIsLoading(true);
    try {
      const data = await getFamilyMembers(societyMemberId);
      setFamilyMembers(data);
    } catch (error) {
      console.error('Error fetching family members:', error);
      toast({
        title: "Error",
        description: "Failed to load family members.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    if (isOpen && societyMemberId) {
      fetchFamilyMembers();
    }
  }, [isOpen, societyMemberId]);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSexChange = (value: string) => {
    setFormData(prev => ({ ...prev, sex: value }));
  };
  
  const handleAddMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!formData.name || !formData.age || !formData.relation) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const newMember = await addFamilyMember({
        name: formData.name,
        age: parseInt(formData.age),
        sex: formData.sex,
        relation: formData.relation,
        society_member_id: societyMemberId
      });
      
      setFamilyMembers(prev => [newMember, ...prev]);
      
      // Reset form
      setFormData({
        name: '',
        age: '',
        sex: 'Male',
        relation: ''
      });
      
      toast({
        title: "Success",
        description: "Family member added successfully."
      });
    } catch (error) {
      console.error('Error adding family member:', error);
      toast({
        title: "Error",
        description: "Failed to add family member.",
        variant: "destructive",
      });
    }
  };
  
  const handleDeleteMember = async (id: string) => {
    try {
      await deleteFamilyMember(id);
      setFamilyMembers(prev => prev.filter(member => member.id !== id));
      toast({
        title: "Success",
        description: "Family member removed successfully."
      });
    } catch (error) {
      console.error('Error removing family member:', error);
      toast({
        title: "Error",
        description: "Failed to remove family member.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Family Members</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleAddMember} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Name"
              />
            </div>
            
            <div>
              <Label htmlFor="age">Age</Label>
              <Input
                id="age"
                name="age"
                value={formData.age}
                onChange={handleInputChange}
                type="number"
                placeholder="Age"
                min="0"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="sex">Sex</Label>
              <Select 
                value={formData.sex} 
                onValueChange={handleSexChange}
              >
                <SelectTrigger id="sex">
                  <SelectValue placeholder="Select Sex" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="relation">Relation</Label>
              <Input
                id="relation"
                name="relation"
                value={formData.relation}
                onChange={handleInputChange}
                placeholder="e.g. Spouse, Son, Daughter"
              />
            </div>
          </div>
          
          <Button type="submit" className="w-full">Add Family Member</Button>
        </form>
        
        <div className="border rounded-md mt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Age</TableHead>
                <TableHead>Sex</TableHead>
                <TableHead>Relation</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">Loading...</TableCell>
                </TableRow>
              ) : familyMembers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">No family members added yet</TableCell>
                </TableRow>
              ) : (
                familyMembers.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>{member.name}</TableCell>
                    <TableCell>{member.age}</TableCell>
                    <TableCell>{member.sex}</TableCell>
                    <TableCell>{member.relation}</TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDeleteMember(member.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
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

export default FamilyMemberForm;
