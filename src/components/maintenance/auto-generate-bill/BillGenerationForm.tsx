
import React from 'react';
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";

interface BillGenerationFormProps {
  formData: {
    generationMonth: string;
    billDate: string;
    dueDate: string;
    batchName: string;
    notes: string;
  };
  onFormDataChange: (field: string, value: string) => void;
}

export const BillGenerationForm: React.FC<BillGenerationFormProps> = ({
  formData,
  onFormDataChange,
}) => {
  const currentDate = format(new Date(), 'yyyy-MM-dd');
  const currentMonth = format(new Date(), 'yyyy-MM');

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="generationMonth">Generation Month *</Label>
        <Input
          id="generationMonth"
          type="month"
          value={formData.generationMonth}
          onChange={(e) => onFormDataChange('generationMonth', e.target.value)}
          max={currentMonth}
          required
        />
      </div>

      <div>
        <Label htmlFor="billDate">Bill Date *</Label>
        <Input
          id="billDate"
          type="date"
          value={formData.billDate}
          onChange={(e) => onFormDataChange('billDate', e.target.value)}
          min={currentDate}
          required
        />
      </div>

      <div>
        <Label htmlFor="dueDate">Due Date *</Label>
        <Input
          id="dueDate"
          type="date"
          value={formData.dueDate}
          onChange={(e) => onFormDataChange('dueDate', e.target.value)}
          min={formData.billDate || currentDate}
          required
        />
      </div>

      <div>
        <Label htmlFor="batchName">Batch Name *</Label>
        <Input
          id="batchName"
          type="text"
          value={formData.batchName}
          onChange={(e) => onFormDataChange('batchName', e.target.value)}
          placeholder="e.g., Monthly Bills - January 2024"
          required
        />
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => onFormDataChange('notes', e.target.value)}
          placeholder="Any additional notes for this batch generation"
        />
      </div>
    </div>
  );
};
