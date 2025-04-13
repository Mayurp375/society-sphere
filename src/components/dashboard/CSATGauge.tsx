
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from "@/components/ui/chart";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface CSATGaugeProps {
  score: number;
  min?: number;
  max?: number;
  title?: string;
}

const CSATGauge = ({ 
  score, 
  min = 80, 
  max = 100,
  title = "CSAT this month"
}: CSATGaugeProps) => {
  // Calculate percentage within range
  const range = max - min;
  const normalizedScore = Math.max(0, Math.min(100, score));
  const percentage = ((normalizedScore - min) / range) * 100;
  
  // Determine color based on score range
  const getColor = () => {
    if (normalizedScore >= 90) return "bg-emerald-500";
    if (normalizedScore >= 85) return "bg-lime-500";
    if (normalizedScore >= 80) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative pt-2 pb-8">
          <div className="space-y-2">
            {/* Track */}
            <div className="h-2 bg-muted rounded-full relative">
              {/* Colored segments */}
              <div className="absolute inset-y-0 left-0 right-1/4 bg-red-500/20 rounded-l-full" />
              <div className="absolute inset-y-0 left-3/4 right-0 bg-emerald-500/20 rounded-r-full" />
              <div className="absolute inset-y-0 left-1/4 right-1/4 bg-amber-500/20" />
              
              {/* Progress bar */}
              <Progress 
                value={percentage} 
                className={cn("h-full", getColor())}
              />
              
              {/* Indicator */}
              <div 
                className="absolute top-1/2 w-3 h-3 rounded-full border-2 border-white bg-primary transform -translate-y-1/2"
                style={{ left: `${percentage}%` }}
              />
            </div>
            
            {/* Value display */}
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{min}%</span>
              <span className="font-bold text-lg text-primary">{normalizedScore}%</span>
              <span>{max}%</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CSATGauge;
