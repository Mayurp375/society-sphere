
import { useState, useEffect } from 'react';
import CSATGauge from './CSATGauge';
import TodaySummary from './TodaySummary';
import TopTicketSolvers from './TopTicketSolvers';
import TicketsByStatus from './TicketsByStatus';
import QAScoresWidget from './QAScoresWidget';
import TicketVolumeChart from './TicketVolumeChart';
import DashboardFooter from './DashboardFooter';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';

const ManagerDashboard = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    csatScore: 95,
    firstResponseTime: "18 minutes",
    resolutionTime: "1 hour",
    unassignedTickets: 45,
    topAgents: [
      { name: "Ava Gilbert", count: 222, rank: 1 },
      { name: "Tobias Merritt", count: 201, rank: 2 },
      { name: "Riley Johnson", count: 187, rank: 3 },
      { name: "Sophie Williams", count: 175, rank: 4 },
    ],
    ticketsByStatus: [
      { name: "Open", count: 230, color: "#ff9800" },
      { name: "Pending", count: 111, color: "#2196f3" },
      { name: "Resolved", count: 589, color: "#4caf50" },
      { name: "Closed", count: 493, color: "#9e9e9e" },
    ],
    qaScores: {
      averageScore: 88,
      agents: [
        { name: "Ava Gilbert", score: 91 },
        { name: "Tobias Merritt", score: 89 },
        { name: "Riley Johnson", score: 87 },
        { name: "Sophie Williams", score: 85 },
      ]
    },
    ticketVolume: [
      { date: "2025-07-08T00:00:00.000Z", count: 380 },
      { date: "2025-07-09T00:00:00.000Z", count: 420 },
      { date: "2025-07-10T00:00:00.000Z", count: 500 },
      { date: "2025-07-11T00:00:00.000Z", count: 550 },
      { date: "2025-07-12T00:00:00.000Z", count: 450 },
      { date: "2025-07-13T00:00:00.000Z", count: 350 },
      { date: "2025-07-14T00:00:00.000Z", count: 400 },
    ]
  });

  useEffect(() => {
    // For future integration with real data:
    // This would fetch real data from your Supabase database
    const fetchDashboardData = async () => {
      if (!user) return;
      
      setIsLoading(true);
      try {
        // Manager-specific query logic could be implemented here
        // const { data: ticketsData } = await supabase
        //   .from('tickets')
        //   .select('*')
        //   .eq('assigned_manager', user.id);
        
        // For now, we'll use the mock data and just simulate loading
        setTimeout(() => {
          setIsLoading(false);
        }, 1000);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      }
    };
    
    fetchDashboardData();
  }, [user]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <CSATGauge score={dashboardData.csatScore} />
        )}
        
        {isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <TodaySummary 
            firstResponseTime={dashboardData.firstResponseTime}
            resolutionTime={dashboardData.resolutionTime}
            unassignedTickets={dashboardData.unassignedTickets}
          />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {isLoading ? (
          <Skeleton className="h-80 w-full" />
        ) : (
          <TopTicketSolvers agents={dashboardData.topAgents} />
        )}
        
        {isLoading ? (
          <Skeleton className="h-80 w-full md:col-span-2" />
        ) : (
          <div className="md:col-span-2">
            <TicketsByStatus data={dashboardData.ticketsByStatus} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {isLoading ? (
          <Skeleton className="h-80 w-full" />
        ) : (
          <QAScoresWidget 
            averageScore={dashboardData.qaScores.averageScore}
            agents={dashboardData.qaScores.agents}
          />
        )}
        
        {isLoading ? (
          <Skeleton className="h-80 w-full md:col-span-2" />
        ) : (
          <div className="md:col-span-2">
            <TicketVolumeChart data={dashboardData.ticketVolume} />
          </div>
        )}
      </div>

      <DashboardFooter />
    </div>
  );
};

export default ManagerDashboard;
