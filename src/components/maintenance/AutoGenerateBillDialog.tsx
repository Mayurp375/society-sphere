
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { BillGenerationForm } from "./auto-generate-bill/BillGenerationForm";
import { MemberSelectionSection } from "./auto-generate-bill/MemberSelectionSection";
import { useBillGeneration } from "./auto-generate-bill/hooks/useBillGeneration";
import { useAutoGenerateBillData } from "./auto-generate-bill/hooks/useAutoGenerateBillData";
import { format } from "date-fns";

interface AutoGenerateBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
}

export const AutoGenerateBillDialog: React.FC<AutoGenerateBillDialogProps> = ({
  open,
  onOpenChange,
  societyId,
}) => {
  const { members, charges, isLoading } = useAutoGenerateBillData(societyId);
  
  const [formData, setFormData] = useState({
    generationMonth: format(new Date(), 'yyyy-MM'),
    billDate: format(new Date(), 'yyyy-MM-dd'),
    dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    batchName: `Monthly Bills - ${format(new Date(), 'MMMM yyyy')}`,
    notes: '',
  });

  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  const { generateBills, isGenerating } = useBillGeneration(societyId, () => {
    onOpenChange(false);
    setSelectedMembers([]);
    setFormData({
      generationMonth: format(new Date(), 'yyyy-MM'),
      billDate: format(new Date(), 'yyyy-MM-dd'),
      dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
      batchName: `Monthly Bills - ${format(new Date(), 'MMMM yyyy')}`,
      notes: '',
    });
  });

  const handleFormDataChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleMemberSelectionChange = (memberId: string, checked: boolean) => {
    if (checked) {
      setSelectedMembers(prev => [...prev, memberId]);
    } else {
      setSelectedMembers(prev => prev.filter(id => id !== memberId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedMembers(members.map(member => member.id));
    } else {
      setSelectedMembers([]);
    }
  };

  const handleGenerate = () => {
    generateBills(formData, selectedMembers, members, charges);
  };

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <div className="flex items-center justify-center p-6">
            <div className="text-center">Loading...</div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Auto Generate Bills</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <BillGenerationForm
            formData={formData}
            onFormDataChange={handleFormDataChange}
          />

          <Separator />

          <div>
            <h3 className="text-lg font-medium mb-4">Select Members</h3>
            <MemberSelectionSection
              members={members}
              selectedMembers={selectedMembers}
              onMemberSelectionChange={handleMemberSelectionChange}
              onSelectAll={handleSelectAll}
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isGenerating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || selectedMembers.length === 0}
            >
              {isGenerating ? 'Generating...' : `Generate Bills (${selectedMembers.length})`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
