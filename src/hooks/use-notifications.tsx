
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { NotificationItemProps } from '@/components/notifications/NotificationItem';
import { useToast } from './use-toast';
import { UserRole } from '@/lib/types';

// Mock notifications data - in a real app, this would come from the server
const mockNotifications: NotificationItemProps[] = [
  {
    id: '1',
    type: 'event',
    title: 'New Event',
    message: 'Annual General Meeting scheduled for next week.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
    isRead: false,
  },
  {
    id: '2',
    type: 'ticket',
    title: 'Ticket Updated',
    message: 'Your maintenance ticket #12345 has been resolved.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5), // 5 hours ago
    isRead: false,
  },
  {
    id: '3',
    type: 'amc',
    title: 'AMC Due Reminder',
    message: 'Elevator AMC payment is due in 7 days.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
    isRead: true,
  },
  {
    id: '4',
    type: 'timesheet',
    title: 'Timesheet Approval',
    message: 'Your timesheet for last week has been approved.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48), // 2 days ago
    isRead: true,
  },
  {
    id: '5',
    type: 'attendance',
    title: 'Attendance Marked',
    message: 'Your attendance for today has been marked.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3), // 3 hours ago
    isRead: false,
  },
  {
    id: '6',
    type: 'password',
    title: 'Security Alert',
    message: 'Your password was changed recently. If this wasn\'t you, please contact support.',
    createdAt: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
    isRead: false,
  },
];

// Filter notifications based on user role and access
const filterNotificationsByRole = (
  notifications: NotificationItemProps[], 
  role?: UserRole,
  branchId?: number,
  societyId?: string
) => {
  if (!role) return [];
  
  // Super Admin sees all notifications
  if (role === UserRole.SUPER_ADMIN) {
    return notifications;
  }
  
  // Admin sees branch-related notifications
  if (role === UserRole.ADMIN) {
    // In a real app, filter by branch ID
    return notifications;
  }
  
  // Manager sees society-related notifications
  if (role === UserRole.MANAGER) {
    // In a real app, filter by societies managed
    return notifications;
  }
  
  // Society roles (SCT, COMMITTEE, MEMBER) see society-specific notifications
  if ([UserRole.SCT, UserRole.COMMITTEE, UserRole.MEMBER].includes(role)) {
    // In a real app, filter by society ID
    return notifications;
  }
  
  return [];
};

export const useNotifications = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<NotificationItemProps[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 300));
        
        if (user) {
          // In a real app, fetch notifications from the server
          // For now, use mock data filtered by role
          const filteredNotifications = filterNotificationsByRole(
            mockNotifications, 
            user.role,
            user.branchId,
            user.societyId
          );
          setNotifications(filteredNotifications);
          setUnreadCount(filteredNotifications.filter(n => !n.isRead).length);
        } else {
          setNotifications([]);
          setUnreadCount(0);
        }
      } catch (err) {
        console.error('Failed to load notifications:', err);
        setError('Failed to load notifications. Please try again.');
        toast({
          title: "Error",
          description: "Failed to load notifications",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  }, [user, toast]);

  // Mark a single notification as read
  const markAsRead = (id: string) => {
    try {
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === id 
            ? { ...notification, isRead: true } 
            : notification
        )
      );
      
      // Update unread count
      const notificationWasUnread = notifications.find(n => n.id === id && !n.isRead);
      if (notificationWasUnread) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
      
      // In a real app, send update to server
      console.log(`Marked notification ${id} as read`);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
      toast({
        title: "Error",
        description: "Failed to update notification",
        variant: "destructive"
      });
    }
  };

  // Mark all notifications as read
  const markAllAsRead = () => {
    try {
      setNotifications(prev => 
        prev.map(notification => ({ ...notification, isRead: true }))
      );
      setUnreadCount(0);
      
      // In a real app, send update to server
      console.log('Marked all notifications as read');
      
      toast({
        title: "Success",
        description: "All notifications marked as read",
      });
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
      toast({
        title: "Error",
        description: "Failed to update notifications",
        variant: "destructive"
      });
    }
  };

  // Add a new notification (for demo purposes)
  const addNotification = (notification: Omit<NotificationItemProps, 'id' | 'createdAt' | 'isRead'>) => {
    try {
      const newNotification: NotificationItemProps = {
        id: Date.now().toString(),
        ...notification,
        createdAt: new Date(),
        isRead: false,
      };
      
      setNotifications(prev => [newNotification, ...prev]);
      setUnreadCount(prev => prev + 1);
      
      // In a real app, send to server
      console.log('Added new notification', newNotification);
      
      toast({
        title: notification.title,
        description: notification.message,
      });
    } catch (err) {
      console.error('Failed to add notification:', err);
      toast({
        title: "Error",
        description: "Failed to create notification",
        variant: "destructive"
      });
    }
  };

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    addNotification,
  };
};
