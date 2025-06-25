import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Filter, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import PageLayout from '@/components/layout/PageLayout';
import { Ticket as TicketType } from '@/lib/database.types';

interface Ticket {
  id: string;
  society_id?: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  flat_no?: string;
  wing_no?: string;
  location_of_issue?: string;
  assigned_to?: string;
  created_by: string;
  created_at?: string;
  updated_at?: string;
}

const TicketsPage = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<TicketType[]>([]);

  useEffect(() => {
    if (user?.societyId) {
      fetchTickets();
    }
  }, [user]);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, filterStatus, tickets]);

  const fetchTickets = async () => {
    if (!user?.societyId) return;

    try {
      const { data, error } = await supabase
        .from('tickets')
        .select(`
          *,
          society:societies(name)
        `)
        .eq('society_id', user.societyId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform data to ensure proper typing
      const transformedTickets = (data || []).map(ticket => ({
        ...ticket,
        priority: ticket.priority || 'medium',
        status: ticket.status || 'open',
        category: ticket.category || 'general'
      })) as TicketType[];

      setTickets(transformedTickets);
      setFilteredTickets(transformedTickets);
    } catch (error) {
      console.error('Error fetching tickets:', error);
      toast.error('Failed to fetch tickets');
    }
  };

  const applyFilters = () => {
    let filtered = [...tickets];

    if (searchQuery) {
      filtered = filtered.filter(
        (ticket) =>
          ticket.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          ticket.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter((ticket) => ticket.status === filterStatus);
    }

    setFilteredTickets(filtered);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleStatusFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilterStatus(e.target.value);
  };

  const isManager = user?.role === UserRole.MANAGER;
  const isAdmin = user?.role === UserRole.ADMIN;
  const canManage = isManager || isAdmin;

  return (
    <PageLayout title="Tickets" icon={<AlertCircle className="h-6 w-6" />}>
      <div className="space-y-6">
        {/* Filters and Actions */}
        <div className="flex justify-between items-center">
          <div className="flex gap-2">
            <Input
              type="search"
              placeholder="Search tickets..."
              value={searchQuery}
              onChange={handleSearchChange}
            />
            <select
              className="border rounded px-2 py-1"
              value={filterStatus}
              onChange={handleStatusFilterChange}
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {canManage && (
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Ticket
            </Button>
          )}
        </div>

        {/* Tickets Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTickets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No tickets found
                  </TableCell>
                </TableRow>
              ) : (
                filteredTickets.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell className="font-medium">{ticket.title}</TableCell>
                    <TableCell className="capitalize">{ticket.category}</TableCell>
                    <TableCell className="capitalize">{ticket.priority}</TableCell>
                    <TableCell className="capitalize">{ticket.status.replace('_', ' ')}</TableCell>
                    <TableCell>{format(new Date(ticket.created_at || ''), 'dd MMM yyyy')}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost">View</Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Create Ticket Dialog */}
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create New Ticket</DialogTitle>
              <DialogDescription>
                Add a new ticket to the system.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="title" className="text-right">
                  Title
                </Label>
                <Input id="title" value="" className="col-span-3" />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit">Create Ticket</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PageLayout>
  );
};

export default TicketsPage;
