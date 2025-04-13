
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";

interface TicketStatus {
  name: string;
  count: number;
  color: string;
}

interface TicketsByStatusProps {
  data: TicketStatus[];
}

const TicketsByStatus = ({ data }: TicketsByStatusProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-medium">Tickets by Status This Week</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={data}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={100} />
              <Tooltip
                formatter={(value) => [`${value} tickets`, "Count"]}
                labelFormatter={(label) => `Status: ${label}`}
                contentStyle={{ borderRadius: '8px' }}
              />
              <Bar 
                dataKey="count" 
                fill="#8884d8" 
                radius={[0, 4, 4, 0]}
                barSize={30}
              >
                {data.map((entry, index) => (
                  <Bar key={index} dataKey="count" fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default TicketsByStatus;
