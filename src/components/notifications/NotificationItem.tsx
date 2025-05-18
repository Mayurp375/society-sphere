
import React from "react";
import { AlertCircleIcon, CalendarIcon, ClockIcon, TicketIcon } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { Notification } from "@/hooks/use-notifications";

export interface NotificationItemProps extends Notification {
  onClick?: () => void;
}

export const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'event':
      return <CalendarIcon className="h-4 w-4" />;
    case 'ticket':
      return <TicketIcon className="h-4 w-4" />;
    case 'timesheet':
    case 'attendance':
      return <ClockIcon className="h-4 w-4" />;
    default:
      return <AlertCircleIcon className="h-4 w-4" />;
  }
};

const NotificationItem = ({ 
  id,
  title, 
  message, 
  type, 
  is_read, 
  created_at, 
  onClick 
}: NotificationItemProps) => {
  const formattedTime = formatDistanceToNow(new Date(created_at), { addSuffix: true });

  return (
    <div 
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-md p-3 transition-colors hover:bg-muted",
        !is_read && "bg-muted/50"
      )}
      onClick={onClick}
    >
      <div className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
        !is_read ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
      )}>
        {getNotificationIcon(type)}
      </div>
      <div className="grid gap-1">
        <p className={cn("text-sm font-medium", !is_read && "text-foreground")}>{title}</p>
        <p className="text-xs text-muted-foreground">{message}</p>
        <p className="text-xs text-muted-foreground">{formattedTime}</p>
      </div>
      {!is_read && (
        <div className="ml-auto h-2 w-2 shrink-0 rounded-full bg-primary"></div>
      )}
    </div>
  );
};

export default NotificationItem;
