
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { mapStringToUserRole } from '@/lib/utils';

// User type
interface User {
  id: string;
  userId: string;
  name: string;
  role: UserRole;
  branchId?: number | null;
  societyId?: string | null;
  flatNumber?: string | null;
  memberType?: string | null;
}

// Auth context type
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (userIdOrEmail: string, password: string) => Promise<boolean>;
  logout: () => void;
  hasPermission: (allowedRoles: UserRole[]) => boolean;
  setBranchFilter: (branchId: number | null) => void;
}

// Create the auth context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// WARNING: Mock users removed for security - use Supabase authentication only
// All users should be created in the auth_users table with proper password hashing

// Helper function to convert string role to UserRole enum
// const mapStringToUserRole = (role: string): UserRole => {
//   switch (role.toUpperCase()) {
//     case 'SUPER_ADMIN': return UserRole.SUPER_ADMIN;
//     case 'ADMIN': return UserRole.ADMIN;
//     case 'MANAGER': return UserRole.MANAGER;
//     case 'SCT': return UserRole.SCT;
//     case 'COMMITTEE': return UserRole.COMMITTEE;
//     case 'MEMBER': return UserRole.MEMBER;
//     default: return UserRole.MEMBER; // Default fallback
//   }
// };

// Auth provider component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  // Check for existing user session on app load
  useEffect(() => {
    const checkAuth = async () => {
      setIsLoading(true);
      
      try {
        // Check for stored user in sessionStorage first, then localStorage for migration
        const storedUser = sessionStorage.getItem('user') || localStorage.getItem('user');
        
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          
          // Validate the user still exists and is active (security check)
          const { data: authData, error } = await supabase
            .from('auth_users')
            .select('id, email, name, role, active')
            .eq('id', userData.id)
            .eq('active', true)
            .single();
          
          if (!error && authData) {
            // Update with latest data from database
            const updatedUser = {
              ...userData,
              name: authData.name,
              role: mapStringToUserRole(authData.role)
            };
            
            setUser(updatedUser);
            
            // Migrate from localStorage to sessionStorage if needed
            if (localStorage.getItem('user')) {
              localStorage.removeItem('user');
              sessionStorage.setItem('user', JSON.stringify({
                id: updatedUser.id,
                userId: updatedUser.userId,
                name: updatedUser.name,
                role: updatedUser.role,
                branchId: updatedUser.branchId,
                societyId: updatedUser.societyId
              }));
            }
          } else {
            // Clear invalid session data
            sessionStorage.removeItem('user');
            localStorage.removeItem('user');
          }
        }
      } catch (error) {
        // Remove sensitive logging - just clear invalid data
        sessionStorage.removeItem('user');
        localStorage.removeItem('user');
      } finally {
        setIsLoading(false);
      }
    };
    
    checkAuth();
  }, []);

  // Function to set branch filter for super admins
  const setBranchFilter = (branchId: number | null) => {
    if (!user) return;
    
    // Update user with new branch filter
    const updatedUser = {
      ...user,
      branchId: branchId
    };
    
    // Update state and storage
    setUser(updatedUser);
    sessionStorage.setItem('user', JSON.stringify(updatedUser));
    
    toast.success(branchId 
      ? `Filtering data for Branch ID: ${branchId}` 
      : 'Showing data from all branches');
  };

  // Login function - secure Supabase authentication using edge function
  const login = async (userIdOrEmail: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    
    try {
      // Use secure authentication edge function
      const { data, error } = await supabase.functions.invoke('secure-auth', {
        body: {
          action: 'login',
          email: userIdOrEmail,
          password
        }
      });

      if (error) {
        return false;
      }

      if (data.error) {
        return false;
      }

      // Create a user object, converting string role to UserRole enum
      const userInfo = {
        id: data.user.id,
        userId: data.user.email,
        name: data.user.name,
        role: mapStringToUserRole(data.user.role),
        branchId: data.user.branchId,
        societyId: data.user.societyId,
        flatNumber: data.user.flatNumber,
        memberType: data.user.memberType
      };
      
      // Store user in state and secure storage
      setUser(userInfo);
      
      // Use sessionStorage for better security (cleared when browser closes)
      const safeUserData = {
        id: userInfo.id,
        userId: userInfo.userId,
        name: userInfo.name,
        role: userInfo.role,
        branchId: userInfo.branchId,
        societyId: userInfo.societyId
      };
      sessionStorage.setItem('user', JSON.stringify(safeUserData));
      
      toast.success(`Welcome back, ${userInfo.name}!`);
      navigate('/dashboard');
      return true;
    } catch (error) {
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Logout function
  const logout = () => {
    sessionStorage.removeItem('user');
    localStorage.removeItem('user'); // Remove legacy data
    setUser(null);
    toast.info('You have been logged out');
    navigate('/login');
  };

  // Permission check function
  const hasPermission = (allowedRoles: UserRole[]): boolean => {
    if (!user) return false;
    return allowedRoles.includes(user.role);
  };

  // Provide the auth context to the entire app
  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        isAuthenticated: !!user, 
        isLoading, 
        login, 
        logout,
        hasPermission,
        setBranchFilter
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
