
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Award } from "lucide-react";

interface Agent {
  name: string;
  count: number;
  rank: number;
}

interface TopTicketSolversProps {
  agents: Agent[];
}

const TopTicketSolvers = ({ agents }: TopTicketSolversProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-medium">Top Ticket Solvers This Week</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {agents.map((agent) => (
            <li key={agent.name} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`
                  w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold
                  ${agent.rank === 1 ? 'bg-amber-500 text-amber-950' : 
                    agent.rank === 2 ? 'bg-zinc-300 text-zinc-950' : 
                    agent.rank === 3 ? 'bg-amber-700 text-amber-50' : 'bg-muted text-muted-foreground'}
                `}>
                  {agent.rank}
                </div>
                <span>{agent.name}</span>
              </div>
              <span className="font-semibold">{agent.count}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};

export default TopTicketSolvers;
