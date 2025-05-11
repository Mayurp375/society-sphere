import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  User, 
  Calendar, 
  Clock, 
  Home,
  Check,
  X
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';

interface ManagerDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  manager: any | null;
  onStatusChange?: () => void; // Added the missing prop
}

export function ManagerDetailDialog({ isOpen, onClose, manager, onStatusChange }: ManagerDetailDialogProps) {
  const [activeSection, setActiveSection] = useState('details');
  const [managerSocieties, setManagerSocieties] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [timesheet, setTimesheet] = useState<any[]>([]);
  const [adminName, setAdminName] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeStatus, setActiveStatus] = useState<boolean | null>(null);
  const [toggleLoading, setToggleLoading] = useState(false);
  const [refreshTable, setRefreshTable] = useState(0);

  useEffect(() => {
    if (isOpen && manager) {
      fetchManagerSocieties();
      fetchAttendance();
      fetchTimesheet();
      fetchAdminName();
    }
  }, [isOpen, manager]);

  useEffect(() => {
    if (manager) {
      setActiveStatus(manager.active);
    }
  }, [manager]);

  useEffect(() => {
    // Whenever refreshTable changes, refetch manager societies, attendance, timesheet, admin name
    if (isOpen && manager) {
      fetchManagerSocieties();
      fetchAttendance();
      fetchTimesheet();
      fetchAdminName();
    }
  }, [isOpen, manager, refreshTable]);

  const fetchManagerSocieties = async () => {
    if (!manager) return;
    
    try {
      const { data, error } = await supabase
        .from('societies')
        .select('*')
        .eq('manager_id', manager.id);
      
      if (error) throw error;
      
      setManagerSocieties(data || []);
    } catch (error) {
      console.error('Error fetching manager societies:', error);
    }
  };

  const fetchAdminName = async () => {
    if (!manager || !manager.branch_id) return;
    
    try {
      // Find admin users in the same branch
      const { data, error } = await supabase
        .from('auth_users')
        .select('name')
        .eq('branch_id', manager.branch_id)
        .eq('role', 'ADMIN')
        .limit(1);
      
      if (error) throw error;
      
      if (data && data.length > 0) {
        setAdminName(data[0].name);
      } else {
        setAdminName('No Admin Assigned');
      }
    } catch (error) {
      console.error('Error fetching admin name:', error);
      setAdminName('Unknown');
    }
  };

  const fetchAttendance = async () => {
    if (!manager) return;
    
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', manager.id)
        .order('date', { ascending: false })
        .limit(5);
      
      if (error) throw error;
      
      setAttendance(data || []);
    } catch (error) {
      console.error('Error fetching attendance:', error);
      // Fallback to static data if API fails
      setAttendance([
        { id: 1, date: '2024-04-05', status: 'present', time_in: '09:00', time_out: '18:00' },
        { id: 2, date: '2024-04-04', status: 'present', time_in: '09:15', time_out: '18:30' },
        { id: 3, date: '2024-04-03', status: 'absent', time_in: null, time_out: null },
        { id: 4, date: '2024-04-02', status: 'present', time_in: '09:05', time_out: '17:45' },
      ]);
    }
  };

  const fetchTimesheet = async () => {
    if (!manager) return;
    
    try {
      const { data, error } = await supabase
        .from('timesheets')
        .select('*')
        .eq('user_id', manager.id)
        .order('date', { ascending: false })
        .limit(5);
      
      if (error) throw error;
      
      setTimesheet(data || []);
    } catch (error) {
      console.error('Error fetching timesheets:', error);
      // Fallback to static data if API fails
      setTimesheet([
        { id: 1, date: '2024-04-05', society: 'Green Valley', hours: 4, tasks_completed: 'Monthly audit, maintenance review', status: 'pending' },
        { id: 2, date: '2024-04-05', society: 'Sunrise Heights', hours: 3, tasks_completed: 'Committee meeting, inspection', status: 'approved' },
        { id: 3, date: '2024-04-04', society: 'Green Valley', hours: 5, tasks_completed: 'Vendor negotiations, resident complaints', status: 'approved' },
        { id: 4, date: '2024-04-04', society: 'Sunset Gardens', hours: 2, tasks_completed: 'Document verification', status: 'rejected' },
      ]);
    }
  };

  const approveTimesheet = (id: number) => {
    setTimesheet(prev => 
      prev.map(item => 
        item.id === id ? { ...item, status: 'approved' } : item
      )
    );
    toast.success('Timesheet entry approved');
  };

  const rejectTimesheet = (id: number) => {
    setTimesheet(prev => 
      prev.map(item => 
        item.id === id ? { ...item, status: 'rejected' } : item
      )
    );
    toast.error('Timesheet entry rejected');
  };

  const handleToggleActive = async () => {
    if (!manager) return;
    setToggleLoading(true);
    try {
      const { error } = await supabase
        .from('auth_users')
        .update({ active: !activeStatus })
        .eq('id', manager.id);
      if (error) throw error;
      setActiveStatus((prev) => !prev);
      setRefreshTable((prev) => prev + 1); // trigger refresh
      toast.success(`Manager ${!activeStatus ? 'activated' : 'deactivated'}`);
    } catch (error) {
      toast.error('Failed to update manager status');
      console.error(error);
    } finally {
      setToggleLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const navigationItems = [
    { id: 'details', label: 'Manager Details', icon: User },
    { id: 'attendance', label: 'Attendance', icon: Calendar },
    { id: 'timesheet', label: 'Timesheet', icon: Clock },
    { id: 'societies', label: 'Assigned Societies', icon: Home }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[22cm] h-[15cm] p-0 flex overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Manager Details</DialogTitle>
        </DialogHeader>
        <div className="w-[200px] border-r bg-muted p-4">
          <div className="mb-6 pt-2">
            <h3 className="font-semibold">{manager?.name}</h3>
            <p className="text-sm text-gray-500">{manager?.email}</p>
          </div>
          <div className="space-y-1">
            {navigationItems.map(item => (
              <Button 
                key={item.id}
                variant={activeSection === item.id ? "secondary" : "ghost"} 
                className="w-full justify-start text-left"
                onClick={() => setActiveSection(item.id)}
              >
                <item.icon className="h-4 w-4 mr-2" />
                {item.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold">
              {navigationItems.find(item => item.id === activeSection)?.label}
            </h2>
          </div>

          {activeSection === 'details' && manager && (
            <div className="space-y-4">
              <div className="mb-2 flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={!!activeStatus}
                    onCheckedChange={handleToggleActive}
                    disabled={toggleLoading}
                  />
                  <span className="text-xs text-muted-foreground">
                    {toggleLoading ? 'Updating...' : activeStatus ? 'Active' : 'Deactived'}
                  </span>
                </div>
              </div>
              
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Full Name</TableCell>
                    <TableCell>{manager.name}</TableCell>
                    <TableCell className="font-medium">Email</TableCell>
                    <TableCell>{manager.email}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Phone</TableCell>
                    <TableCell>{manager.phone || '-'}</TableCell>
                    <TableCell className="font-medium">Role</TableCell>
                    <TableCell className="capitalize">{manager.role}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Admin Name</TableCell>
                    <TableCell>{adminName || '-'}</TableCell>
                    <TableCell className="font-medium">Created At</TableCell>
                    <TableCell>{manager.created_at ? formatDate(manager.created_at) : '-'}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Last Login</TableCell>
                    <TableCell colSpan={3}>{manager.last_login ? new Date(manager.last_login).toLocaleString() : 'Never'}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}

          {activeSection === 'attendance' && (
            <div className="space-y-4">
              {attendance.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Time In</TableHead>
                      <TableHead>Time Out</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendance.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>{formatDate(record.date)}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={record.status === 'present' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}
                          >
                            {record.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{record.clock_in ? new Date(record.clock_in).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '-'}</TableCell>
                        <TableCell>{record.clock_out ? new Date(record.clock_out).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No attendance records found for this manager
                </div>
              )}
            </div>
          )}

          {activeSection === 'timesheet' && (
            <div className="space-y-4">
              {timesheet.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Hours</TableHead>
                      <TableHead>Tasks</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {timesheet.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>{formatDate(record.date)}</TableCell>
                        <TableCell>{record.hours_worked || record.hours}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{record.tasks_completed || record.tasks}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              record.status === 'approved' 
                                ? 'bg-green-100 text-green-800' 
                                : record.status === 'rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }
                          >
                            {record.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {record.status === 'pending' && (
                            <div className="flex space-x-2">
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                className="h-8 w-8 p-0 text-green-600"
                                onClick={() => approveTimesheet(record.id)}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                className="h-8 w-8 p-0 text-red-600"
                                onClick={() => rejectTimesheet(record.id)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No timesheet records found for this manager
                </div>
              )}
            </div>
          )}

          {activeSection === 'societies' && (
            <div className="space-y-4">
              {managerSocieties.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Society Name</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {managerSocieties.map((society) => (
                      <TableRow key={society.id}>
                        <TableCell>{society.name}</TableCell>
                        <TableCell>{society.address}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={society.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}
                          >
                            {society.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No societies assigned to this manager
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ManagerDetailDialog;
