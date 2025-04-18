
import React, { useState, useEffect } from 'react';
import { DocumentRange } from '@/lib/database.types';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface DocumentRangeDialogProps {
  isOpen: boolean;
  onClose: () => void;
  societyId: string;
}

const DOCUMENT_TYPES = [
  'share_certificate',
  'property_tax',
  'maintenance_receipt',
  'electricity_bill',
  'id_proof',
  'police_verification'
];

export const DocumentRangeDialog = ({ isOpen, onClose, societyId }: DocumentRangeDialogProps) => {
  const [ranges, setRanges] = useState<DocumentRange[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [startNumber, setStartNumber] = useState('');
  const [endNumber, setEndNumber] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchRanges();
    }
  }, [isOpen, societyId]);

  const fetchRanges = async () => {
    try {
      const { data, error } = await supabase
        .from('document_ranges')
        .select('*')
        .eq('society_id', societyId);

      if (error) throw error;
      setRanges(data || []);
    } catch (error) {
      console.error('Error fetching ranges:', error);
      toast.error('Failed to load document ranges');
    }
  };

  const handleSave = async () => {
    if (!selectedType || !startNumber || !endNumber) {
      toast.error('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('document_ranges')
        .upsert({
          society_id: societyId,
          document_type: selectedType,
          start_number: startNumber,
          end_number: endNumber
        }, {
          onConflict: 'society_id,document_type'
        });

      if (error) throw error;
      
      toast.success('Document range updated successfully');
      fetchRanges();
      resetForm();
    } catch (error) {
      console.error('Error saving range:', error);
      toast.error('Failed to save document range');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedType('');
    setStartNumber('');
    setEndNumber('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manage Document Ranges</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Select value={selectedType} onValueChange={setSelectedType}>
            <SelectTrigger>
              <SelectValue placeholder="Select document type" />
            </SelectTrigger>
            <SelectContent>
              {DOCUMENT_TYPES.map(type => (
                <SelectItem key={type} value={type}>
                  {type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="grid grid-cols-2 gap-4">
            <Input
              placeholder="Start Number"
              value={startNumber}
              onChange={(e) => setStartNumber(e.target.value)}
            />
            <Input
              placeholder="End Number"
              value={endNumber}
              onChange={(e) => setEndNumber(e.target.value)}
            />
          </div>

          <div className="mt-4">
            <h3 className="text-sm font-medium mb-2">Current Ranges</h3>
            <div className="space-y-2">
              {ranges.map((range) => (
                <div key={range.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="capitalize">{range.document_type.replace(/_/g, ' ')}</span>
                  <span className="text-sm text-gray-600">
                    {range.start_number} - {range.end_number}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? 'Saving...' : 'Save Range'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
