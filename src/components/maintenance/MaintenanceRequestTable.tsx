
import React, { useState } from 'react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { type MaintenanceRequest } from '@/lib/database.types';
import { updateMaintenanceRequest } from '@/lib/database-operations';
import { toast } from 'sonner';
import { CheckCircle2, Clock, AlertCircle, BuildingIcon, DoorClosed } from 'lucide-react';

interface MaintenanceRequestTableProps {
  requests: MaintenanceRequest[];
  onRefresh: () => void;
}

const MaintenanceRequestTable: React.FC<MaintenanceRequestTableProps> = ({ requests, onRefresh }) => {
  const [selectedRequest, setSelectedRequest] = useState<MaintenanceRequest | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  
  const statusColors = {
    pending: 'bg-amber-500',
    in_progress: 'bg-blue-500',
    completed: 'bg-green-500',
    cancelled: 'bg-red-500'
  };
  
  const priorityColors = {
    high: 'bg-red-500',
    medium: 'bg-amber-500',
    low: 'bg-blue-500'
  };

  const showRequestDetails = (request: MaintenanceRequest) => {
    setSelectedRequest(request);
    setDetailsOpen(true);
  };

  const handleStatusChange = async (id: string, status: string) => {
    setIsUpdating(true);
    try {
      await updateMaintenanceRequest(id, {
        status: status as 'pending' | 'in_progress' | 'completed' | 'cancelled',
        completion_date: status === 'completed' ? new Date().toISOString() : undefined
      });
      
      toast.success('Status updated successfully');
      onRefresh();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  No maintenance requests found
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-medium">{request.title}</TableCell>
                  <TableCell className="capitalize">{request.type}</TableCell>
                  <TableCell>
                    {request.flat_number ? (
                      <div className="flex items-center gap-1">
                        <BuildingIcon className="h-3 w-3 text-muted-foreground" />
                        <span>{request.wing_building_no || ''}</span>
                        <DoorClosed className="h-3 w-3 text-muted-foreground" />
                        <span>{request.flat_number}</span>
                      </div>
                    ) : (
                      request.location_of_issue || 'Common Area'
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge className={priorityColors[request.priority]}>
                      {request.priority}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColors[request.status]}>
                      {request.status.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>{format(new Date(request.created_at || ''), 'dd MMM yyyy')}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end items-center gap-2">
                      <Select
                        value={request.status}
                        onValueChange={(value) => handleStatusChange(request.id, value)}
                        disabled={isUpdating}
                      >
                        <SelectTrigger className="w-[130px]">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      
                      <Button
                        variant="ghost"
                        onClick={() => showRequestDetails(request)}
                      >
                        View
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      
      {/* Request Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Maintenance Request Details</DialogTitle>
            <DialogDescription>
              Detailed information about the maintenance request
            </DialogDescription>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="space-y-4">
              <div className="flex justify-between">
                <div>
                  <h3 className="text-lg font-semibold">{selectedRequest.title}</h3>
                  <p className="text-sm text-muted-foreground capitalize">{selectedRequest.type}</p>
                </div>
                <div className="flex gap-2">
                  <Badge className={priorityColors[selectedRequest.priority]}>
                    {selectedRequest.priority}
                  </Badge>
                  <Badge className={statusColors[selectedRequest.status]}>
                    {selectedRequest.status.replace('_', ' ')}
                  </Badge>
                </div>
              </div>
              
              <div className="border rounded-lg p-4 space-y-3">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Description</h4>
                  <p>{selectedRequest.description}</p>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Location</h4>
                  {selectedRequest.flat_number ? (
                    <p>
                      Wing/Building: {selectedRequest.wing_building_no || 'N/A'}, 
                      Flat: {selectedRequest.flat_number}
                    </p>
                  ) : (
                    <p>{selectedRequest.location_of_issue || 'Common Area'}</p>
                  )}
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Created On</h4>
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span>{format(new Date(selectedRequest.created_at || ''), 'dd MMM yyyy, hh:mm a')}</span>
                    </div>
                  </div>
                  
                  {selectedRequest.completion_date && (
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Completed On</h4>
                      <div className="flex items-center gap-1">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        <span>{format(new Date(selectedRequest.completion_date), 'dd MMM yyyy, hh:mm a')}</span>
                      </div>
                    </div>
                  )}
                </div>
                
                {selectedRequest.assigned_to && (
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Assigned To</h4>
                    <p>{selectedRequest.assigned_to}</p>
                  </div>
                )}
              </div>
              
              <div className="flex justify-end gap-2">
                <Select
                  value={selectedRequest.status}
                  onValueChange={(value) => {
                    handleStatusChange(selectedRequest.id, value);
                    setDetailsOpen(false);
                  }}
                  disabled={isUpdating}
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="Update status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default MaintenanceRequestTable;
