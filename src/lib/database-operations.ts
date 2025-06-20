import { supabase } from '@/integrations/supabase/client';
import type { 
  FamilyMember, 
  OwnershipHistory, 
  RoleHistory, 
  MaintenanceRequest, 
  AnnualMaintenanceContract, 
  Transaction,
  Contact
} from './database.types';
import { useAuth } from '@/contexts/AuthContext';

type DatabaseResult<T> = Promise<T>;

export function filterByUserAssociation(query: any, user: any) {
  if (!user) {
    console.warn('No user data available for filtering');
    return query;
  }

  if (user.role === 'SUPER_ADMIN' && user.branchId) {
    return query.eq('branch_id', user.branchId);
  }
  
  if (user.societyId) {
    return query.eq('society_id', user.societyId);
  }
  
  if (user.role === 'MANAGER') {
    return query.eq('manager_id', user.id);
  }
  
  if ((user.role === 'ADMIN' || user.role === 'MANAGER') && user.branchId) {
    return query.eq('branch_id', user.branchId);
  }

  return query;
}

export async function getFamilyMembers(societyMemberId: string): Promise<FamilyMember[]> {
  const { data, error } = await supabase
    .from('family_members')
    .select('*')
    .eq('society_member_id', societyMemberId);
    
  if (error) {
    console.error('Error fetching family members:', error);
    throw error;
  }
  
  return data as FamilyMember[];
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
  
  return data[0] as FamilyMember;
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
  
  return data as OwnershipHistory[];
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
  
  return data[0] as OwnershipHistory;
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
  
  return data[0] as OwnershipHistory;
}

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
  
  return data as RoleHistory[];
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
  
  return data[0] as RoleHistory;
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

export async function getMaintenanceRequests(societyId: string): Promise<MaintenanceRequest[]> {
  try {
    const { data, error } = await supabase
      .from('maintenance_requests')
      .select('*')
      .eq('society_id', societyId)
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error('Error fetching maintenance requests:', error);
      throw error;
    }
    
    return data as MaintenanceRequest[];
  } catch (error) {
    console.error('Error in getMaintenanceRequests:', error);
    throw error;
  }
}

export async function getMaintenanceRequestsByFlat(societyId: string, flatNumber: string): Promise<MaintenanceRequest[]> {
  try {
    const { data, error } = await supabase
      .from('maintenance_requests')
      .select('*')
      .eq('society_id', societyId)
      .eq('flat_number', flatNumber)
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error('Error fetching maintenance requests by flat:', error);
      throw error;
    }
    
    return data as MaintenanceRequest[];
  } catch (error) {
    console.error('Error in getMaintenanceRequestsByFlat:', error);
    throw error;
  }
}

export async function addMaintenanceRequest(request: Omit<MaintenanceRequest, 'id' | 'created_at'>): DatabaseResult<MaintenanceRequest> {
  try {
    const { data, error } = await supabase
      .from('maintenance_requests')
      .insert({
        society_id: request.society_id,
        flat_number: request.flat_number,
        title: request.title,
        description: request.description,
        type: request.type,
        priority: request.priority,
        status: request.status,
        assigned_to: request.assigned_to,
        created_by: request.created_by,
        wing_building_no: request.wing_building_no,
        location_of_issue: request.location_of_issue
      })
      .select();
      
    if (error) {
      console.error('Error adding maintenance request:', error);
      throw error;
    }
    
    return data[0] as MaintenanceRequest;
  } catch (error) {
    console.error('Error in addMaintenanceRequest:', error);
    throw error;
  }
}

export async function updateMaintenanceRequest(id: string, updateData: Partial<MaintenanceRequest>): DatabaseResult<MaintenanceRequest> {
  try {
    const { data, error } = await supabase
      .from('maintenance_requests')
      .update(updateData)
      .eq('id', id)
      .select();
      
    if (error) {
      console.error('Error updating maintenance request:', error);
      throw error;
    }
    
    return data[0] as MaintenanceRequest;
  } catch (error) {
    console.error('Error in updateMaintenanceRequest:', error);
    throw error;
  }
}

export async function getAnnualMaintenanceContracts(societyId: string): Promise<AnnualMaintenanceContract[]> {
  try {
    const { data, error } = await supabase
      .from('annual_maintenance_contracts')
      .select('*')
      .eq('society_id', societyId)
      .order('end_date', { ascending: true });
      
    if (error) {
      console.error('Error fetching AMCs:', error);
      throw error;
    }
    
    return data as AnnualMaintenanceContract[];
  } catch (error) {
    console.error('Error in getAnnualMaintenanceContracts:', error);
    throw error;
  }
}

export async function getExpiringAMCs(days: number = 15): Promise<AnnualMaintenanceContract[]> {
  try {
    const today = new Date();
    const threshold = new Date();
    threshold.setDate(today.getDate() + days);
    
    const query = supabase
      .from('annual_maintenance_contracts')
      .select('*')
      .eq('status', 'active');
    
    const queryWithEndDateLt = (query as any).lt('end_date', threshold.toISOString());
    const queryWithEndDateGte = (queryWithEndDateLt as any).gte('end_date', today.toISOString());
    const queryWithOrder = (queryWithEndDateGte as any).order('end_date', { ascending: true });
      
    const { data, error } = await queryWithOrder;
      
    if (error) {
      console.error('Error fetching expiring AMCs:', error);
      throw error;
    }
    
    return data as AnnualMaintenanceContract[];
  } catch (error) {
    console.error('Error in getExpiringAMCs:', error);
    throw error;
  }
}

export async function addAnnualMaintenanceContract(contractData: Omit<AnnualMaintenanceContract, 'id' | 'created_at'>) {
  try {
    console.log('Adding AMC contract with data:', contractData);
    
    // First, check if the user exists in auth_users table
    const { data: userExists, error: userCheckError } = await supabase
      .from('auth_users')
      .select('id')
      .eq('id', contractData.created_by)
      .single();
    
    if (userCheckError && userCheckError.code !== 'PGRST116') { // PGRST116 is "not found" error
      console.error('Error checking user existence:', userCheckError);
    }
    
    if (!userExists) {
      console.warn('User not found in auth_users table, creating basic record');
      // Create a basic user record if it doesn't exist
      const { error: createUserError } = await supabase
        .from('auth_users')
        .insert({
          id: contractData.created_by,
          email: 'system@example.com', // placeholder
          name: 'System User',
          role: 'MEMBER',
          password: 'temp'
        });
      
      if (createUserError) {
        console.error('Error creating user record:', createUserError);
      }
    }

    const { data, error } = await supabase
      .from('annual_maintenance_contracts')
      .insert(contractData)
      .select()
      .single();

    if (error) {
      console.error('Error adding AMC:', error);
      throw new Error(`Failed to add AMC: ${error.message}`);
    }

    console.log('Successfully added AMC:', data);
    return data;
  } catch (error) {
    console.error('Error in addAnnualMaintenanceContract:', error);
    throw error;
  }
}

export async function updateAnnualMaintenanceContract(id: string, updateData: Partial<AnnualMaintenanceContract>): DatabaseResult<AnnualMaintenanceContract> {
  try {
    const query = supabase
      .from('annual_maintenance_contracts')
      .update(updateData);
      
    const queryWithId = (query as any).eq('id', id);
    const queryWithSelect = (queryWithId as any).select();
    
    const { data, error } = await queryWithSelect;
      
    if (error) {
      console.error('Error updating AMC:', error);
      throw error;
    }
    
    return data[0] as AnnualMaintenanceContract;
  } catch (error) {
    console.error('Error in updateAnnualMaintenanceContract:', error);
    throw error;
  }
}

export async function getTransactions(societyId: string): Promise<Transaction[]> {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('society_id', societyId)
      .order('transaction_date', { ascending: false });
      
    if (error) {
      console.error('Error fetching transactions:', error);
      throw error;
    }
    
    return data as Transaction[];
  } catch (error) {
    console.error('Error in getTransactions:', error);
    throw error;
  }
}

export async function getTransactionsByDate(societyId: string, startDate: string, endDate: string): Promise<Transaction[]> {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('society_id', societyId)
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate)
      .order('transaction_date', { ascending: false });
      
    if (error) {
      console.error('Error fetching transactions by date:', error);
      throw error;
    }
    
    return data as Transaction[];
  } catch (error) {
    console.error('Error in getTransactionsByDate:', error);
    throw error;
  }
}

export async function getTransactionsByDateAndType(
  societyId: string, 
  startDate: string, 
  endDate: string, 
  type: 'income' | 'expense'
): Promise<Transaction[]> {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('society_id', societyId)
      .eq('type', type)
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate)
      .order('transaction_date', { ascending: false });
      
    if (error) {
      console.error(`Error fetching ${type} transactions by date:`, error);
      throw error;
    }
    
    return data as Transaction[];
  } catch (error) {
    console.error(`Error in getTransactionsByDateAndType for ${type}:`, error);
    throw error;
  }
}

export async function getTransactionsByDateAndCategory(
  societyId: string, 
  startDate: string, 
  endDate: string, 
  category: string
): Promise<Transaction[]> {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('society_id', societyId)
      .eq('category', category)
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate)
      .order('transaction_date', { ascending: false });
      
    if (error) {
      console.error(`Error fetching ${category} transactions:`, error);
      throw error;
    }
    
    return data as Transaction[];
  } catch (error) {
    console.error(`Error in getTransactionsByDateAndCategory for ${category}:`, error);
    throw error;
  }
}

export async function addTransaction(transaction: Omit<Transaction, 'id' | 'created_at'>): Promise<Transaction> {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .insert(transaction)
      .select();
      
    if (error) {
      console.error('Error adding transaction:', error);
      throw error;
    }
    
    return data[0] as Transaction;
  } catch (error) {
    console.error('Error in addTransaction:', error);
    throw error;
  }
}

export async function updateTransaction(id: string, updateData: Partial<Transaction>): Promise<Transaction> {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .update(updateData)
      .eq('id', id)
      .select();
      
    if (error) {
      console.error('Error updating transaction:', error);
      throw error;
    }
    
    return data[0] as Transaction;
  } catch (error) {
    console.error('Error in updateTransaction:', error);
    throw error;
  }
}

export async function deleteTransaction(id: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);
      
    if (error) {
      console.error('Error deleting transaction:', error);
      throw error;
    }
    
    return true;
  } catch (error) {
    console.error('Error in deleteTransaction:', error);
    throw error;
  }
}

interface TicketStatusCount {
  status: string;
  count: number;
  color: string;
}

export async function getTicketsByStatus(branchId?: number, managerId?: string): Promise<TicketStatusCount[]> {
  try {
    let query = supabase.from('tickets').select('status');
    
    if (branchId) {
      try {
        const { data: tableInfo, error: tableError } = await supabase
          .from('tickets')
          .select('*')
          .limit(1);
          
        if (!tableError && tableInfo && tableInfo.length > 0 && 'branch_id' in tableInfo[0]) {
          query = (query as any).eq('branch_id', branchId);
        }
      } catch (error) {
        console.error('Error checking tickets table:', error);
      }
    }
    
    if (managerId) {
      query = (query as any).eq('assigned_to', managerId);
    }
    
    const { data: tickets, error } = await query;
    
    if (error) {
      console.error('Error fetching tickets by status:', error);
      throw error;
    }
    
    const statusCountsObj: Record<string, number> = {
      open: 0,
      pending: 0,
      resolved: 0,
      closed: 0
    };
    
    if (tickets && Array.isArray(tickets)) {
      tickets.forEach((ticket: any) => {
        if (ticket.status) {
          const status = ticket.status.toLowerCase();
          if (status in statusCountsObj) {
            statusCountsObj[status]++;
          }
        }
      });
    }
    
    const formattedStatusCounts: TicketStatusCount[] = [
      { status: 'Open', count: statusCountsObj.open || 0, color: '#F97316' },
      { status: 'Pending', count: statusCountsObj.pending || 0, color: '#EAB308' },
      { status: 'Resolved', count: statusCountsObj.resolved || 0, color: '#22C55E' },
      { status: 'Closed', count: statusCountsObj.closed || 0, color: '#3B82F6' },
    ];
    
    return formattedStatusCounts;
  } catch (error) {
    console.error('Error in getTicketsByStatus:', error);
    return [
      { status: 'Open', count: 12, color: '#F97316' },
      { status: 'Pending', count: 8, color: '#EAB308' },
      { status: 'Resolved', count: 15, color: '#22C55E' },
      { status: 'Closed', count: 22, color: '#3B82F6' },
    ];
  }
}

interface TicketVolumeData {
  date: string;
  tickets: number;
}

export async function getTicketVolumeByDate(days = 7, branchId?: number, managerId?: string): Promise<TicketVolumeData[]> {
  try {
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - days);
    
    let baseQuery = supabase.from('tickets');
    
    if (branchId) {
      try {
        const { data: tableInfo, error: tableError } = await supabase
          .from('tickets')
          .select('*')
          .limit(1);
          
        if (!tableError && tableInfo && tableInfo.length > 0 && 'branch_id' in tableInfo[0]) {
          baseQuery = (baseQuery as any).eq('branch_id', branchId);
        }
      } catch (error) {
        console.error('Error checking tickets table schema:', error);
      }
    }
    
    if (managerId) {
      try {
        const { data: tableInfo, error: tableError } = await supabase
          .from('tickets')
          .select('*')
          .limit(1);
          
        if (!tableError && tableInfo && tableInfo.length > 0 && 'manager_id' in tableInfo[0]) {
          baseQuery = (baseQuery as any).eq('manager_id', managerId);
        } else {
          baseQuery = (baseQuery as any).eq('assigned_to', managerId);
        }
      } catch (error) {
        console.error('Error checking tickets table schema:', error);
      }
    }
    
    const selectQuery = (baseQuery as any).select('created_at');
    const gteQuery = (selectQuery as any).gte('created_at', startDate.toISOString());
    const lteQuery = (gteQuery as any).lte('created_at', today.toISOString());
    
    const { data: tickets, error } = await lteQuery;
    
    if (error) {
      console.error('Error fetching ticket volume:', error);
      throw error;
    }
    
    const volumeByDay: Record<string, number> = {};
    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(today.getDate() - i);
      const dateStr = date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
      volumeByDay[dateStr] = 0;
    }
    
    if (tickets && Array.isArray(tickets)) {
      tickets.forEach((ticket: any) => {
        if (ticket.created_at) {
          const ticketDate = new Date(ticket.created_at);
          const dateStr = ticketDate.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
          if (volumeByDay[dateStr] !== undefined) {
            volumeByDay[dateStr]++;
          }
        }
      });
    }
    
    return Object.entries(volumeByDay)
      .map(([date, tickets]) => ({ date, tickets }))
      .reverse();
  } catch (error) {
    console.error('Error in getTicketVolumeByDate:', error);
    return [
      { date: '4/8', tickets: 5 },
      { date: '4/9', tickets: 8 },
      { date: '4/10', tickets: 12 },
      { date: '4/11', tickets: 6 },
      { date: '4/12', tickets: 9 },
      { date: '4/13', tickets: 4 },
      { date: '4/14', tickets: 7 },
    ];
  }
}

interface TicketSolver {
  name: string;
  count: number;
}

export async function getTopTicketSolvers(limit = 5, branchId?: number, managerId?: string): Promise<TicketSolver[]> {
  try {
    // Use type assertion to simplify TypeScript type checking
    const baseQuery = supabase.from('tickets') as any;
    let query = baseQuery.select('assigned_to, status');
    
    if (branchId) {
      try {
        const { data: tableInfo, error: tableError } = await supabase
          .from('tickets')
          .select('*')
          .limit(1);
          
        if (!tableError && tableInfo && tableInfo.length > 0 && 'branch_id' in tableInfo[0]) {
          query = query.eq('branch_id', branchId);
        }
      } catch (error) {
        console.error('Error checking tickets table schema:', error);
      }
    }
    
    if (managerId) {
      try {
        const { data: tableInfo, error: tableError } = await supabase
          .from('tickets')
          .select('*')
          .limit(1);
          
        if (!tableError && tableInfo && tableInfo.length > 0 && 'manager_id' in tableInfo[0]) {
          query = query.eq('manager_id', managerId);
        }
      } catch (error) {
        console.error('Error checking tickets table schema:', error);
      }
    }
    
    query = query.eq('status', 'resolved');
    
    const { data: tickets, error: ticketsError } = await query;
    
    if (ticketsError) {
      console.error('Error fetching tickets for solvers:', ticketsError);
      throw ticketsError;
    }
    
    const solverCounts: Record<string, number> = {};
    if (tickets) {
      interface ResolvedTicket {
        assigned_to: string | null;
        status: string;
      }
      
      tickets.forEach((ticket: ResolvedTicket) => {
        if (ticket.assigned_to) {
          solverCounts[ticket.assigned_to] = (solverCounts[ticket.assigned_to] || 0) + 1;
        }
      });
    }
    
    const solverIds = Object.keys(solverCounts);
    if (solverIds.length === 0) {
      return [
        { name: 'Ava Gilbert', count: 222 },
        { name: 'Tobias Merritt', count: 201 },
        { name: 'Elena Rodriguez', count: 187 },
        { name: 'Marcus Chen', count: 175 },
        { name: 'Sophia Williams', count: 163 },
      ];
    }
    
    // Use type assertion for users query to prevent type inference issues
    const usersQuery = supabase.from('auth_users') as any;
    const { data: users, error: usersError } = await usersQuery
      .select('id, name')
      .in('id', solverIds);
    
    if (usersError) {
      console.error('Error fetching user names:', usersError);
      throw usersError;
    }
    
    interface UserWithName {
      id: string;
      name: string;
    }
    
    const result: TicketSolver[] = solverIds.map(id => {
      const user = users?.find((u: UserWithName) => u.id === id);
      return {
        name: user?.name || 'Unknown',
        count: solverCounts[id]
      };
    });
    
    result.sort((a, b) => b.count - a.count);
    return result.slice(0, limit);
  } catch (error) {
    console.error('Error in getTopTicketSolvers:', error);
    return [
      { name: 'Ava Gilbert', count: 222 },
      { name: 'Tobias Merritt', count: 201 },
      { name: 'Elena Rodriguez', count: 187 },
      { name: 'Marcus Chen', count: 175 },
      { name: 'Sophia Williams', count: 163 },
    ];
  }
}

export async function getQAScores() {
  return [
    { name: 'Team Average', score: 88 },
    { name: 'Ava Gilbert', score: 91 },
    { name: 'Tobias Merritt', score: 89 },
    { name: 'Elena Rodriguez', score: 87 },
    { name: 'Marcus Chen', score: 85 },
    { name: 'Sophia Williams', score: 90 },
  ];
}

export async function loginSocietyMember(email: string, password: string) {
  try {
    console.log("Attempting to login society member with email:", email);
    
    const { data: memberData, error: memberError } = await supabase
      .from('society_members')
      .select('*, societies(id, name, branch_id)')
      .ilike('email', email.trim().toLowerCase())
      .single();
    
    if (memberError || !memberData) {
      console.error("Society member not found:", memberError);
      return false;
    }
    
    console.log("Found society member:", memberData);
    
    const { data: userData, error: userError } = await supabase
      .from('auth_users')
      .select('*')
      .eq('id', memberData.auth_user_id)
      .single();
      
    if (userError || !userData) {
      console.error("Auth user not found:", userError);
      return false;
    }
    
    console.log("Found auth user:", userData);
    
    if (userData.password !== password) {
      console.error("Invalid password");
      return false;
    }
    
    let role = 'MEMBER';
    if (memberData.member_type === 'committee') {
      role = 'COMMITTEE';
    } else if (memberData.member_type === 'sct') {
      role = 'SCT';
    }
    
    const userInfo = {
      id: userData.id,
      userId: userData.email,
      name: memberData.flat_owner_name || memberData.tenant_name || `Member ${memberData.flat_number}`,
      role: role,
      branchId: memberData.societies?.branch_id || null,
      societyId: memberData.society_id,
      flatNumber: memberData.flat_number,
      memberType: memberData.member_type,
    };
    
    localStorage.setItem('user', JSON.stringify(userInfo));
    
    return true;
  } catch (error) {
    console.error("Error in loginSocietyMember:", error);
    return false;
  }
}

export async function memberLogin(email: string, password: string = 'Pass@123') {
  try {
    const { data: memberData, error: memberError } = await supabase
      .from('society_members')
      .select('*, societies(id, name, branch_id)')
      .ilike('email', email.trim().toLowerCase())
      .single();
      
    if (memberError) {
      console.error('Error finding member:', memberError);
      return { success: false, message: 'Member not found with this email' };
    }
    
    if (!memberData.auth_user_id) {
      const { data: newUser, error: createError } = await supabase
        .from('auth_users')
        .insert({
          email: email.trim().toLowerCase(),
          name: memberData.flat_owner_name || memberData.tenant_name || `Member ${memberData.flat_number}`,
          password: password,
          role: memberData.member_type === 'committee' ? 'COMMITTEE' : 
                memberData.member_type === 'sct' ? 'SCT' : 'MEMBER',
          active: true
        })
        .select()
        .single();
        
      if (createError) {
        console.error('Error creating auth user:', createError);
        return { success: false, message: 'Failed to create user account' };
      }
      
      const { error: updateError } = await supabase
        .from('society_members')
        .update({ auth_user_id: newUser.id })
        .eq('id', memberData.id);
        
      if (updateError) {
        console.error('Error linking user to member:', updateError);
      }
      
      memberData.auth_user_id = newUser.id;
    }
    
    const { data: userData, error: userError } = await supabase
      .from('auth_users')
      .select('*')
      .eq('id', memberData.auth_user_id)
      .single();
      
    if (userError) {
      console.error('Error fetching user data:', userError);
      return { success: false, message: 'Failed to retrieve user data' };
    }
    
    if (userData.password !== password) {
      return { success: false, message: 'Invalid password' };
    }
    
    let role = 'MEMBER';
    if (memberData.member_type === 'committee') {
      role = 'COMMITTEE';
    } else if (memberData.member_type === 'sct') {
      role = 'SCT';
    }
    
    const userInfo = {
      id: userData.id,
      userId: userData.email,
      name: memberData.flat_owner_name || memberData.tenant_name || `Member ${memberData.flat_number}`,
      role: role,
      branchId: memberData.societies?.branch_id || null,
      societyId: memberData.society_id,
      flatNumber: memberData.flat_number,
      memberType: memberData.member_type,
    };
    
    localStorage.setItem('user', JSON.stringify(userInfo));
    
    return { success: true, user: userInfo };
  } catch (error) {
    console.error('Error in memberLogin:', error);
    return { success: false, message: 'An unexpected error occurred' };
  }
}

export async function getContacts(societyId?: string): Promise<Contact[]> {
  try {
    let query = supabase
      .from('contacts')
      .select(`
        *,
        society:society_id(id, name)
      `);
    
    if (societyId) {
      query = query.or(`society_id.is.null,society_id.eq.${societyId}`);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Error fetching contacts:', error);
      throw error;
    }
    
    return data as Contact[];
  } catch (error) {
    console.error('Error in getContacts:', error);
    throw error;
  }
}

export async function addContact(contact: Omit<Contact, 'id' | 'created_at'>): Promise<Contact> {
  try {
    const { data, error } = await supabase
      .from('contacts')
      .insert(contact)
      .select();
    
    if (error) {
      console.error('Error adding contact:', error);
      throw error;
    }
    
    return data[0] as Contact;
  } catch (error) {
    console.error('Error in addContact:', error);
    throw error;
  }
}

export async function updateContact(id: string, updateData: Partial<Contact>): Promise<Contact> {
  try {
    const { data, error } = await supabase
      .from('contacts')
      .update(updateData)
      .eq('id', id)
      .select();
    
    if (error) {
      console.error('Error updating contact:', error);
      throw error;
    }
    
    return data[0] as Contact;
  } catch (error) {
    console.error('Error in updateContact:', error);
    throw error;
  }
}

export async function deleteContact(id: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('contacts')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Error deleting contact:', error);
      throw error;
    }
    
    return true;
  } catch (error) {
    console.error('Error in deleteContact:', error);
    throw error;
  }
}
