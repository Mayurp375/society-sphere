
import React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export type StatusType = 'active' | 'inactive' | 'pending' | 'open' | 'in-progress' | 'resolved' | 'closed' | 'scheduled' | 'cancelled' | 'completed' | string;
export type PriorityType = 'low' | 'medium' | 'high' | 'critical' | string;

interface StatusBadgeProps {
  status: StatusType;
  className?: string;
}

const getStatusColor = (status: StatusType) => {
  switch (status.toLowerCase()) {
    case 'active':
    case 'open':
    case 'scheduled':
      return 'bg-green-100 text-green-800 hover:bg-green-100';
    case 'inactive':
    case 'closed':
    case 'cancelled':
      return 'bg-gray-100 text-gray-800 hover:bg-gray-100';
    case 'pending':
    case 'in-progress':
      return 'bg-amber-100 text-amber-800 hover:bg-amber-100';
    case 'resolved':
    case 'completed':
      return 'bg-blue-100 text-blue-800 hover:bg-blue-100';
    default:
      return 'bg-gray-100 text-gray-800 hover:bg-gray-100';
  }
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  return (
    <Badge 
      variant="outline" 
      className={cn(
        'font-normal',
        getStatusColor(status),
        className
      )}
    >
      {status}
    </Badge>
  );
};

interface PriorityBadgeProps {
  priority: PriorityType;
  className?: string;
}

const getPriorityColor = (priority: PriorityType) => {
  switch (priority.toLowerCase()) {
    case 'low':
      return 'bg-blue-100 text-blue-800 hover:bg-blue-100';
    case 'medium':
      return 'bg-amber-100 text-amber-800 hover:bg-amber-100';
    case 'high':
      return 'bg-orange-100 text-orange-800 hover:bg-orange-100';
    case 'critical':
      return 'bg-red-100 text-red-800 hover:bg-red-100';
    default:
      return 'bg-gray-100 text-gray-800 hover:bg-gray-100';
  }
};

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority, className }) => {
  return (
    <Badge 
      variant="outline" 
      className={cn(
        'font-normal',
        getPriorityColor(priority),
        className
      )}
    >
      {priority}
    </Badge>
  );
};
