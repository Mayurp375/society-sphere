
import { supabase } from '@/integrations/supabase/client';
import type { Society, SocietyMember } from './database.types';

// Society operations
export async function getSocieties(): Promise<Society[]> {
  try {
    // NOTE: Prefer filtering at the call site to enforce role-based access.
    // This function now returns all societies as a generic helper and should be used
    // only when the caller has already applied correct scoping.
    const { data, error } = await supabase
      .from('societies')
      .select('*')
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error('Error fetching societies:', error);
      throw error;
    }
    
    return data as Society[];
  } catch (error) {
    console.error('Error in getSocieties:', error);
    throw error;
  }
}

export async function addSociety(society: Omit<Society, 'id' | 'created_at'>): Promise<Society> {
  try {
    const { data, error } = await supabase
      .from('societies')
      .insert({
        name: society.name,
        address: society.address,
        registration_no: society.registration_no,
        status: society.status,
        branch_id: society.branch_id,
        manager_id: society.manager_id
      })
      .select()
      .single();
      
    if (error) {
      console.error('Error adding society:', error);
      throw error;
    }
    
    return data as Society;
  } catch (error) {
    console.error('Error in addSociety:', error);
    throw error;
  }
}

export async function updateSociety(id: string, updateData: Partial<Society>): Promise<Society> {
  try {
    const { data, error } = await supabase
      .from('societies')
      .update(updateData as any)
      .eq('id', id)
      .select()
      .single();
      
    if (error) {
      console.error('Error updating society:', error);
      throw error;
    }
    
    return data as Society;
  } catch (error) {
    console.error('Error in updateSociety:', error);
    throw error;
  }
}

export async function deleteSociety(id: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('societies')
      .delete()
      .eq('id', id);
      
    if (error) {
      console.error('Error deleting society:', error);
      throw error;
    }
    
    return true;
  } catch (error) {
    console.error('Error in deleteSociety:', error);
    throw error;
  }
}

// Society member operations
export async function getSocietyMembers(societyId: string): Promise<SocietyMember[]> {
  try {
    const { data, error } = await supabase
      .from('society_members')
      .select('*')
      .eq('society_id', societyId)
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error('Error fetching society members:', error);
      throw error;
    }
    
    return data as any as SocietyMember[];
  } catch (error) {
    console.error('Error in getSocietyMembers:', error);
    throw error;
  }
}

export async function addSocietyMember(member: Omit<SocietyMember, 'id' | 'created_at' | 'updated_at'>): Promise<SocietyMember> {
  try {
    const { data, error } = await supabase
      .from('society_members')
      .insert(member as any)
      .select()
      .single();
      
    if (error) {
      console.error('Error adding society member:', error);
      throw error;
    }
    
    return data as any as SocietyMember;
  } catch (error) {
    console.error('Error in addSocietyMember:', error);
    throw error;
  }
}

export async function updateSocietyMember(id: string, updateData: Partial<SocietyMember>): Promise<SocietyMember> {
  try {
    const { data, error } = await supabase
      .from('society_members')
      .update(updateData as any)
      .eq('id', id)
      .select()
      .single();
      
    if (error) {
      console.error('Error updating society member:', error);
      throw error;
    }
    
    return data as any as SocietyMember;
  } catch (error) {
    console.error('Error in updateSocietyMember:', error);
    throw error;
  }
}

export async function deleteSocietyMember(id: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('society_members')
      .delete()
      .eq('id', id);
      
    if (error) {
      console.error('Error deleting society member:', error);
      throw error;
    }
    
    return true;
  } catch (error) {
    console.error('Error in deleteSocietyMember:', error);
    throw error;
  }
}
