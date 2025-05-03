
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import NotificationItem, { NotificationItemProps } from './NotificationItem';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { useNotifications } from '@/hooks/use-notifications';

const NotificationDropdown = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notifications, unreadCount, markAllAsRead, markAsRead } = useNotifications();
  const [open, setOpen] = useState(false);

  // Group notifications by type
  const eventNotifications = notifications.filter(n => n.type === 'event');
  const ticketNotifications = notifications.filter(n => n.type === 'ticket');
  const systemNotifications = notifications.filter(
    n => ['amc', 'maintenance', 'timesheet', 'attendance', 'password', 'other'].includes(n.type)
  );

  const handleNotificationClick = (notification: NotificationItemProps) => {
    // Mark as read
    markAsRead(notification.id);
    
    // Navigate based on notification type
    switch (notification.type) {
      case 'event':
        navigate('/events');
        break;
      case 'ticket':
        navigate('/tickets');
        break;
      case 'timesheet':
        navigate('/timesheet');
        break;
      case 'amc':
      case 'maintenance':
        navigate('/maintenance');
        break;
      default:
        // Just close the dropdown for other notification types
        break;
    }
    
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between p-4">
          <h3 className="font-medium">Notifications</h3>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="xs" 
              onClick={() => markAllAsRead()}
              className="text-xs"
            >
              Mark all as read
            </Button>
          )}
        </div>
        <Separator />
        
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <p className="text-sm text-muted-foreground">No notifications yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              We'll notify you when there's something important
            </p>
          </div>
        ) : (
          <Tabs defaultValue="all" className="w-full">
            <div className="px-4 pt-2">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="events">Events</TabsTrigger>
                <TabsTrigger value="tickets">Tickets</TabsTrigger>
                <TabsTrigger value="system">System</TabsTrigger>
              </TabsList>
            </div>
            
            <TabsContent value="all" className="max-h-[300px] overflow-y-auto">
              <div className="divide-y">
                {notifications.map((notification) => (
                  <NotificationItem 
                    key={notification.id}
                    {...notification}
                    onClick={() => handleNotificationClick(notification)}
                  />
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="events" className="max-h-[300px] overflow-y-auto">
              {eventNotifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No event notifications
                </div>
              ) : (
                <div className="divide-y">
                  {eventNotifications.map((notification) => (
                    <NotificationItem 
                      key={notification.id} 
                      {...notification}
                      onClick={() => handleNotificationClick(notification)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="tickets" className="max-h-[300px] overflow-y-auto">
              {ticketNotifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No ticket notifications
                </div>
              ) : (
                <div className="divide-y">
                  {ticketNotifications.map((notification) => (
                    <NotificationItem 
                      key={notification.id} 
                      {...notification}
                      onClick={() => handleNotificationClick(notification)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="system" className="max-h-[300px] overflow-y-auto">
              {systemNotifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No system notifications
                </div>
              ) : (
                <div className="divide-y">
                  {systemNotifications.map((notification) => (
                    <NotificationItem 
                      key={notification.id} 
                      {...notification}
                      onClick={() => handleNotificationClick(notification)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
        
        <Separator />
        <div className="p-2">
          <Button variant="outline" size="sm" className="w-full" onClick={() => navigate('/notifications')}>
            View all
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationDropdown;
