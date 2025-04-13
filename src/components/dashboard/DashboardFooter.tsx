
import { HelpCircle } from "lucide-react";
import { format } from "date-fns";

const DashboardFooter = () => {
  return (
    <div className="flex justify-between items-center pt-4 pb-2 text-sm text-muted-foreground">
      <div className="flex items-center gap-1">
        <HelpCircle className="h-4 w-4" />
        <span>Helpdesk dashboard</span>
      </div>
      <div>
        {format(new Date(), "HH:mm")}
      </div>
    </div>
  );
};

export default DashboardFooter;
