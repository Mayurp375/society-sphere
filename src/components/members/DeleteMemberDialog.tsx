
import React, { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { SocietyMember } from '@/lib/database.types';

interface DeleteMemberDialogProps {
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  member: SocietyMember | null;
  onSuccess: () => void;
}

const DeleteMemberDialog: React.FC<DeleteMemberDialogProps> = ({
  isOpen,
  setIsOpen,
  member,
  onSuccess,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    if (!member) return;
    
    try {
      setIsLoading(true);
      
      // Step 1: Delete the member from society_members table
      const { error: memberError } = await supabase
        .from('society_members')
        .delete()
        .eq('id', member.id);
      
      if (memberError) throw memberError;
      
      // Step 2: If member has email, delete their user account as well
      if (member.email) {
        // Find the associated user account
        const { data: userData, error: findError } = await supabase
          .from('auth_users')
          .select('id')
          .eq('email', member.email)
          .maybeSingle();
        
        if (findError) {
          console.error('Error finding user account:', findError);
        } else if (userData) {
          // Delete the user account if found
          const { error: deleteError } = await supabase
            .from('auth_users')
            .delete()
            .eq('id', userData.id);
          
          if (deleteError) {
            console.error('Error deleting user account:', deleteError);
            toast.warning('Member deleted but could not delete associated login account');
          } else {
            toast.success('Member and associated login account deleted successfully');
          }
        }
      } else {
        toast.success('Member deleted successfully');
      }
      
      setIsOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error deleting member:', error);
      toast.error('Failed to delete member');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action will permanently delete the member 
            {member ? ` ${member.flat_owner_name || member.tenant_name || member.flat_number}` : ''} 
            and cannot be undone.
            {member?.email && (
              <p className="mt-2 font-medium text-destructive">
                This will also delete the associated login account for email: {member.email}
              </p>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          <AlertDialogAction 
            onClick={(e) => {
              e.preventDefault();
              handleDelete();
            }}
            disabled={isLoading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isLoading ? 'Deleting...' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteMemberDialog;
