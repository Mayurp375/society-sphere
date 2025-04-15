
import React, { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import CsvImporter from '@/components/data/CsvImporter';

export interface BulkUserImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onUsersImported?: () => void;
  societyId?: string;
}

type UserImportData = {
  name: string;
  email: string;
  phone: string;
  role: string;
  wing_building_no: string;
  flat_number: string;
  password?: string;
};

const BulkUserImportDialog = ({ isOpen, onClose, onUsersImported, societyId }: BulkUserImportDialogProps) => {
  const [selectedSociety, setSelectedSociety] = useState<string>(societyId || '');
  
  const { data: userData } = useQuery({
    queryKey: ['user-info-for-bulk-import'],
    queryFn: async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) return null;
      
      const { data, error } = await supabase
        .from('auth_users')
        .select('*')
        .eq('id', sessionData.session.user.id)
        .single();

      if (error) throw error;
      return data;
    },
  });
  
  // Initialize selectedSociety with the societyId prop when it changes
  useEffect(() => {
    if (societyId) {
      setSelectedSociety(societyId);
    }
  }, [societyId]);
  
  const { data: societies, isLoading: loadingSocieties } = useQuery({
    queryKey: ['societies-for-bulk-import', userData?.branch_id],
    queryFn: async () => {
      let query = supabase.from('societies').select('*');
      
      // Filter societies by branch_id if the user has one
      if (userData?.branch_id) {
        query = query.eq('branch_id', userData.branch_id);
      }
      
      const { data, error } = await query.order('name');

      if (error) throw error;
      return data;
    },
    enabled: !!userData
  });

  const validateImport = (data: any[]) => {
    const requiredFields = ['name', 'email', 'phone', 'flat_number', 'wing_building_no'];
    const valid = data.every(row => 
      requiredFields.every(field => row[field] && row[field].toString().trim() !== '')
    );
    
    if (!selectedSociety) {
      return { 
        valid: false, 
        message: 'Please select a society first'
      };
    }
    
    return { 
      valid, 
      message: valid ? '' : 'Some records are missing required fields (name, email, phone, flat number, or wing/building)'
    };
  };

  const handleBulkImport = async (data: UserImportData[]) => {
    if (!selectedSociety) {
      toast.error('Please select a society first');
      return;
    }
    
    try {
      for (const user of data) {
        // Create auth user
        const { data: authUserData, error: authUserError } = await supabase
          .from('auth_users')
          .insert([{
            email: user.email,
            name: user.name,
            phone: user.phone,
            role: user.role || 'MEMBER',
            password: user.password || 'Pass@123',
            active: true,
            branch_id: userData?.branch_id || null
          }])
          .select();
          
        if (authUserError) {
          console.error('Error creating auth user:', authUserError);
          continue;
        }
        
        if (!authUserData || authUserData.length === 0) {
          console.error('Failed to create user account for', user.email);
          continue;
        }
        
        const authUserId = authUserData[0].id;
        
        // Create society member
        const { error: memberError } = await supabase
          .from('society_members')
          .insert([{
            auth_user_id: authUserId,
            society_id: selectedSociety,
            flat_number: user.flat_number,
            wing_building_no: user.wing_building_no,
            flat_owner_name: user.name,
            phone: user.phone,
            email: user.email,
            member_type: 'owner',
            status: 'active'
          }]);
          
        if (memberError) {
          console.error('Error creating society member:', memberError);
        }
      }
      
      toast.success(`Successfully imported ${data.length} users`);
      onClose();
      if (onUsersImported) onUsersImported();
    } catch (error: any) {
      console.error('Import error:', error);
      toast.error('Failed to import users. Please check the data format and try again.');
    }
  };

  const getImportTemplate = () => {
    return [
      {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '9876543210',
        role: 'MEMBER',
        wing_building_no: 'A',
        flat_number: '101',
        password: 'Pass@123'
      }
    ];
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Bulk Import Users</DialogTitle>
          <DialogDescription>
            Upload a CSV file with user data to create multiple users at once
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="society">Society</Label>
            <Select
              value={selectedSociety}
              onValueChange={setSelectedSociety}
              disabled={!!societyId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select society" />
              </SelectTrigger>
              <SelectContent>
                {loadingSocieties ? (
                  <SelectItem value="loading" disabled>
                    Loading...
                  </SelectItem>
                ) : societies?.map((society) => (
                  <SelectItem key={society.id} value={society.id}>
                    {society.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <CsvImporter
            onImport={handleBulkImport}
            validationFn={validateImport}
          />
          
          <div className="pt-4">
            <Button 
              variant="outline" 
              onClick={() => {
                const template = getImportTemplate();
                const headers = ['name', 'email', 'phone', 'role', 'wing_building_no', 'flat_number', 'password'];
                const csvContent = [
                  headers.join(','),
                  ...template.map(row => Object.values(row).join(','))
                ].join('\n');
                
                const blob = new Blob([
                  new Uint8Array([0xEF, 0xBB, 0xBF]), // UTF-8 BOM
                  csvContent
                ], { type: 'text/csv;charset=utf-8' });
                
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'users_import_template.csv';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              }}
              className="w-full"
            >
              Download Template
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BulkUserImportDialog;
