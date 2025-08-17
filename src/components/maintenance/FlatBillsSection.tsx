import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import FlatBillsTable from './FlatBillsTable';
import AddFlatBillDialog from './AddFlatBillDialog';
import type { SocietyMember } from '@/lib/database.types';

interface FlatBillsSectionProps {
  societyId: string;
  flatNumber?: string;
}

export default function FlatBillsSection({ societyId, flatNumber }: FlatBillsSectionProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { toast } = useToast();

  // Fetch society members for the add dialog
  const { data: members = [] } = useQuery({
    queryKey: ['society-members', societyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('society_members')
        .select('*')
        .eq('society_id', societyId)
        .order('flat_number');
      
      if (error) throw error;
      return data as any[];
    },
    enabled: !!societyId,
  });

  const handleDeleteFlatBill = async (billId: string) => {
    try {
      const { error } = await supabase
        .from('maintenance_flat_bill')
        .delete()
        .eq('id', billId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Flat bill deleted successfully',
      });
    } catch (error) {
      console.error('Error deleting flat bill:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete flat bill',
        variant: 'destructive',
      });
    }
  };

  const handleSuccess = () => {
    // This will trigger a refetch of the flat bills table
    toast({
      title: 'Success',
      description: 'Flat bill added successfully',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {flatNumber ? `Flat Bills - ${flatNumber}` : 'Flat Bills'}
          </h2>
          <p className="text-muted-foreground">
            Manage additional charges and bills for individual flats
          </p>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Flat Bill
        </Button>
      </div>

      <FlatBillsTable
        societyId={societyId}
        flatNumber={flatNumber}
        onDelete={handleDeleteFlatBill}
      />

      <AddFlatBillDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        societyId={societyId}
        members={members}
        onSuccess={handleSuccess}
      />
    </div>
  );
} 