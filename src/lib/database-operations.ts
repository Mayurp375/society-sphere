
import { supabase } from '@/integrations/supabase/client';
import type { FamilyMember, OwnershipHistory, RoleHistory } from './database.types';

// Type for database operations
type DatabaseResult<T> = Promise<T>;

// Family member functions
export async function getFamilyMembers(societyMemberId: string): Promise<FamilyMember[]> {
  const { data, error } = await supabase
    .from('family_members')
    .select('*')
    .eq('society_member_id', societyMemberId);
    
  if (error) {
    console.error('Error fetching family members:', error);
    throw error;
  }
  
  return data as unknown as FamilyMember[];
}

export async function addFamilyMember(familyMember: Omit<FamilyMember, 'id' | 'created_at'>): DatabaseResult<FamilyMember> {
  const { data, error } = await supabase
    .from('family_members')
    .insert({
      society_member_id: familyMember.society_member_id,
      name: familyMember.name,
      age: familyMember.age,
      sex: familyMember.sex,
      relation: familyMember.relation
    })
    .select();
    
  if (error) {
    console.error('Error adding family member:', error);
    throw error;
  }
  
  return data[0] as unknown as FamilyMember;
}

export async function deleteFamilyMember(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('family_members')
    .delete()
    .eq('id', id);
    
  if (error) {
    console.error('Error deleting family member:', error);
    throw error;
  }
  
  return true;
}

// Ownership history functions
export async function getOwnershipHistory(societyMemberId: string): Promise<OwnershipHistory[]> {
  const { data, error } = await supabase
    .from('ownership_history')
    .select('*')
    .eq('society_member_id', societyMemberId)
    .order('buying_date', { ascending: false });
    
  if (error) {
    console.error('Error fetching ownership history:', error);
    throw error;
  }
  
  return data as unknown as OwnershipHistory[];
}

export async function addOwnershipRecord(ownershipRecord: Omit<OwnershipHistory, 'id' | 'created_at'>): DatabaseResult<OwnershipHistory> {
  const { data, error } = await supabase
    .from('ownership_history')
    .insert({
      society_member_id: ownershipRecord.society_member_id,
      owner_name: ownershipRecord.owner_name,
      buying_date: ownershipRecord.buying_date,
      transfer_date: ownershipRecord.transfer_date,
      has_documents: ownershipRecord.has_documents
    })
    .select();
    
  if (error) {
    console.error('Error adding ownership record:', error);
    throw error;
  }
  
  return data[0] as unknown as OwnershipHistory;
}

export async function updateOwnershipRecord(id: string, updateData: Partial<OwnershipHistory>): DatabaseResult<OwnershipHistory> {
  const { data, error } = await supabase
    .from('ownership_history')
    .update({
      transfer_date: updateData.transfer_date,
      has_documents: updateData.has_documents
    })
    .eq('id', id)
    .select();
    
  if (error) {
    console.error('Error updating ownership record:', error);
    throw error;
  }
  
  return data[0] as unknown as OwnershipHistory;
}

// Role history functions
export async function getRoleHistory(societyMemberId: string): Promise<RoleHistory[]> {
  const { data, error } = await supabase
    .from('role_history')
    .select('*')
    .eq('society_member_id', societyMemberId)
    .order('date', { ascending: false });
    
  if (error) {
    console.error('Error fetching role history:', error);
    throw error;
  }
  
  return data as unknown as RoleHistory[];
}

export async function addRoleChange(roleChange: Omit<RoleHistory, 'id' | 'created_at'>): DatabaseResult<RoleHistory> {
  const { data, error } = await supabase
    .from('role_history')
    .insert({
      society_member_id: roleChange.society_member_id,
      role: roleChange.role,
      date: roleChange.date,
      remarks: roleChange.remarks
    })
    .select();
    
  if (error) {
    console.error('Error adding role change:', error);
    throw error;
  }
  
  return data[0] as unknown as RoleHistory;
}

export async function updateMemberRole(societyMemberId: string, role: string): Promise<boolean> {
  const { error } = await supabase
    .from('society_members')
    .update({ member_type: role })
    .eq('id', societyMemberId);
    
  if (error) {
    console.error('Error updating member role:', error);
    throw error;
  }
  
  return true;
}
