
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { CsvImporter } from '@/components/data/CsvImporter';
import { Download, Upload } from 'lucide-react';

interface ImportMembersDialogProps {
  isOpen: boolean;
  onClose: () => void;
  societyId: string;
  onSuccess: () => void;
}

export default function ImportMembersDialog({
  isOpen,
  onClose,
  societyId,
  onSuccess
}: ImportMembersDialogProps) {
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);

  const handleImport = async (data: Record<string, any>[]) => {
    if (!data || data.length === 0) {
      toast({
        title: 'Error',
        description: 'No data to import',
        variant: 'destructive',
      });
      return;
    }

    setIsImporting(true);
    try {
      // Transform the data to match our database schema
      const transformedData = data.map((row) => ({
        society_id: societyId,
        flat_number: row.flat_number || '',
        wing_building_no: row.wing_building_no || '',
        flat_type: row.flat_type || '',
        flat_owner_name: row.flat_owner_name || '',
        tenant_name: row.tenant_name || '',
        phone: row.phone || '',
        email: row.email || '',
        owner_contact: row.owner_contact || '',
        tenant_contact: row.tenant_contact || '',
        member_type: row.member_type || 'owner',
        status: row.status || 'active',
        flat_area_sqft: parseFloat(row.flat_area_sqft) || 0,
        maintenance_charge: row.maintenance_charge === 'true' || row.maintenance_charge === true,
        parking_charges: row.parking_charges === 'true' || row.parking_charges === true,
        outstanding: row.outstanding === 'true' || row.outstanding === true,
        stilt: row.stilt === 'true' || row.stilt === true,
        four_wheelers: parseInt(row.four_wheelers) || 0,
        two_wheelers: parseInt(row.two_wheelers) || 0,
        has_pet: row.has_pet === 'true' || row.has_pet === true,
        has_maid: row.has_maid === 'true' || row.has_maid === true,
        has_share_certificate: row.has_share_certificate === 'true' || row.has_share_certificate === true,
        has_maintenance_receipt: row.has_maintenance_receipt === 'true' || row.has_maintenance_receipt === true,
        has_property_tax: row.has_property_tax === 'true' || row.has_property_tax === true,
        has_electricity_bill: row.has_electricity_bill === 'true' || row.has_electricity_bill === true,
        has_id_proof: row.has_id_proof === 'true' || row.has_id_proof === true,
        has_noc: row.has_noc === 'true' || row.has_noc === true,
        has_police_verification: row.has_police_verification === 'true' || row.has_police_verification === true,
        has_rent_agreement: row.has_rent_agreement === 'true' || row.has_rent_agreement === true,
        registration_number: row.registration_number || '',
        remarks: row.remarks || '',
      }));

      // Use the existing importSocietyMembers function from the client
      const result = await supabase
        .from('society_members')
        .insert(transformedData)
        .select();

      if (result.error) {
        throw result.error;
      }

      toast({
        title: 'Success',
        description: `Successfully imported ${data.length} members`,
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error importing members:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to import members',
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const downloadTemplate = () => {
    const headers = [
      'flat_number',
      'wing_building_no',
      'flat_type',
      'flat_owner_name',
      'tenant_name',
      'phone',
      'email',
      'owner_contact',
      'tenant_contact',
      'member_type',
      'status',
      'flat_area_sqft',
      'maintenance_charge',
      'parking_charges',
      'outstanding',
      'stilt',
      'four_wheelers',
      'two_wheelers',
      'has_pet',
      'has_maid',
      'has_share_certificate',
      'has_maintenance_receipt',
      'has_property_tax',
      'has_electricity_bill',
      'has_id_proof',
      'has_noc',
      'has_police_verification',
      'has_rent_agreement',
      'registration_number',
      'remarks'
    ];

    const sampleData = [
      'A-101',
      'A',
      '2BHK',
      'John Doe',
      '',
      '9876543210',
      'john@example.com',
      '9876543210',
      '',
      'owner',
      'active',
      '1000',
      'true',
      'true',
      'false',
      'false',
      '1',
      '1',
      'false',
      'true',
      'true',
      'true',
      'true',
      'true',
      'true',
      'false',
      'false',
      'false',
      'REG001',
      'Sample member'
    ];

    const csvContent = [headers.join(','), sampleData.join(',')].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'society_members_template.csv';
    link.click();
    URL.revokeObjectURL(url);

    toast({
      title: 'Template Downloaded',
      description: 'CSV template has been downloaded successfully',
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Import Members
          </DialogTitle>
          <DialogDescription>
            Upload a CSV file to import society members. Download the template first to see the required format.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Button
            variant="outline"
            onClick={downloadTemplate}
            className="w-full"
          >
            <Download className="h-4 w-4 mr-2" />
            Download CSV Template
          </Button>

          <CsvImporter
            onDataImported={handleImport}
            expectedColumns={[
              'flat_number',
              'wing_building_no',
              'flat_owner_name',
              'phone'
            ]}
            disabled={isImporting}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isImporting}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
