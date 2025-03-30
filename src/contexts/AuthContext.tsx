
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

// User roles enum
export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  MANAGER = 'manager',
  SCT = 'sct',
  COMMITTEE = 'committee',
  MEMBER = 'member'
}

// Mock user data - In a real application, this would come from a backend
const mockUsers = [
  { id: 1, userId: 'AbhiVD', password: 'Abhi@321', name: 'Abhi VD', role: UserRole.SUPER_ADMIN },
  { id: 2, userId: 'MayurVP', password: 'Mayur@321', name: 'Mayur VP', role: UserRole.SUPER_ADMIN },
  { id: 3, userId: 'Admin1', password: '1', name: 'Admin User', role: UserRole.ADMIN },
  { id: 4, userId: 'Manager1', password: '1', name: 'Manager One', role: UserRole.MANAGER },
  { id: 5, userId: 'SCT1', password: '1', name: 'SCT User', role: UserRole.SCT },
  { id: 6, userId: 'Committee1', password: '1', name: 'Committee Member', role: UserRole.COMMITTEE },
  { id: 7, userId: 'Member1', password: '1', name: 'Regular Member', role: UserRole.MEMBER },
];

// User type
interface User {
  id: number;
  userId: string;
  name: string;
  role: UserRole;
}

// Auth context type
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (userId: string, password: string) => Promise<boolean>;
  logout: () => void;
  hasPermission: (allowedRoles: UserRole[]) => boolean;
}

// Create the auth context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth provider component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  // Check for existing user session on app load
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setIsLoading(false);
  }, []);

  // Login function
  const login = async (userId: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const foundUser = mockUsers.find(
      u => u.userId === userId && u.password === password
    );
    
    if (foundUser) {
      // Create a user object without password
      const userInfo = {
        id: foundUser.id,
        userId: foundUser.userId,
        name: foundUser.name,
        role: foundUser.role
      };
      
      // Store user in state and localStorage
      setUser(userInfo);
      localStorage.setItem('user', JSON.stringify(userInfo));
      
      toast.success(`Welcome back, ${userInfo.name}!`);
      setIsLoading(false);
      return true;
    } else {
      toast.error('Invalid credentials. Please try again.');
      setIsLoading(false);
      return false;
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

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        isAuthenticated: !!user, 
        isLoading, 
        login, 
        logout,
        hasPermission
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
