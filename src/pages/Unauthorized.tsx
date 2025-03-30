
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";

const Unauthorized = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="flex flex-col items-center justify-center space-y-4 text-center">
        <div className="rounded-full bg-orange-100 p-4">
          <Shield className="h-12 w-12 text-orange-500" />
        </div>
        <h1 className="text-4xl font-bold tracking-tighter">Unauthorized Access</h1>
        <p className="max-w-[600px] text-muted-foreground">
          You don't have permission to access this page. Please contact your administrator if you believe this is an error.
        </p>
        <Button onClick={() => navigate('/dashboard')} className="mt-4">
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
};

export default Unauthorized;
