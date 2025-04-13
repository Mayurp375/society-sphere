
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface QAAgent {
  name: string;
  score: number;
}

interface QAScoresWidgetProps {
  averageScore: number;
  agents: QAAgent[];
}

const QAScoresWidget = ({ averageScore, agents }: QAScoresWidgetProps) => {
  const getScoreColor = (score: number) => {
    if (score >= 90) return "bg-emerald-500";
    if (score >= 85) return "bg-lime-500";
    if (score >= 80) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-medium">QA This Week</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="text-center">
          <div className="text-4xl font-bold mb-2">{averageScore}%</div>
          <p className="text-sm text-muted-foreground">Team average</p>
        </div>
        
        <div className="space-y-3">
          {agents.map((agent) => (
            <div key={agent.name} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span>{agent.name}</span>
                <span className="font-medium">{agent.score}%</span>
              </div>
              <Progress value={agent.score} className={getScoreColor(agent.score)} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default QAScoresWidget;
