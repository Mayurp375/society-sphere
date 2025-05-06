
import { supabase } from '@/integrations/supabase/client';

export const emergencyContactApi = {
  create: async (contact) => {
    const { data, error } = await supabase.functions.invoke('emergency_contact', {
      body: { method: 'create', contact }
    });
    
    if (error) throw error;
    return data;
  },
  
  list: async (society_id = null) => {
    const { data, error } = await supabase.functions.invoke('emergency_contact', {
      body: { method: 'list', society_id }
    });
    
    if (error) throw error;
    return data;
  }
};
