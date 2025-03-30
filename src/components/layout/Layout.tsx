
import React from 'react';
import { useAuth } from '@/contexts/AuthContext';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-background">
      {/* Content area */}
      <div className="flex-1 w-full">
        {children}
      </div>
    </div>
  );
};
