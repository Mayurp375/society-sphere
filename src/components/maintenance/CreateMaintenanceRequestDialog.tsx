
import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { addMaintenanceRequest } from '@/lib/database-operations';
import { type MaintenanceRequest, type SocietyMember } from '@/lib/database.types';

interface CreateMaintenanceRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
  members: SocietyMember[];
  onSuccess: () => void;
}

const maintenanceFormSchema = z.object({
  title: z.string().min(2, { message: 'Title is required' }),
  description: z.string().min(5, { message: 'Description must be at least 5 characters' }),
  type: z.enum(['repair', 'complaint', 'service']),
  priority: z.enum(['low', 'medium', 'high']),
  isCommonArea: z.boolean().default(false),
  flat_number: z.string().optional(),
  wing_building_no: z.string().optional(),
  location_of_issue: z.string().optional(),
});

type MaintenanceFormValues = z.infer<typeof maintenanceFormSchema>;

const CreateMaintenanceRequestDialog: React.FC<CreateMaintenanceRequestDialogProps> = ({ 
  open, 
  onOpenChange, 
  societyId, 
  members,
  onSuccess 
}) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const defaultValues: Partial<MaintenanceFormValues> = {
    title: '',
    description: '',
    type: 'repair',
    priority: 'medium',
    isCommonArea: false,
    flat_number: '',
    wing_building_no: '',
    location_of_issue: '',
  };

  const form = useForm<MaintenanceFormValues>({
    resolver: zodResolver(maintenanceFormSchema),
    defaultValues,
  });

  const isCommonArea = form.watch('isCommonArea');

  async function onSubmit(data: MaintenanceFormValues) {
    if (!user) return;
    
    setIsSubmitting(true);
    try {
      const requestData: Omit<MaintenanceRequest, 'id' | 'created_at'> = {
        society_id: societyId,
        title: data.title,
        description: data.description,
        type: data.type,
        priority: data.priority,
        status: 'pending',
        flat_number: data.isCommonArea ? null : data.flat_number || null,
        wing_building_no: data.isCommonArea ? null : data.wing_building_no || null,
        location_of_issue: data.isCommonArea ? data.location_of_issue || null : null,
        assigned_to: null,
        created_by: user.id,
      };
      
      await addMaintenanceRequest(requestData);
      toast.success('Maintenance request created successfully');
      onSuccess();
      onOpenChange(false);
      form.reset(defaultValues);
    } catch (error) {
      console.error('Error creating maintenance request:', error);
      toast.error('Failed to create maintenance request');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Create Maintenance Request</DialogTitle>
          <DialogDescription>
            Report a maintenance issue or service request for your society
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter a title for the request" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Request Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select request type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="repair">Repair</SelectItem>
                        <SelectItem value="complaint">Complaint</SelectItem>
                        <SelectItem value="service">Service</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe the issue or request in detail" 
                      {...field} 
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="isCommonArea"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>This is a common area issue</FormLabel>
                    <p className="text-sm text-muted-foreground">
                      Check this if the issue is in a common area of the society
                    </p>
                  </div>
                </FormItem>
              )}
            />
            
            {isCommonArea ? (
              <FormField
                control={form.control}
                name="location_of_issue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., Garden, Lobby, Parking, etc." 
                        {...field} 
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="wing_building_no"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Wing/Building</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g., A, B, Tower 1, etc." 
                          {...field} 
                          value={field.value || ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="flat_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Flat Number</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        value={field.value || ''}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select flat number" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {members.map((member) => (
                            <SelectItem 
                              key={member.id} 
                              value={member.flat_number}
                            >
                              {member.wing_building_no ? `${member.wing_building_no}-${member.flat_number}` : member.flat_number}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}
            
            <DialogFooter>
              <Button 
                type="submit" 
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Creating...' : 'Create Request'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateMaintenanceRequestDialog;
