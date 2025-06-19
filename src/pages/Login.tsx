import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Building2, Info } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { loginSocietyMember } from '@/lib/database-operations';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect if already authenticated
  const from = (location.state as any)?.from?.pathname || '/dashboard';
  
  if (isAuthenticated) {
    navigate(from, { replace: true });
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      const trimmedEmail = email.trim(); // Trim whitespace from email
      console.log("Attempting login with:", { email: trimmedEmail, password });
      
      // First try the regular login
      const success = await login(trimmedEmail, password);
      
      if (success) {
        // Login successful - navigation will be handled in AuthContext
        console.log("Login successful via AuthContext");
        toast.success('Login successful');
      } else {
        // If regular login failed, try society member login
        console.log("Regular login failed, trying society member login");
        const societyMemberLoginSuccess = await loginSocietyMember(trimmedEmail, password);
        
        if (societyMemberLoginSuccess) {
          console.log("Society member login successful");
          toast.success('Login successful as society member');
          // Refresh the page to update the auth state
          window.location.href = '/dashboard';
        } else {
          // If both login methods failed
          setError('Invalid credentials. Please try again.');
          toast.error('Invalid credentials. Please try again.');
        }
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setError(error?.message || 'An error occurred during login. Please try again.');
      toast.error(error?.message || 'An error occurred during login. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center p-4"
      style={{
        backgroundImage: "url('/Images/Bgimage.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat"
      }}
    >
      <div className="mb-8 flex items-center gap-2">
        <Building2 className="h-8 w-8 text-white text-primary" />
        <h1 className="text-3xl font-bold text-white text-primary">Proficient Manager</h1>
      </div>
      
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">Sign in</CardTitle>
          <CardDescription className="text-center">
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
        
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-md p-3 text-sm">
                {error}
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">Email or User ID</Label>
              <Input 
                id="email"
                type="text"
                placeholder="Enter your email or user ID"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
              </div>
              <Input 
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-md p-3 flex items-start">
              <Info className="h-5 w-5 text-blue-500 mt-0.5 mr-2 flex-shrink-0" />
              <p className="text-xs text-blue-800">
                <span className="font-medium">New members:</span> If you've been added by an administrator, your default password is <span className="font-bold">Pass@123</span>
              </p>
            </div>
          </CardContent>
          
          <CardFooter>
            <Button 
              type="submit" 
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-b-transparent border-white"></span>
                  Signing in...
                </span>
              ) : (
                'Sign in'
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

export default Login;
