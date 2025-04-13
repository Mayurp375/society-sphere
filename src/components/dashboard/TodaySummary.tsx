
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Clock } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface TodaySummaryProps {
  firstResponseTime: string;
  resolutionTime: string;
  unassignedTickets: number;
}

const TodaySummary = ({
  firstResponseTime,
  resolutionTime,
  unassignedTickets
}: TodaySummaryProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-medium">Today's Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground flex items-center">
              <Clock className="h-4 w-4 mr-1" />
              First response time
            </p>
            <p className="text-xl font-medium">{firstResponseTime}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground flex items-center">
              <Clock className="h-4 w-4 mr-1" />
              Full resolution time
            </p>
            <p className="text-xl font-medium">{resolutionTime}</p>
          </div>
        </div>

        {unassignedTickets > 0 && (
          <Alert variant="destructive" className="mt-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Attention needed</AlertTitle>
            <AlertDescription>
              {unassignedTickets} tickets are currently unassigned
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
};

export default TodaySummary;
