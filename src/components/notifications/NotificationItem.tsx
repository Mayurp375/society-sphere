
import { CalendarIcon, ClockIcon, TicketIcon, AlertCircleIcon } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

export interface NotificationItemProps {
  id: string;
  type: 'event' | 'ticket' | 'amc' | 'timesheet' | 'attendance' | 'password' | 'maintenance' | 'other';
  title: string;
  message: string;
  createdAt: Date | string;
  isRead: boolean;
  onClick?: () => void;
}

export const getNotificationIcon = (type: NotificationItemProps['type']) => {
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

const NotificationItem = ({ type, title, message, createdAt, isRead, onClick }: NotificationItemProps) => {
  const formattedTime = typeof createdAt === 'string' 
    ? formatDistanceToNow(new Date(createdAt), { addSuffix: true })
    : formatDistanceToNow(createdAt, { addSuffix: true });

  return (
    <div 
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-md p-3 transition-colors hover:bg-muted",
        !isRead && "bg-muted/50"
      )}
      onClick={onClick}
    >
      <div className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
        !isRead ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
      )}>
        {getNotificationIcon(type)}
      </div>
      <div className="grid gap-1">
        <p className={cn("text-sm font-medium", !isRead && "text-foreground")}>{title}</p>
        <p className="text-xs text-muted-foreground">{message}</p>
        <p className="text-xs text-muted-foreground">{formattedTime}</p>
      </div>
      {!isRead && (
        <div className="ml-auto h-2 w-2 shrink-0 rounded-full bg-primary"></div>
      )}
    </div>
  );
};

export default NotificationItem;
