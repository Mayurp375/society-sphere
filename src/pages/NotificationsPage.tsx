import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import { useNotifications } from '@/hooks/use-notifications';
import NotificationItem from '@/components/notifications/NotificationItem';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

const NotificationsPage = () => {
  const { notifications, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');

  // Filter notifications based on active tab
  const filteredNotifications = notifications.filter(notification => {
    if (activeTab === 'all') return true;
    if (activeTab === 'events') return notification.type === 'event';
    if (activeTab === 'tickets') return notification.type === 'ticket';
    if (activeTab === 'system') return ['amc', 'maintenance', 'timesheet', 'attendance', 'password', 'other'].includes(notification.type);
    return true;
  });

  // If you have any role checks for MEMBER, add TENANT as well
  // Example:
  // const isMemberOrTenant = [UserRole.MEMBER, UserRole.TENANT].includes(user?.role);

  const handleNotificationClick = (id: string, type: string) => {
    markAsRead(id);
    
    // Navigate based on notification type
    switch (type) {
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
    }
  };

  return (
    <PageLayout title="Notifications" icon={<Bell className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground">
            View all your notifications in one place.
          </p>
          
          <Button
            variant="outline"
            onClick={() => markAllAsRead()}
            disabled={!notifications.some(n => !n.isRead)}
          >
            Mark all as read
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-4">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
            <TabsTrigger value="tickets">Tickets</TabsTrigger>
            <TabsTrigger value="system">System</TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-4">
            <div className="space-y-4">
              {filteredNotifications.length === 0 ? (
                <div className="rounded-lg border p-8 text-center">
                  <h3 className="text-lg font-medium">No notifications</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    You don't have any notifications at the moment.
                  </p>
                </div>
              ) : (
                filteredNotifications.map(notification => (
                  <div key={notification.id} className="rounded-lg border overflow-hidden">
                    <NotificationItem 
                      {...notification} 
                      onClick={() => handleNotificationClick(notification.id, notification.type)}
                    />
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="events" className="mt-4">
            <div className="space-y-4">
              {filteredNotifications.length === 0 ? (
                <div className="rounded-lg border p-8 text-center">
                  <h3 className="text-lg font-medium">No event notifications</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    You don't have any event notifications at the moment.
                  </p>
                </div>
              ) : (
                filteredNotifications.map(notification => (
                  <div key={notification.id} className="rounded-lg border overflow-hidden">
                    <NotificationItem 
                      {...notification} 
                      onClick={() => handleNotificationClick(notification.id, notification.type)}
                    />
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="tickets" className="mt-4">
            <div className="space-y-4">
              {filteredNotifications.length === 0 ? (
                <div className="rounded-lg border p-8 text-center">
                  <h3 className="text-lg font-medium">No ticket notifications</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    You don't have any ticket notifications at the moment.
                  </p>
                </div>
              ) : (
                filteredNotifications.map(notification => (
                  <div key={notification.id} className="rounded-lg border overflow-hidden">
                    <NotificationItem 
                      {...notification} 
                      onClick={() => handleNotificationClick(notification.id, notification.type)}
                    />
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="system" className="mt-4">
            <div className="space-y-4">
              {filteredNotifications.length === 0 ? (
                <div className="rounded-lg border p-8 text-center">
                  <h3 className="text-lg font-medium">No system notifications</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    You don't have any system notifications at the moment.
                  </p>
                </div>
              ) : (
                filteredNotifications.map(notification => (
                  <div key={notification.id} className="rounded-lg border overflow-hidden">
                    <NotificationItem 
                      {...notification} 
                      onClick={() => handleNotificationClick(notification.id, notification.type)}
                    />
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  );
};

export default NotificationsPage;
