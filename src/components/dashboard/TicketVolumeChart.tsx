
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format, parseISO } from "date-fns";

interface DataPoint {
  date: string; // ISO date string
  count: number;
}

interface TicketVolumeChartProps {
  data: DataPoint[];
}

const TicketVolumeChart = ({ data }: TicketVolumeChartProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-medium">Ticket Volume This Week</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 5, right: 30, left: 20, bottom: 25 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis 
                dataKey="date"
                tickFormatter={(date) => format(parseISO(date), 'dd MMM')}
                tick={{ fontSize: 12 }}
                angle={-45}
                textAnchor="end"
              />
              <YAxis />
              <Tooltip
                labelFormatter={(label) => format(parseISO(label), 'dd MMM yyyy')}
                formatter={(value) => [`${value} tickets`, "Volume"]}
                contentStyle={{ borderRadius: '8px' }}
              />
              <Line 
                type="monotone" 
                dataKey="count" 
                stroke="#8884d8" 
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default TicketVolumeChart;
