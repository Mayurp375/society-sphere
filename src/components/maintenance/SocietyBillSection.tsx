
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Building } from 'lucide-react';
import SocietyMaintenanceBillDialog from './SocietyMaintenanceBillDialog';
import type { SocietyMember } from '@/lib/database.types';

interface SocietyBillSectionProps {
  societyId: string;
  members: SocietyMember[];
  onBillCreated?: () => void;
}

export default function SocietyBillSection({ 
  societyId, 
  members, 
  onBillCreated 
}: SocietyBillSectionProps) {
  const [showSocietyBillDialog, setShowSocietyBillDialog] = useState(false);

  const handleBillSuccess = () => {
    onBillCreated?.();
    setShowSocietyBillDialog(false);
  };

  return (
    <>
      <Button
        onClick={() => setShowSocietyBillDialog(true)}
        className="flex items-center gap-2"
      >
        <Building className="h-4 w-4" />
        Add Society Common Bill
      </Button>

      <SocietyMaintenanceBillDialog
        open={showSocietyBillDialog}
        onOpenChange={setShowSocietyBillDialog}
        societyId={societyId}
        members={members}
        onSuccess={handleBillSuccess}
      />
    </>
  );
}
