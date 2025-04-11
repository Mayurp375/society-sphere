
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { differenceInDays, format } from 'date-fns';
import { Timer, AlertTriangle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getExpiringAMCs } from '@/lib/database-operations';
import { type AnnualMaintenanceContract } from '@/lib/database.types';

const ExpiringAMCWidget: React.FC = () => {
  const [expiringAMCs, setExpiringAMCs] = useState<AnnualMaintenanceContract[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  
  useEffect(() => {
    const fetchExpiringAMCs = async () => {
      try {
        const data = await getExpiringAMCs(15);
        setExpiringAMCs(data.slice(0, 5)); // Show only top 5
      } catch (error) {
        console.error('Error fetching expiring AMCs:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchExpiringAMCs();
  }, []);
  
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Timer className="h-5 w-5 text-amber-500" />
            <Skeleton className="h-6 w-40" />
          </CardTitle>
          <CardDescription>
            <Skeleton className="h-4 w-56" />
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex justify-between items-center">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }
  
  if (expiringAMCs.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Timer className="h-5 w-5 text-green-500" />
            AMC Status
          </CardTitle>
          <CardDescription>No contracts expiring soon</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-4 text-sm text-muted-foreground">
            <p>All maintenance contracts are valid for at least the next 15 days</p>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          Expiring AMC Contracts
        </CardTitle>
        <CardDescription>These contracts need attention in the next 15 days</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {expiringAMCs.map((amc) => {
            const daysRemaining = differenceInDays(new Date(amc.end_date), new Date());
            
            return (
              <div key={amc.id} className="flex justify-between items-center border-b pb-2">
                <div>
                  <p className="font-medium">{amc.vendor_name}</p>
                  <p className="text-xs text-muted-foreground">{amc.service_type}</p>
                </div>
                <div className="flex flex-col items-end">
                  <Badge 
                    variant={daysRemaining <= 7 ? "destructive" : "outline"}
                    className={daysRemaining <= 7 ? "" : "border-amber-500 text-amber-500"}
                  >
                    {daysRemaining} {daysRemaining === 1 ? 'day' : 'days'} left
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Expires {format(new Date(amc.end_date), 'dd MMM yyyy')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        
        {expiringAMCs.length > 0 && (
          <Button 
            variant="ghost" 
            className="w-full mt-4 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
            onClick={() => navigate('/maintenance')}
          >
            View all expiring contracts
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default ExpiringAMCWidget;
