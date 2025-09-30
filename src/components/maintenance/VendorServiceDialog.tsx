
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { UserCheck } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface VendorServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
  onSuccess?: () => void;
}

interface AMCVendor {
  id: string;
  vendor_name: string;
  service_type: string;
  contact_person: string | null;
  contact_phone: string | null;
}

export default function VendorServiceDialog({
  open,
  onOpenChange,
  societyId,
  onSuccess
}: VendorServiceDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [amcVendors, setAmcVendors] = useState<AMCVendor[]>([]);
  
  const [formData, setFormData] = useState({
    vendor_name: '',
    service_type: '',
    visit_date: new Date().toISOString().split('T')[0],
    visit_time: '',
    description: '',
    status: 'scheduled',
    contact_person: '',
    contact_phone: '',
    estimated_cost: '',
    actual_cost: '',
    notes: ''
  });

  // Fetch AMC vendors when dialog opens
  useEffect(() => {
    if (open && societyId) {
      fetchAMCVendors();
    }
  }, [open, societyId]);

  const fetchAMCVendors = async () => {
    try {
      const { data, error } = await supabase
        .from('annual_maintenance_contracts')
        .select('id, vendor_name, service_type, contact_person, contact_phone')
        .eq('society_id', societyId)
        .eq('status', 'active');

      if (error) throw error;
      setAmcVendors(data || []);
    } catch (error) {
      console.error('Error fetching AMC vendors:', error);
    }
  };

  const handleVendorSelect = (vendorName: string) => {
    const selectedVendor = amcVendors.find(v => v.vendor_name === vendorName);
    if (selectedVendor) {
      setFormData(prev => ({
        ...prev,
        vendor_name: vendorName,
        service_type: selectedVendor.service_type,
        contact_person: selectedVendor.contact_person || '',
        contact_phone: selectedVendor.contact_phone || ''
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !societyId) return;

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('vendor_services')
        .insert({
          society_id: societyId,
          vendor_name: formData.vendor_name,
          service_type: formData.service_type,
          visit_date: formData.visit_date,
          visit_time: formData.visit_time,
          description: formData.description,
          status: formData.status,
          contact_person: formData.contact_person,
          contact_phone: formData.contact_phone,
          estimated_cost: formData.estimated_cost ? parseFloat(formData.estimated_cost) : null,
          actual_cost: formData.actual_cost ? parseFloat(formData.actual_cost) : null,
          notes: formData.notes,
          created_by: user.id
        });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Vendor service visit added successfully',
      });

      // Reset form
      setFormData({
        vendor_name: '',
        service_type: '',
        visit_date: new Date().toISOString().split('T')[0],
        visit_time: '',
        description: '',
        status: 'scheduled',
        contact_person: '',
        contact_phone: '',
        estimated_cost: '',
        actual_cost: '',
        notes: ''
      });

      onSuccess?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error adding vendor service:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to add vendor service',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Add Vendor Service Visit
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="vendor_name">Vendor Name</Label>
              <Select value={formData.vendor_name} onValueChange={handleVendorSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Select vendor from AMC" />
                </SelectTrigger>
                <SelectContent>
                  {amcVendors
                    .filter((vendor) => vendor.vendor_name && vendor.vendor_name.trim() !== '')
                    .map((vendor) => (
                      <SelectItem key={vendor.id} value={vendor.vendor_name}>
                        {vendor.vendor_name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="service_type">Service Type</Label>
              <Input
                id="service_type"
                value={formData.service_type}
                onChange={(e) => setFormData(prev => ({ ...prev, service_type: e.target.value }))}
                placeholder="Auto-filled from AMC"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="visit_date">Visit Date</Label>
              <Input
                id="visit_date"
                type="date"
                value={formData.visit_date}
                onChange={(e) => setFormData(prev => ({ ...prev, visit_date: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="visit_time">Visit Time</Label>
              <Input
                id="visit_time"
                type="time"
                value={formData.visit_time}
                onChange={(e) => setFormData(prev => ({ ...prev, visit_time: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe the service work to be done"
              required
            />
          </div>

          <div>
            <Label htmlFor="status">Status</Label>
            <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="contact_person">Contact Person</Label>
              <Input
                id="contact_person"
                value={formData.contact_person}
                onChange={(e) => setFormData(prev => ({ ...prev, contact_person: e.target.value }))}
                placeholder="Auto-filled from AMC"
              />
            </div>
            <div>
              <Label htmlFor="contact_phone">Contact Phone</Label>
              <Input
                id="contact_phone"
                value={formData.contact_phone}
                onChange={(e) => setFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
                placeholder="Auto-filled from AMC"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="estimated_cost">Estimated Cost (₹)</Label>
              <Input
                id="estimated_cost"
                type="number"
                step="0.01"
                value={formData.estimated_cost}
                onChange={(e) => setFormData(prev => ({ ...prev, estimated_cost: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="actual_cost">Actual Cost (₹)</Label>
              <Input
                id="actual_cost"
                type="number"
                step="0.01"
                value={formData.actual_cost}
                onChange={(e) => setFormData(prev => ({ ...prev, actual_cost: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Additional notes or comments"
            />
          </div>

          <div className="flex justify-end gap-3">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Adding...' : 'Add Service Visit'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
