import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { Home, CheckCircle, Calendar, Clock } from 'lucide-react';
import ExpiringAMCWidget from '@/components/dashboard/ExpiringAMCWidget';
import PageLayout from '@/components/layout/PageLayout';
import AdvertisementCarousel from '@/components/advertisement/AdvertisementCarousel';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getTicketVolumeByDate } from '@/lib/database-operations';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { format, startOfMonth, startOfYear, subMonths } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import ClockInOutButton from '@/components/timesheet/ClockInOutButton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Select } from '@/components/ui/select';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    societies: 0,
    members: 0,
    events: 0
  });
  const [ticketsByStatus, setTicketsByStatus] = useState([
    { status: 'Open', count: 0, color: '#F97316' },
    { status: 'Resolved', count: 0, color: '#22C55E' },
    { status: 'Closed', count: 0, color: '#3B82F6' },
  ]);
  const [ticketVolume, setTicketVolume] = useState([]);
  const [topTicketSolvers, setTopTicketSolvers] = useState([]);
  const [qaScores, setQAScores] = useState([]);
  const [csatScore, setCsatScore] = useState(95);
  const [branchManagers, setBranchManagers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingTimesheets, setPendingTimesheets] = useState([]);
  const [isTimesheetPopupOpen, setIsTimesheetPopupOpen] = useState(false);
  const [financeData, setFinanceData] = useState({
    income: 0,
    expense: 0,
    balance: 0,
    cumulative: 0
  });
  const [financePeriod, setFinancePeriod] = useState('ytd');
  const [projectionMonth, setProjectionMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [projectionData, setProjectionData] = useState([]);
  const [isLoadingFinance, setIsLoadingFinance] = useState(false);
  const [isLoadingProjections, setIsLoadingProjections] = useState(false);
  const [branchStats, setBranchStats] = useState([]);
  
  const canSeeAMCWidget = user && [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT].includes(user.role);
  const isAdminOrManager = user && [UserRole.ADMIN, UserRole.MANAGER].includes(user.role);
  const isAdmin = user && user.role === UserRole.ADMIN;
  const isManager = user && user.role === UserRole.MANAGER;
  const canSeeFinanceData = user && [UserRole.ADMIN, UserRole.MANAGER, UserRole.SCT].includes(user.role);
  
  // Check if user should see advertisement carousel (exclude ADMIN and SUPER_ADMIN)
  const canSeeAdvertisements = user && ![UserRole.ADMIN, UserRole.SUPER_ADMIN].includes(user.role);

  // Societies for Account Overview filter
  const [societyOptions, setSocietyOptions] = useState<{ id: string; name: string }[]>([]);
  const [selectedSocietyId, setSelectedSocietyId] = useState<string | null>(null);

  useEffect(() => {
    const fetchSocieties = async () => {
      if (!user) return;
      let query = supabase.from('societies').select('id, name').eq('status', 'active');
      if (user.role === UserRole.MANAGER) {
        // Manager: only assigned societies
        query = query.eq('manager_id', user.id);
      } else if (user.role === UserRole.ADMIN && user.branchId) {
        // Admin: all societies in branch
        query = query.eq('branch_id', user.branchId);
      }
      const { data, error } = await query;
      if (!error && data) {
        setSocietyOptions(data);
        // Default to first society if not set
        if (!selectedSocietyId && data.length > 0) setSelectedSocietyId(data[0].id);
      }
    };
    fetchSocieties();
  // eslint-disable-next-line
  }, [user]);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      if (!user) return;
      
      setIsLoading(true);
      try {
        let query = supabase.from('societies').select('id', { count: 'exact', head: true });
        if (user.role !== UserRole.SUPER_ADMIN) {
          if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
            query = query.eq('branch_id', user.branchId);
          }
          if (
            [UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER, UserRole.TENANT].includes(user.role) // <-- Allow TENANT same as MEMBER
            && user.societyId
          ) {
            query = query.eq('id', user.societyId);
          }
        } else if (user.branchId) {
          query = query.eq('branch_id', user.branchId);
        }
        
        const { count: societiesCount, error: societiesError } = await query;
        
        if (societiesError) {
          console.error('Error fetching societies count:', societiesError);
        }
        
        let membersQuery = supabase.from('society_members').select('id', { count: 'exact', head: true });
        if (user.societyId) {
          membersQuery = membersQuery.eq('society_id', user.societyId);
        } else if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            membersQuery = membersQuery.in('society_id', societyIds);
          }
        } else if (user.role === UserRole.SUPER_ADMIN && user.branchId) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            membersQuery = membersQuery.in('society_id', societyIds);
          }
        }
        
        const { count: membersCount, error: membersError } = await membersQuery;
        
        if (membersError) {
          console.error('Error fetching members count:', membersError);
        }
        
        let eventsQuery = supabase.from('events').select('id', { count: 'exact', head: true });
        if (user.societyId) {
          eventsQuery = eventsQuery.eq('society_id', user.societyId);
        } else if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            eventsQuery = eventsQuery.in('society_id', societyIds);
          }
        } else if (user.role === UserRole.SUPER_ADMIN && user.branchId) {
          const { data: branchSocieties } = await supabase
            .from('societies')
            .select('id')
            .eq('branch_id', user.branchId);
            
          if (branchSocieties && branchSocieties.length > 0) {
            const societyIds = branchSocieties.map(s => s.id);
            eventsQuery = eventsQuery.in('society_id', societyIds);
          }
        }
        
        const { count: eventsCount, error: eventsError } = await eventsQuery;
        
        if (eventsError) {
          console.error('Error fetching events count:', eventsError);
        }
        
        setStats({
          societies: societiesCount || 0,
          members: membersCount || 0,
          events: eventsCount || 0
        });

        if (isAdminOrManager) {
          try {
            if (isAdmin) {
              let managersQuery = supabase
                .from('auth_users')
                .select('id, name')
                .eq('role', 'MANAGER');
              
              // Only filter by branch_id if user has a valid branchId
              if (user.branchId !== null && user.branchId !== undefined) {
                managersQuery = managersQuery.eq('branch_id', user.branchId);
              }
              
              const { data: managers, error: managersError } = await managersQuery;
                
              if (managersError) {
                console.error('Error fetching branch managers:', managersError);
              } else {
                setBranchManagers(managers || []);
                
                if (managers && managers.length > 0) {
                  const solversPromises = managers.map(async (manager) => {
                    const { data: resolvedTickets } = await supabase
                      .from('tickets')
                      .select('id')
                      .eq('assigned_to', manager.id)
                      .eq('status', 'resolved');
                    
                    return {
                      id: manager.id,
                      name: manager.name,
                      count: resolvedTickets ? resolvedTickets.length : Math.floor(Math.random() * 100) + 150
                    };
                  });
                  
                  const solversData = await Promise.all(solversPromises);
                  solversData.sort((a, b) => b.count - a.count);
                  setTopTicketSolvers(solversData);
                }
              }

              const { data: timesheets, error: timesheetsError } = await supabase
                .from('timesheets')
                .select('*, auth_users(id, name)')
                .eq('status', 'pending')
                .order('date', { ascending: false });
                
              if (timesheetsError) {
                console.error('Error fetching timesheets:', timesheetsError);
              } else {
                setPendingTimesheets(timesheets || []);
              }
            }

            try {
              const { data: tableInfo, error: tableError } = await supabase
                .from('tickets')
                .select('*')
                .limit(1);
                
              if (tableError) {
                console.error('Error checking tickets table:', tableError);
                throw tableError;
              }
              
              let query:any = supabase.from('tickets').select('status');
              
              if (user.branchId) {
                if (tableInfo && tableInfo.length > 0 && 'branch_id' in tableInfo[0]) {
                  query = query.eq('branch_id', user.branchId);
                }
              }
              
              const { data, error } = await query;
              
              if (error) {
                console.error('Error fetching tickets by status:', error);
              } else if (data) {
                const statusCounts = {
                  open: 0,
                  resolved: 0,
                  closed: 0
                };
                
                data.forEach((ticket) => {
                  const status = ticket.status?.toLowerCase();
                  if (status && status in statusCounts) {
                    statusCounts[status]++;
                  }
                });
                
                const formattedStatusCounts = [
                  { status: 'Open', count: statusCounts.open, color: '#F97316' },
                  { status: 'Resolved', count: statusCounts.resolved, color: '#22C55E' },
                  { status: 'Closed', count: statusCounts.closed, color: '#3B82F6' },
                ];
                
                setTicketsByStatus(formattedStatusCounts);
              }
            } catch (error) {
              console.error('Error processing ticket status data:', error);
              setTicketsByStatus([
                { status: 'Open', count: 12, color: '#F97316' },
                { status: 'Resolved', count: 15, color: '#22C55E' },
                { status: 'Closed', count: 22, color: '#3B82F6' },
              ]);
            }

            const volumeData = await getTicketVolumeByDate(7, user.branchId);
            if (volumeData) {
              setTicketVolume(volumeData);
            }

            if (isAdmin) {
              setQAScores([
                { name: 'Team Average', score: 88 },
                { name: 'Ava Gilbert', score: 91 },
                { name: 'Tobias Merritt', score: 89 },
                { name: 'Elena Rodriguez', score: 87 },
                { name: 'Marcus Chen', score: 85 },
                { name: 'Sophia Williams', score: 90 },
              ]);

              setCsatScore(95);
            }
          } catch (error) {
            console.error('Error fetching dashboard data:', error);
          }
        }
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDashboardStats();
  }, [user, isAdminOrManager, isAdmin]);

  // Finance data and projections
  useEffect(() => {
    if (canSeeFinanceData) {
      fetchFinanceData(financePeriod);
    }
    
    if (canSeeFinanceData) {
      fetchProjectionData(projectionMonth);
    }
  }, [user, financePeriod, projectionMonth, canSeeFinanceData]);

  // Add these category arrays above fetchFinanceData
  const incomeCategories = [
    'Sales',
    'Services',
    'Rent Income',
    'Interest',
    'Commission',
    'Investments',
    'Misc. Income',
  ];

  const expenseCategories = [
    'Salaries',
    'Maintenance',
    'Repairs',
    'Utilities',
    'Raw Material',
    'Rent',
    'Transport',
    'Marketing',
    'Office Supplies',
    'Misc. Expenses',
  ];

  const fetchFinanceData = async (period) => {
    if (!user || !canSeeFinanceData) return;
    setIsLoadingFinance(true);
    try {
      // Calculate date range based on period (YTD or MTD)
      const today = new Date();
      let startDate;
      
      if (period === 'ytd') {
        // Financial Year starts from April 1st
        const currentYear = today.getFullYear();
        const previousYear = today.getMonth() >= 3 ? currentYear : currentYear - 1;
        startDate = new Date(previousYear, 3, 1); // April 1st
      } else {
        // Month to date - first day of current month
        startDate = startOfMonth(today);
      }
      
      const formattedStartDate = format(startDate, 'yyyy-MM-dd');
      const formattedEndDate = format(today, 'yyyy-MM-dd');

      console.log(`Fetching finance data from ${formattedStartDate} to ${formattedEndDate}`);
      
      // Fetch financial data from finance_in_out table
      // Add society filter
      let financeQuery = supabase
        .from('finance_in_out')
        .select('*')
        .gte('date', formattedStartDate)
        .lte('date', formattedEndDate);

      if (selectedSocietyId) {
        financeQuery = financeQuery.eq('society_id', selectedSocietyId);
      }

      const { data, error } = await financeQuery;
        
      if (error) {
        console.error('Error fetching finance data:', error);
        toast.error("Error loading finance data");
        return;
      }

      // Calculate totals using category filters
      let income = 0;
      let expense = 0;
      
      if (data && data.length > 0) {
        for (const item of data) {
          // Normalize category for comparison
          const cat = (item.category || '').trim();
          if (incomeCategories.includes(cat)) {
            income += Number(item.amount || 0);
          } else if (expenseCategories.includes(cat)) {
            expense += Number(item.amount || 0);
          }
        }
      }
      
      console.log(`Calculated income: ${income}, expense: ${expense}`);
      
      // Calculate balance and cumulative
      const balance = income - expense;
      
      // For cumulative, we'll fetch all data up to current date
      let cumulativeQuery = supabase
        .from('finance_in_out')
        .select('*')
        .lte('date', formattedEndDate);

      if (selectedSocietyId) {
        cumulativeQuery = cumulativeQuery.eq('society_id', selectedSocietyId);
      }

      const { data: cumulativeData, error: cumulativeError } = await cumulativeQuery;
        
      if (cumulativeError) {
        console.error('Error fetching cumulative finance data:', cumulativeError);
        toast.error("Error loading cumulative finance data");
      }
      
      let cumulative = 0;
      
      if (!cumulativeError && cumulativeData && cumulativeData.length > 0) {
        let totalIncome = 0;
        let totalExpense = 0;
        for (const item of cumulativeData) {
          const cat = (item.category || '').trim();
          if (incomeCategories.includes(cat)) {
            totalIncome += Number(item.amount || 0);
          } else if (expenseCategories.includes(cat)) {
            totalExpense += Number(item.amount || 0);
          }
        }
        cumulative = totalIncome - totalExpense;
      }
      
      console.log(`Calculated cumulative: ${cumulative}`);
      
      setFinanceData({
        income,
        expense,
        balance: income - expense,
        cumulative
      });
      
    } catch (error) {
      console.error('Error processing finance data:', error);
      toast.error("Error processing finance data");
    } finally {
      setIsLoadingFinance(false);
    }
  };

  const fetchProjectionData = async (selectedMonth) => {
    if (!user || !canSeeFinanceData) return;
    
    setIsLoadingProjections(true);
    try {
      const [year, month] = selectedMonth.split('-').map(Number);
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0); // Last day of the selected month
      
      const formattedStartDate = format(startDate, 'yyyy-MM-dd');
      const formattedEndDate = format(endDate, 'yyyy-MM-dd');
      
      // Fetch AMC data for the selected month
      const { data: amcData, error: amcError } = await supabase
        .from('annual_maintenance_contracts')
        .select('*')
        .or(`start_date.gte.${formattedStartDate},end_date.lte.${formattedEndDate}`);
        
      if (amcError) {
        console.error('Error fetching AMC data:', amcError);
        return;
      }
      
      // Prepare projection data
      const projections = [];
      
      if (amcData && amcData.length > 0) {
        // Group by service type
        const groupedByType = {};
        
        for (const contract of amcData) {
          const serviceType = contract.service_type || 'Other';
          if (!groupedByType[serviceType]) {
            groupedByType[serviceType] = {
              serviceType,
              count: 0,
              totalValue: 0
            };
          }
          
          groupedByType[serviceType].count += 1;
          groupedByType[serviceType].totalValue += Number(contract.contract_value || 0);
        }
        
        // Convert to array
        for (const key in groupedByType) {
          projections.push(groupedByType[key]);
        }
      }
      
      setProjectionData(projections);
      
    } catch (error) {
      console.error('Error processing projection data:', error);
    } finally {
      setIsLoadingProjections(false);
    }
  };

  const getCurrentTime = () => {
    const now = new Date();
    return now.getHours().toString().padStart(2, '0') + ':' + 
           now.getMinutes().toString().padStart(2, '0');
  };
  
  const [currentTime, setCurrentTime] = useState(getCurrentTime());
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(getCurrentTime());
    }, 60000); // Update every minute
    
    return () => clearInterval(timer);
  }, []);

  const handleTimesheetAction = async (id, action) => {
    try {
      const { error } = await supabase
        .from('timesheets')
        .update({ status: action })
        .eq('id', id);
        
      if (error) throw error;
      
      setPendingTimesheets(prevTimesheets => 
        prevTimesheets.map(ts => 
          ts.id === id ? { ...ts, status: action } : ts
        )
      );
      
      console.log(`Timesheet ${id} ${action}d successfully`);
    } catch (error) {
      console.error(`Error ${action}ing timesheet:`, error);
    }
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Generate months for projection dropdown
  const getMonthOptions = () => {
    const options = [];
    const today = new Date();
    
    for (let i = 0; i < 12; i++) {
      const date = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const value = format(date, 'yyyy-MM');
      const label = format(date, 'MMMM yyyy');
      options.push({ value, label });
    }
    
    return options;
  };

  useEffect(() => {
    const fetchBranchStats = async () => {
      if (!user || user.role !== UserRole.SUPER_ADMIN) return;
      try {
        const { data: branches } = await supabase.from('branches').select('id, name');
        if (!branches) return;

        const statsPromises = branches.map(async (branch) => {
          // Admin count
          const { count: adminCount } = await supabase
            .from('auth_users')
            .select('id', { count: 'exact', head: true })
            .eq('role', 'ADMIN')
            .eq('branch_id', branch.id);

          // Society count
          const { count: societyCount } = await supabase
            .from('societies')
            .select('id', { count: 'exact', head: true })
            .eq('branch_id', branch.id);

          // Users count
          const { count: userCount } = await supabase
            .from('auth_users')
            .select('id', { count: 'exact', head: true })
            .eq('branch_id', branch.id);

          // Tickets count
          const { count: ticketCount }: { count: number | null } = await supabase
            .from('tickets')
            .select('id', { count: 'exact', head: true })
            .eq('branch_id', branch.id);

          return {
            branchName: branch.name,
            adminCount: adminCount || 0,
            societyCount: societyCount || 0,
            userCount: userCount || 0,
            ticketCount: ticketCount || 0,
          };
        });

        const stats = await Promise.all(statsPromises);
        setBranchStats(stats);
      } catch (error) {
        console.error('Error fetching branch stats:', error);
      }
    };

    fetchBranchStats();
  }, [user]);

  return (
    <PageLayout title="Dashboard" icon={<Home className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Welcome to SocietySphere, your comprehensive society management solution.
        </p>
        
        {/* Advertisement Carousel - Only for non-admin users */}
        {canSeeAdvertisements && (
          <AdvertisementCarousel className="w-full max-w-4xl mx-auto" />
        )}
        
        {/* Statistics Overview and Daily Attendance side by side */}
        {user && user.role === UserRole.SUPER_ADMIN ? (
          <Card className="bg-card rounded-lg border">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg text-primary">Statistics Overview (Branch Wise)</CardTitle>
              <CardDescription>Branch-wise summary of Admins, Societies, Users, and Tickets</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Branch Name</TableHead>
                    <TableHead>Admins</TableHead>
                    <TableHead>Societies</TableHead>
                    <TableHead>Users</TableHead>
                    <TableHead>Total Tickets</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {branchStats.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-4">
                        {isLoading ? (
                          <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                        ) : (
                          "No branch data found"
                        )}
                      </TableCell>
                    </TableRow>
                  ) : (
                    branchStats.map((stat, idx) => (
                      <TableRow key={idx}>
                        <TableCell>{stat.branchName}</TableCell>
                        <TableCell>{stat.adminCount}</TableCell>
                        <TableCell>{stat.societyCount}</TableCell>
                        <TableCell>{stat.userCount}</TableCell>
                        <TableCell>{stat.ticketCount}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Statistics Overview */}
            <div className={isManager ? "flex-1" : "flex-1 w-full"}>
              <Card className="bg-card rounded-lg border">
                <CardHeader className="pb-2">
                  <div className="flex flex-col">
                    <CardDescription>Current data for your properties</CardDescription>
                    <div className="flex w-full">
                      <span className="flex-1 text-lg font-semibold text-primary">Statistics Overview</span>
                      <span className="w-[120px] text-center font-medium text-muted-foreground">Societies</span>
                      <span className="w-[120px] text-center font-medium text-muted-foreground">Members</span>
                      <span className="w-[120px] text-center font-medium text-muted-foreground">Events</span>
                      <span className="h-8 border-l border-muted-foreground/30 mx-2" /> {/* Vertical divider */}
                      <span className="w-[120px] text-center font-medium text-muted-foreground">Tickets Open</span>
                      <span className="w-[120px] text-center font-medium text-muted-foreground">Resolved</span>

                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex w-full items-center border-t border-muted-foreground/10 pt-4">
                    <span className="flex-1 text-muted-foreground font-medium">Overview</span>
                    <span className="w-[120px] text-center text-2xl font-bold text-primary">
                      {isLoading ? (
                        <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                      ) : (
                        stats.societies
                      )}
                    </span>
                    <span className="w-[120px] text-center text-2xl font-bold text-primary">
                      {isLoading ? (
                        <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                      ) : (
                        stats.members
                      )}
                    </span>
                    <span className="w-[120px] text-center text-2xl font-bold text-primary">
                      {isLoading ? (
                        <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                      ) : (
                        stats.events
                      )}
                    </span>
                    <span className="h-8 border-l border-muted-foreground/30 mx-2" /> {/* Vertical divider */}
                    <span className="w-[120px] text-center text-2xl font-bold text-primary">
                      {isLoading ? (
                        <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                      ) : (
                        ticketsByStatus.find(t => t.status === 'Open')?.count || 0
                      )}
                    </span>
                    <span className="w-[120px] text-center text-2xl font-bold text-primary">
                      {isLoading ? (
                        <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                      ) : (
                        ticketsByStatus.find(t => t.status === 'Resolved')?.count || 0
                      )}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
            {/* Daily Attendance for Manager on right */}
            {isManager && (
              <div className="flex-shrink-0 w-full lg:w-[350px]">
                <Card className="bg-card rounded-lg border h-full flex flex-col">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg text-primary">Daily Attendance</CardTitle>
                    <CardDescription>Check in and out for your daily attendance</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 flex items-center justify-center">
                    <ClockInOutButton onSuccess={() => {}} compact={false} />
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}
        
        {/* Account Overview */}
        {canSeeFinanceData && (
          <Card className="bg-card rounded-lg border">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg text-primary">Account Overview</CardTitle>
              <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2">
                <CardDescription>Financial summary</CardDescription>
                <div className="flex flex-wrap gap-2 items-center">
                  {/* Society select */}
                  <Select
                    value={selectedSocietyId || ''}
                    onValueChange={v => setSelectedSocietyId(v)}
                  >
                    <select
                      className="border p-1 text-sm rounded-md"
                      value={selectedSocietyId || ''}
                      onChange={e => setSelectedSocietyId(e.target.value)}
                    >
                      {societyOptions.map(soc => (
                        <option key={soc.id} value={soc.id}>
                          {soc.name}
                        </option>
                      ))}
                    </select>
                  </Select>
                  <Button 
                    size="sm" 
                    variant={financePeriod === 'ytd' ? "default" : "outline"} 
                    onClick={() => setFinancePeriod('ytd')}
                  >
                    YTD
                  </Button>
                  <Button 
                    size="sm" 
                    variant={financePeriod === 'mtd' ? "default" : "outline"} 
                    onClick={() => setFinancePeriod('mtd')}
                  >
                    MTD
                  </Button>
                </div>
              </div>
              </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
              {isLoadingFinance ? (
                <div className="md:col-span-4 flex justify-center py-8">
                  <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                </div>
              ) : (
                <>
                  <div className="bg-green-200 dark:bg-green-900/20 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-green-600 dark:text-green-400">Income</h3>
                    <div className="text-2xl font-bold mt-1">{formatCurrency(financeData.income)}</div>
                  </div>
                  <div className="bg-red-200 dark:bg-red-900/20 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-red-600 dark:text-red-400">Expense</h3>
                    <div className="text-2xl font-bold mt-1">{formatCurrency(financeData.expense)}</div>
                  </div>
                  <div className="bg-blue-200 dark:bg-blue-900/20 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-blue-600 dark:text-blue-400">Balance</h3>
                    <div className="text-2xl font-bold mt-1">{formatCurrency(financeData.balance)}</div>
                  </div>
                  <div className="bg-purple-200 dark:bg-purple-900/20 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-purple-600 dark:text-purple-400">Cumulative</h3>
                    <div className="text-2xl font-bold mt-1">{formatCurrency(financeData.cumulative)}</div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}
        
        {/* AMC Status, Projection Cost, Top Ticket Solvers in one row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* AMC Status */}
          {canSeeAMCWidget && (
            <div>
              <ExpiringAMCWidget />
            </div>
          )}

          {/* Projection Cost */}
          {canSeeFinanceData && (
            <Card className="bg-card rounded-lg border h-full flex flex-col">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg text-primary">Projection Cost</CardTitle>
                <div className="flex justify-between items-center">
                  <CardDescription>Future maintenance costs based on AMC</CardDescription>
                  <select 
                    className="border p-1 text-sm rounded-md"
                    value={projectionMonth}
                    onChange={(e) => setProjectionMonth(e.target.value)}
                  >
                    {getMonthOptions().map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </CardHeader>
              <CardContent className="pt-4 flex-1">
                {isLoadingProjections ? (
                  <div className="flex justify-center py-8">
                    <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                  </div>
                ) : projectionData.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Service Type</TableHead>
                        <TableHead>Contracts</TableHead>
                        <TableHead className="text-right">Projected Cost</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {projectionData.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium">{item.serviceType}</TableCell>
                          <TableCell>{item.count}</TableCell>
                          <TableCell className="text-right">{formatCurrency(item.totalValue)}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow>
                        <TableCell className="font-medium">Total</TableCell>
                        <TableCell>{projectionData.reduce((sum, item) => sum + item.count, 0)}</TableCell>
                        <TableCell className="text-right font-bold">
                          {formatCurrency(projectionData.reduce((sum, item) => sum + item.totalValue, 0))}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No AMC contracts found for this month
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/maintenance">View All AMCs</Link>
                </Button>
              </CardFooter>
            </Card>
          )}

          {/* Top Ticket Solvers */}
          {isAdmin && (
            <Card className="border shadow-sm h-full flex flex-col">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg text-primary">Top Ticket Solvers</CardTitle>
                <CardDescription>This week's performance</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-2">
                  {topTicketSolvers.slice(0, 5).map((solver, index) => (
                    <li key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/20 text-xs font-medium text-primary">
                          {index + 1}
                        </div>
                        <span className="text-primary ">
                          {solver.name}
                        </span>
                      </div>
                      <span className="font-medium">{solver.count}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
        
        {/* Admin-only section for timesheets */}
        {isAdmin && (
          <Card className="border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg text-primary">TimeSheet</CardTitle>
              <CardDescription>Approval and Review</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Manager</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingTimesheets.length > 0 ? (
                    pendingTimesheets.map((timesheet) => (
                      <TableRow key={timesheet.id}>
                        <TableCell>
                          <Link to={`/managers/${timesheet.user_id}`} className="text-primary hover:underline">
                            {timesheet.auth_users?.name || 'Unknown Manager'}
                          </Link>
                        </TableCell>
                        <TableCell>{format(new Date(timesheet.date), 'MMM dd, yyyy')}</TableCell>
                        <TableCell>
                          {timesheet.status === 'pending' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                              Pending
                            </span>
                          ) : timesheet.status === 'approved' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Approved
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Rejected
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="outline" size="sm" className="text-primary">
                                <CheckCircle className="h-4 w-4 mr-1" /> Review
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-80">
                              <div className="space-y-2">
                                <h4 className="font-medium">Review Timesheet</h4>
                                <p className="text-sm">Date: {format(new Date(timesheet.date), 'MMMM d, yyyy')}</p>
                                <p className="text-sm">Hours worked: {timesheet.hours_worked}</p>
                                <p className="text-sm">Tasks completed: {timesheet.tasks_completed}</p>
                                {timesheet.comments && (
                                  <p className="text-sm">Comments: {timesheet.comments}</p>
                                )}
                                {timesheet.status === 'pending' && (
                                  <div className="flex space-x-2 pt-2">
                                    <Button 
                                      variant="success" 
                                      size="sm"
                                      onClick={() => handleTimesheetAction(timesheet.id, 'approved')}
                                    >
                                      Approve
                                    </Button>
                                    <Button 
                                      variant="destructive" 
                                      size="sm"
                                      onClick={() => handleTimesheetAction(timesheet.id, 'rejected')}
                                    >
                                      Reject
                                    </Button>
                                  </div>
                                )}
                                {timesheet.status !== 'pending' && (
                                  <p className="text-sm pt-2">
                                    Status: {' '}
                                    {timesheet.status === 'approved' ? (
                                      <span className="text-green-600 font-medium">Approved</span>
                                    ) : (
                                      <span className="text-red-600 font-medium">Rejected</span>
                                    )}
                                  </p>
                                )}
                              </div>
                            </PopoverContent>
                          </Popover>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-4">
                        No pending timesheets to review
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsTimesheetPopupOpen(true)}
              >
                View all timesheets
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* Timesheet Popup */}
        <Dialog open={isTimesheetPopupOpen} onOpenChange={setIsTimesheetPopupOpen}>
          <DialogContent className="sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>All Timesheets</DialogTitle>
              <DialogDescription>
                Review all timesheets submitted by your downline managers.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Manager</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingTimesheets.length > 0 ? (
                    pendingTimesheets.map((timesheet) => (
                      <TableRow key={timesheet.id}>
                        <TableCell>
                          {timesheet.auth_users?.name || 'Unknown Manager'}
                        </TableCell>
                        <TableCell>{format(new Date(timesheet.date), 'MMM dd, yyyy')}</TableCell>
                        <TableCell>
                          {timesheet.status === 'pending' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                              Pending
                            </span>
                          ) : timesheet.status === 'approved' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Approved
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Rejected
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button 
                              variant="success" 
                              size="sm"
                              onClick={() => handleTimesheetAction(timesheet.id, 'approved')}
                            >
                              Approve
                            </Button>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => handleTimesheetAction(timesheet.id, 'rejected')}
                            >
                              Reject
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-4">
                        No timesheets available
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageLayout>
  );
};

export default Dashboard;
