
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit, Trash2, Phone, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface VendorService {
  id: string;
  vendor_name: string;
  service_type: string;
  visit_date: string;
  visit_time: string | null;
  description: string;
  status: string;
  contact_person: string | null;
  contact_phone: string | null;
  estimated_cost: number | null;
  actual_cost: number | null;
  notes: string | null;
  created_at: string;
}

interface VendorServiceTableProps {
  societyId: string;
  onRefresh?: () => void;
}

export default function VendorServiceTable({ societyId, onRefresh }: VendorServiceTableProps) {
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const { data: vendorServices, isLoading, refetch } = useQuery({
    queryKey: ['vendor-services', societyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendor_services')
        .select('*')
        .eq('society_id', societyId)
        .order('visit_date', { ascending: false });

      if (error) throw error;
      return data as VendorService[];
    },
    enabled: !!societyId,
  });

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this service visit?')) return;

    setIsDeleting(id);
    try {
      const { error } = await supabase
        .from('vendor_services')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Service visit deleted successfully',
      });

      refetch();
      onRefresh?.();
    } catch (error: any) {
      console.error('Error deleting service visit:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete service visit',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!vendorServices || vendorServices.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No vendor service visits found. Add your first service visit to get started.
      </div>
    );
  }

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Vendor</TableHead>
            <TableHead>Service Type</TableHead>
            <TableHead>Visit Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Cost</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vendorServices.map((service) => (
            <TableRow key={service.id}>
              <TableCell>
                <div>
                  <div className="font-medium">{service.vendor_name}</div>
                  {service.description && (
                    <div className="text-sm text-muted-foreground truncate max-w-[200px]">
                      {service.description}
                    </div>
                  )}
                </div>
              </TableCell>
              <TableCell>{service.service_type}</TableCell>
              <TableCell>
                <div>
                  <div>{new Date(service.visit_date).toLocaleDateString()}</div>
                  {service.visit_time && (
                    <div className="text-sm text-muted-foreground">
                      {service.visit_time}
                    </div>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <Badge className={getStatusColor(service.status)}>
                  {service.status.replace('_', ' ')}
                </Badge>
              </TableCell>
              <TableCell>
                {service.contact_person && (
                  <div className="flex items-center gap-1 text-sm">
                    <User className="h-3 w-3" />
                    {service.contact_person}
                  </div>
                )}
                {service.contact_phone && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Phone className="h-3 w-3" />
                    {service.contact_phone}
                  </div>
                )}
              </TableCell>
              <TableCell>
                <div className="text-sm">
                  {service.estimated_cost && (
                    <div>Est: ₹{service.estimated_cost.toLocaleString()}</div>
                  )}
                  {service.actual_cost && (
                    <div className="font-medium">Act: ₹{service.actual_cost.toLocaleString()}</div>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(service.id)}
                    disabled={isDeleting === service.id}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
