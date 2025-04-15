
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import Papa from 'papaparse';
import { toast } from 'sonner';
import { supabase, importSocietyMembers, exportSocietyMembersTemplate, registerMemberAsUser } from '@/integrations/supabase/client';
import { importFromCSV, exportToCSV } from '@/utils/csvUtils';
import { SocietyMember } from '@/lib/database.types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Define the interface for member CSV data
interface MemberCsvData {
  flat_number: string;
  wing_building_no?: string;
  flat_owner_name?: string;
  owner_contact?: string;
  tenant_name?: string;
  tenant_contact?: string;
  phone: string;
  email?: string;
  flat_type?: string;
  flat_area_sqft?: string;
  has_share_certificate?: string;
  has_maid?: string;
  has_pet?: string;
  two_wheelers?: string;
  four_wheelers?: string;
  stilt?: string;
  member_type?: string;
  [key: string]: string | undefined;
}

interface Society {
  id: string;
  name: string;
}

interface ImportMembersDialogProps {
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  societyId: string;
  onSuccess: () => void;
  enableSocietySelection?: boolean;
}

const ImportMembersDialog: React.FC<ImportMembersDialogProps> = ({
  isOpen,
  setIsOpen,
  societyId,
  onSuccess,
  enableSocietySelection = false,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [selectedSocietyId, setSelectedSocietyId] = useState<string>(societyId || '');

  // Fetch societies for the selection dropdown
  useEffect(() => {
    const fetchSocieties = async () => {
      try {
        const { data, error } = await supabase
          .from('societies')
          .select('id, name')
          .order('name');
        
        if (error) throw error;
        if (data) setSocieties(data);
      } catch (error) {
        console.error('Error fetching societies:', error);
      }
    };

    if (enableSocietySelection) {
      fetchSocieties();
    }
  }, [enableSocietySelection]);

  // Update the selected society when societyId prop changes
  useEffect(() => {
    if (societyId) {
      setSelectedSocietyId(societyId);
    }
  }, [societyId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const downloadTemplate = async () => {
    try {
      // Get society name for the template
      const { data: societyData, error: societyError } = await supabase
        .from('societies')
        .select('name')
        .eq('id', selectedSocietyId)
        .single();
      
      if (societyError) throw societyError;
      
      const societyName = societyData.name || 'Society';
      const template = exportSocietyMembersTemplate();
      exportToCSV(template, `${societyName.replace(/\s+/g, '_')}_members_template`);
    } catch (error) {
      console.error('Error downloading template:', error);
      toast.error('Failed to download template');
    }
  };

  const handleSocietyChange = (value: string) => {
    setSelectedSocietyId(value);
  };

  const handleImport = async () => {
    if (!file || !selectedSocietyId) {
      toast.error('Please select both a society and a file to import');
      return;
    }
    
    try {
      setIsLoading(true);
      
      // Get the branch ID for the society
      const { data: societyData, error: societyError } = await supabase
        .from('societies')
        .select('branch_id')
        .eq('id', selectedSocietyId)
        .single();
      
      if (societyError) throw societyError;
      const branchId = societyData.branch_id;
      
      // Parse CSV file
      Papa.parse<MemberCsvData>(file, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          try {
            // First import the members
            const { data, success } = await importSocietyMembers(selectedSocietyId, results.data);
            
            if (!success) {
              throw new Error('Failed to import members');
            }
            
            // Then create auth users for members with emails
            setIsUploading(true);
            let createdCount = 0;
            let skippedCount = 0;
            
            // Process each member with an email to create auth users
            for (const member of results.data) {
              if (member.email) {
                const memberName = member.flat_owner_name || 
                               member.tenant_name || 
                               `Member ${member.flat_number}`;
                
                // Register the member as a user
                const { error: userError } = await registerMemberAsUser({
                  email: member.email,
                  name: memberName,
                  branch_id: branchId,
                  society_id: selectedSocietyId,
                  role: 'MEMBER'
                });
                
                if (userError) {
                  console.warn(`Couldn't create user account for ${member.email}:`, userError);
                  skippedCount++;
                } else {
                  createdCount++;
                }
              }
            }
            
            toast.success(`Successfully imported ${results.data.length} members!`);
            
            if (createdCount > 0) {
              toast.info(`Created ${createdCount} member login accounts with default password: Pass@123`);
            }
            
            if (skippedCount > 0) {
              toast.warning(`Couldn't create ${skippedCount} member login accounts. See console for details.`);
            }
            
            setFile(null);
            setIsOpen(false);
            onSuccess();
          } catch (error) {
            console.error('Error importing members:', error);
            toast.error('Failed to import members');
          } finally {
            setIsLoading(false);
            setIsUploading(false);
          }
        },
        error: (error) => {
          console.error('Error parsing CSV:', error);
          toast.error('Failed to parse CSV file');
          setIsLoading(false);
        }
      });
    } catch (error) {
      console.error('Error in import process:', error);
      toast.error('Failed to import members');
      setIsLoading(false);
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Import Society Members</DialogTitle>
          <DialogDescription>
            Upload a CSV file containing member details for the selected society.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Society selector */}
          {enableSocietySelection && (
            <div className="mb-4">
              <label htmlFor="society-selector" className="block text-sm font-medium mb-1">
                Select Society
              </label>
              <Select 
                value={selectedSocietyId} 
                onValueChange={handleSocietyChange}
                disabled={!!societyId || societies.length === 0}
              >
                <SelectTrigger className="w-full" id="society-selector">
                  <SelectValue placeholder="Select a society" />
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
          )}
          
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              Download the template to see the required format
            </p>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={downloadTemplate}
              disabled={!selectedSocietyId}
            >
              Download Template
            </Button>
          </div>
          
          <div className="border-2 border-dashed rounded-md p-6 text-center">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
              id="csv-upload"
            />
            {file ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(file.size / 1024).toFixed(2)} KB
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setFile(null)}
                >
                  Change File
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-sm font-medium">
                    Drag and drop your CSV file, or click to browse
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Maximum file size: 5MB
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => document.getElementById('csv-upload')?.click()}
                >
                  Select File
                </Button>
              </div>
            )}
          </div>
          
          <div className="text-sm text-muted-foreground space-y-2">
            <p>Bulk import will:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Add all members from the CSV to this society</li>
              <li>For members with email addresses, create login accounts automatically with password: Pass@123</li>
              <li>Skip duplicates if they exist</li>
            </ul>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isLoading || isUploading}>
            Cancel
          </Button>
          <Button 
            onClick={handleImport} 
            disabled={!file || !selectedSocietyId || isLoading || isUploading}
          >
            {isLoading 
              ? 'Importing...' 
              : isUploading 
                ? 'Creating user accounts...' 
                : 'Import Members'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ImportMembersDialog;
