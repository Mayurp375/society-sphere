
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import { Shield } from "lucide-react";

const Unauthorized = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const message = location.state?.message || "You don't have permission to access this page.";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="flex flex-col items-center justify-center space-y-4 text-center">
        <div className="rounded-full bg-orange-100 p-4">
          <Shield className="h-12 w-12 text-orange-500" />
        </div>
        <h1 className="text-4xl font-bold tracking-tighter">Unauthorized Access</h1>
        <p className="max-w-[600px] text-muted-foreground">
          {message}
        </p>
        <p className="text-sm text-muted-foreground">
          Attempted to access: {location.pathname}
        </p>
        <Button onClick={() => navigate('/dashboard')} className="mt-4">
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
};

export default Unauthorized;
