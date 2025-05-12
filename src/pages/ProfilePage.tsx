import { useState, useEffect } from 'react';
import { UserCircle, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import PageLayout from '@/components/layout/PageLayout';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { toast } from 'sonner';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserRole } from '@/lib/types';

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Confirm password is required"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const ProfilePage = () => {
  const { user } = useAuth();
  const [profileData, setProfileData] = useState({
    name: 'Loading...',
    email: 'Loading...',
    phone: 'Loading...',
    societyName: 'Loading...',
    branchName: 'Loading...',
    wingNo: 'Loading...',
    flatNo: 'Loading...',
    flatOwnerName: 'Loading...',
    memberType: 'Loading...',
    role: 'Loading...',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);

  const form = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (user) {
      loadProfileData();
    }
  }, [user]);

  const loadProfileData = async () => {
    setIsLoading(true);
    try {
      if (!user) return;

      const { data: userData, error: userError } = await supabase
        .from('auth_users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (userError) throw userError;

      let memberData = null;
      let societyData = null;
      let branchData = null;

      if (user.societyId) {
        // Use the new relationship between auth_users and society_members
        const { data: societyMember, error: memberError } = await supabase
          .from('society_members')
          .select(`
            *,
            societies!inner (
              name
            )
          `)
          .eq('auth_user_id', user.id)
          .eq('society_id', user.societyId)
          .single();

        if (!memberError && societyMember) {
          memberData = societyMember;
          societyData = societyMember.societies;
          console.log("Found member data via auth_user_id:", memberData);
        } else {
          // Fallback to the old method for legacy data
          const { data: legacyMember, error: legacyError } = await supabase
            .from('society_members')
            .select(`
              *,
              societies!inner (
                name
              )
            `)
            .eq('society_id', user.societyId)
            .ilike('email', userData.email)
            .single();

          if (!legacyError && legacyMember) {
            memberData = legacyMember;
            societyData = legacyMember.societies;
            console.log("Found member data via email match:", memberData);
          }
        }
      }

      if (user.branchId) {
        const { data: branch, error: branchError } = await supabase
          .from('branches')
          .select('name')
          .eq('id', user.branchId)
          .single();

        if (!branchError && branch) {
          branchData = branch;
        }
      }

      setProfileData({
        name: userData?.name || 'Not available',
        email: userData?.email || 'Not available',
        phone: memberData?.phone || userData?.phone || 'Not available',
        societyName: societyData?.name || 'Not available',
        branchName: branchData?.name || 'Not available',
        wingNo: memberData?.wing_building_no || 'Not available',
        flatNo: memberData?.flat_number || user.flatNumber || 'Not available',
        flatOwnerName: memberData?.flat_owner_name || 'Not available',
        memberType: memberData?.member_type || user.memberType || 'Not available',
        role: userData?.role || user?.role || 'Not available',
      });

      // Ensure the user role is always taken from userData if present
      if (userData?.role && userData.role !== user.role) {
        user.role = userData.role as UserRole;
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
      toast.error('Failed to load profile data');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordChange = async (values: z.infer<typeof passwordSchema>) => {
    setPasswordChangeLoading(true);
    try {
      if (!user) {
        toast.error('You must be logged in to change your password');
        return;
      }

      const { data: userData, error: verifyError } = await supabase
        .from('auth_users')
        .select('*')
        .eq('id', user.id)
        .eq('password', values.currentPassword)
        .single();

      if (verifyError || !userData) {
        toast.error('Current password is incorrect');
        return;
      }

      const { error: updateError } = await supabase
        .from('auth_users')
        .update({ password: values.newPassword })
        .eq('id', user.id);

      if (updateError) throw updateError;

      toast.success('Password updated successfully');
      setDialogOpen(false);
      form.reset();
    } catch (error) {
      console.error('Error changing password:', error);
      toast.error('Failed to update password');
    } finally {
      setPasswordChangeLoading(false);
    }
  };

  return (
    <PageLayout title="My Profile" icon={<UserCircle className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="md:w-1/3 space-y-4">
            <div className="bg-muted rounded-lg p-6 flex flex-col items-center justify-center">
              <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
                <UserCircle className="h-16 w-16" />
              </div>
              <h3 className="font-medium text-lg">{profileData.name}</h3>
              <p className="text-sm text-muted-foreground">{profileData.role || user?.role}</p>

              {/* {(user?.societyId || user?.branchId) && (
                <div className="mt-2 px-3 py-1 bg-primary/10 text-primary text-xs rounded-full">
                  {user?.societyId ? `Society: ${profileData.societyName}` : ''}
                  {user?.branchId ? `Branch: ${profileData.branchName}` : ''}
                </div>
              )} */}

              {/* {user?.memberType && (
                <div className="mt-2 px-3 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                  Member Type: {profileData.memberType}
                </div>
              )} */}

              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="mt-4" size="sm">
                    <Lock className="mr-2 h-4 w-4" /> Change Password
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Change Password</DialogTitle>
                    <DialogDescription>
                      Update your password here. We recommend using a strong, unique password.
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(handlePasswordChange)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="currentPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Current Password</FormLabel>
                            <FormControl>
                              <Input type="password" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="newPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>New Password</FormLabel>
                            <FormControl>
                              <Input type="password" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="confirmPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Confirm New Password</FormLabel>
                            <FormControl>
                              <Input type="password" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <DialogFooter>
                        <Button type="submit" disabled={passwordChangeLoading}>
                          {passwordChangeLoading ? 'Updating...' : 'Change Password'}
                        </Button>
                      </DialogFooter>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          
          <div className="md:w-2/3 space-y-4">
            <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-4">Account Information</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Full Name</p>
                    <p>{isLoading ? 'Loading...' : profileData.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">User ID</p>
                    <p>{user?.userId || 'Not available'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p>{isLoading ? 'Loading...' : profileData.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Mobile No</p>
                    <p>{isLoading ? 'Loading...' : profileData.phone}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Role</p>
                    <p>{profileData.role || user?.role}</p>
                  </div>
                  {user?.branchId && (
                    <div>
                      <p className="text-sm text-muted-foreground">Society</p>
                      <p>{isLoading ? 'Loading...' : profileData.societyName}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {user?.societyId && (
              <div className="bg-card rounded-lg border p-6">
                <h3 className="font-medium mb-4">Society Information</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Society Name</p>
                      <p>{isLoading ? 'Loading...' : profileData.societyName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Wing/Building No</p>
                      <p>{isLoading ? 'Loading...' : profileData.wingNo}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Flat No</p>
                      <p>{isLoading ? 'Loading...' : profileData.flatNo}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Flat Owner Name</p>
                      <p>{isLoading ? 'Loading...' : profileData.flatOwnerName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Member Type</p>
                      <p>{isLoading ? 'Loading...' : profileData.memberType}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default ProfilePage;
