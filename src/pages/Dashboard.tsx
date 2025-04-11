
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { Home } from 'lucide-react';
import ExpiringAMCWidget from '@/components/dashboard/ExpiringAMCWidget';
import PageLayout from '@/components/layout/PageLayout';

const Dashboard = () => {
  const { user } = useAuth();
  
  // Admin, Manager and SCT roles can see the AMC widget
  const canSeeAMCWidget = user && [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT].includes(user.role);

  return (
    <PageLayout title="Dashboard" icon={<Home className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Welcome to SocietySphere, your comprehensive society management solution.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Societies</h3>
            <div className="text-3xl font-bold text-primary">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Members</h3>
            <div className="text-3xl font-bold text-primary">0</div>
          </div>
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-2">Events</h3>
            <div className="text-3xl font-bold text-primary">0</div>
          </div>
        </div>
        
        {canSeeAMCWidget && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <ExpiringAMCWidget />
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
};

export default Dashboard;
