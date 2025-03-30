
import { UserCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import PageLayout from '@/components/layout/PageLayout';

const ProfilePage = () => {
  const { user } = useAuth();

  return (
    <PageLayout title="My Profile" icon={<UserCircle className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="md:w-1/3 space-y-4">
            <div className="bg-muted rounded-lg p-6 flex flex-col items-center justify-center">
              <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
                <UserCircle className="h-16 w-16" />
              </div>
              <h3 className="font-medium text-lg">{user?.name}</h3>
              <p className="text-sm text-muted-foreground">{user?.role}</p>
            </div>
          </div>
          
          <div className="md:w-2/3 space-y-4">
            <div className="bg-card rounded-lg border p-6">
              <h3 className="font-medium mb-4">Account Information</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p>{user?.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">User ID</p>
                    <p>{user?.userId}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Role</p>
                    <p>{user?.role}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default ProfilePage;
