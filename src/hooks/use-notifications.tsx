
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  target_roles: string[];
  target_users: string[];
  is_read: boolean;
  user_id: string;
  created_at: string;
  metadata?: Record<string, any>;
}

export const useNotifications = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user) {
        setNotifications([]);
        setUnreadCount(0);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        console.log('Fetching notifications for user:', user.id);
        
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .or(`user_id.eq.${user.id},target_users.cs.["${user.id}"]`)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Supabase error fetching notifications:', error);
          throw error;
        }

        console.log('Fetched notifications:', data);
        
        // Filter notifications based on user role if target_roles is set
        const filteredNotifications = (data as Notification[]).filter(notification => {
          // If notification has no target_roles or user_id, it's for everyone
          if (!notification.target_roles || notification.target_roles.length === 0) {
            return true;
          }
          
          // Check if user's role is in target_roles
          return notification.target_roles.includes(user.role || '');
        });
        
        setNotifications(filteredNotifications);
        setUnreadCount(filteredNotifications.filter(n => !n.is_read).length);
      } catch (err) {
        console.error('Error fetching notifications:', err);
        setError('Failed to load notifications');
        toast({
          title: "Error",
          description: "Failed to load notifications",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  }, [user, toast]);

  // Setup realtime subscription
  useEffect(() => {
    if (!user) return;

    // Subscribe to changes on the notifications table
    const channel = supabase
      .channel('notifications_changes')
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'notifications'
        }, 
        (payload) => {
          console.log('New notification received:', payload.new);
          const newNotification = payload.new as Notification;
          
          // Check if this notification is for the current user
          const isForUser = newNotification.user_id === user.id || 
                           (newNotification.target_users && newNotification.target_users.includes(user.id)) ||
                           (newNotification.target_roles && newNotification.target_roles.includes(user.role || ''));
          
          if (isForUser) {
            setNotifications(prev => [newNotification, ...prev]);
            setUnreadCount(prev => prev + 1);
            
            // Show a toast for the new notification
            toast({
              title: newNotification.title,
              description: newNotification.message,
            });
          }
        }
      )
      .on('postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications'
        },
        (payload) => {
          console.log('Notification updated:', payload.new);
          const updatedNotification = payload.new as Notification;
          
          // Check if this notification is for the current user
          const isForUser = updatedNotification.user_id === user.id || 
                           (updatedNotification.target_users && updatedNotification.target_users.includes(user.id)) ||
                           (updatedNotification.target_roles && updatedNotification.target_roles.includes(user.role || ''));
          
          if (isForUser) {
            setNotifications(prev => 
              prev.map(notification => 
                notification.id === updatedNotification.id 
                  ? updatedNotification 
                  : notification
              )
            );
            
            // Recalculate unread count
            setNotifications(currentNotifications => {
              const newCount = currentNotifications.filter(n => !n.is_read).length;
              setUnreadCount(newCount);
              return currentNotifications;
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, toast]);

  // Mark a notification as read
  const markAsRead = async (id: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id);

      if (error) throw error;

      // Update local state
      setNotifications(prev =>
        prev.map(notification =>
          notification.id === id
            ? { ...notification, is_read: true }
            : notification
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking notification as read:', err);
      toast({
        title: "Error",
        description: "Failed to update notification",
        variant: "destructive"
      });
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      if (!user) return;

      // Update all notifications where the user is the target
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .or(`user_id.eq.${user.id},target_users.cs.["${user.id}"]`)
        .eq('is_read', false);

      if (error) throw error;

      // Update local state
      setNotifications(prev =>
        prev.map(notification => ({ ...notification, is_read: true }))
      );
      setUnreadCount(0);

      toast({
        title: "Success",
        description: "All notifications marked as read",
      });
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      toast({
        title: "Error",
        description: "Failed to update notifications",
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
    markAllAsRead
  };
};
