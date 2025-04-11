
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';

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

// Mock users for legacy support
const mockUsers = [
  { id: 1, userId: 'AbhiVD', password: 'Abhi@321', name: 'Abhi VD', role: UserRole.SUPER_ADMIN },
  { id: 2, userId: 'MayurVP', password: 'Mayur@321', name: 'Mayur VP', role: UserRole.SUPER_ADMIN },
  { id: 3, userId: 'Admin1', password: '1', name: 'Admin User', role: UserRole.ADMIN },
  { id: 4, userId: 'Manager1', password: '1', name: 'Manager One', role: UserRole.MANAGER },
  { id: 5, userId: 'SCT1', password: '1', name: 'SCT User', role: UserRole.SCT },
  { id: 6, userId: 'Committee1', password: '1', name: 'Committee Member', role: UserRole.COMMITTEE },
  { id: 7, userId: 'Member1', password: '1', name: 'Regular Member', role: UserRole.MEMBER },
];

// Helper function to convert string role to UserRole enum
const mapStringToUserRole = (role: string): UserRole => {
  switch (role.toUpperCase()) {
    case 'SUPER_ADMIN': return UserRole.SUPER_ADMIN;
    case 'ADMIN': return UserRole.ADMIN;
    case 'MANAGER': return UserRole.MANAGER;
    case 'SCT': return UserRole.SCT;
    case 'COMMITTEE': return UserRole.COMMITTEE;
    case 'MEMBER': return UserRole.MEMBER;
    default: return UserRole.MEMBER; // Default fallback
  }
};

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
        // Check for stored user in localStorage
        const storedUser = localStorage.getItem('user');
        
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          
          // Validate the user data has required association fields
          if (!userData.branchId && !userData.societyId && userData.role !== 'SUPER_ADMIN') {
            console.warn('User missing association data, fetching updated information');
            
            // For legacy users who might not have the association data
            if (userData.role === 'MEMBER' || userData.role === 'COMMITTEE' || userData.role === 'SCT') {
              // Fetch society member data to get society ID using the new relationship
              const { data: memberData } = await supabase
                .rpc('get_member_data', { user_id: userData.id });
                
              if (memberData && memberData.length > 0) {
                userData.societyId = memberData[0].society_id;
                userData.memberType = memberData[0].member_type;
                userData.flatNumber = memberData[0].flat_number;
                console.log("Updated user with society member data:", userData);
              }
            } else if (userData.role === 'ADMIN' || userData.role === 'MANAGER') {
              // Fetch auth user data to get branch ID
              const { data: authData } = await supabase
                .from('auth_users')
                .select('branch_id')
                .eq('id', userData.id)
                .single();
                
              if (authData) {
                userData.branchId = authData.branch_id;
                console.log("Updated user with branch ID:", userData.branchId);
              }
            }
            
            // Update localStorage with the updated user data
            localStorage.setItem('user', JSON.stringify(userData));
          }
          
          setUser(userData);
        }
      } catch (error) {
        console.error("Error checking authentication:", error);
        // Clear any potentially corrupted data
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
    localStorage.setItem('user', JSON.stringify(updatedUser));
    
    toast.success(branchId 
      ? `Filtering data for Branch ID: ${branchId}` 
      : 'Showing data from all branches');
  };

  // Login function - supports both legacy and new authentication
  const login = async (userIdOrEmail: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    
    try {
      console.log("Login attempt for:", userIdOrEmail);
      
      // First, try legacy login (case-insensitive for user ID)
      const foundUserByLegacy = mockUsers.find(
        u => u.userId.toLowerCase() === userIdOrEmail.toLowerCase() && u.password === password
      );
      
      if (foundUserByLegacy) {
        console.log("Found legacy user by ID:", foundUserByLegacy);
        // Create a user object without password
        const userInfo = {
          id: foundUserByLegacy.id.toString(),
          userId: foundUserByLegacy.userId,
          name: foundUserByLegacy.name,
          role: foundUserByLegacy.role
        };
        
        // Store user in state and localStorage
        setUser(userInfo);
        localStorage.setItem('user', JSON.stringify(userInfo));
        
        toast.success(`Welcome back, ${userInfo.name}!`);
        navigate('/dashboard'); // Force navigation after login
        return true;
      }
      
      // If not found by legacy, try Supabase login
      const { data: initialData, error: initialError } = await supabase
        .from('auth_users')
        .select('*')
        .or(`email.eq.${userIdOrEmail},phone.eq.${userIdOrEmail}`)
        .eq('password', password)
        .eq('active', true)
        .single();
      
      // Initialize userData variable to store the final user data
      let userData = initialData;
      
      if (initialError || !initialData) {
        console.error("Initial Supabase login failed:", initialError);
        
        // Try a more lenient search for the email (case insensitive)
        const { data: lenientData, error: lenientError } = await supabase
          .from('auth_users')
          .select('*')
          .ilike('email', userIdOrEmail)
          .eq('password', password)
          .eq('active', true)
          .single();
          
        if (lenientError || !lenientData) {
          console.error("Lenient email search also failed:", lenientError);
          return false;
        }
        
        console.log("Found user with case-insensitive email search:", lenientData);
        userData = lenientData;
      } else {
        console.log("Supabase login successful:", initialData);
      }
      
      // Find if user is associated with a society as a member using the new relationship
      let memberData = null;
      
      // Use the new RPC function to get member data
      const { data: memberInfo, error: memberError } = await supabase
        .rpc('get_member_data', { user_id: userData.id });
        
      if (memberError) {
        console.error("Error fetching member data:", memberError);
      } else if (memberInfo && memberInfo.length > 0) {
        memberData = memberInfo[0];
        console.log("Found member data:", memberData);
      }
      
      // Update last login timestamp
      await supabase
        .from('auth_users')
        .update({ last_login: new Date().toISOString() })
        .eq('id', userData.id);
      
      // Create a user object, converting string role to UserRole enum
      const userInfo = {
        id: userData.id,
        userId: userData.email,
        name: userData.name,
        role: mapStringToUserRole(userData.role),
        branchId: userData.branch_id,
        societyId: memberData?.society_id || null,
        flatNumber: memberData?.flat_number || null,
        memberType: memberData?.member_type || null
      };
      
      // Store user in state and localStorage
      setUser(userInfo);
      localStorage.setItem('user', JSON.stringify(userInfo));
      
      // If this is the first login with the default password, suggest changing it
      if (password === 'Pass@123') {
        toast.info('You are using the default password. Please change it in your profile.');
      }
      
      toast.success(`Welcome back, ${userInfo.name}!`);
      navigate('/dashboard'); // Force navigation after login
      return true;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem('user');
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
