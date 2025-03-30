
import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { SidebarProvider } from '@/components/ui/sidebar';
import AppSidebar from '@/components/navigation/AppSidebar';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  
  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background flex w-full">
        <AppSidebar />
        <div className="flex-1 w-full overflow-y-auto">
          <main className="px-4 py-6">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};
