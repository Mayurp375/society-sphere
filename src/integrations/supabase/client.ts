// @ts-nocheck
import { generateSecurePassword } from '@/utils/passwordSecurity';
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { Society, SocietyMember, Event, Ticket, Contact, SocietyCharge, MaintenanceRequest, AnnualMaintenanceContract, Transaction } from '@/lib/database.types';
import { getSocietyMemberFields } from './utils';

const SUPABASE_URL = "https://dilmngwacsleokakpxol.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpbG1uZ3dhY3NsZW9rYWtweG9sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMzNTM5OTgsImV4cCI6MjA1ODkyOTk5OH0.5j3TtGwUYprmorlLxqCQRGerAFdEtjIoe03EwesI8W0";

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// Helper function for checking if a request was successful
export const checkError = (error: any) => {
  if (error) {
    console.error('Supabase error:', error);
    throw error;
  }
};

// Custom auth helper functions for working with auth_users table
export const getCurrentUser = async () => {
  // For now, we'll simulate getting the current user from localStorage
  // In a real app, you'd want to implement proper session management
  const userStr = localStorage.getItem('currentUser');
  if (userStr) {
    return JSON.parse(userStr);
  }
  return null;
};

export const setCurrentUser = (user: any) => {
  if (user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
  } else {
    localStorage.removeItem('currentUser');
  }
};

// Helper function to get advertisements with proper filtering
export const getAdvertisements = async () => {
  try {
    const { data, error } = await supabase
      .from('advertisements')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error fetching advertisements:', error);
    return { data: null, error };
  }
};

// Helper function to create advertisement
export const createAdvertisement = async (adData: any, userId: string) => {
  try {
    const { data, error } = await supabase
      .from('advertisements')
      .insert([
        {
          ...adData,
          created_by: userId
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error creating advertisement:', error);
    return { data: null, error };
  }
};

// Helper function to update advertisement
export const updateAdvertisement = async (id: string, adData: any) => {
  try {
    const { data, error } = await supabase
      .from('advertisements')
      .update(adData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error updating advertisement:', error);
    return { data: null, error };
  }
};

// Helper function to delete advertisement
export const deleteAdvertisement = async (id: string) => {
  try {
    const { error } = await supabase
      .from('advertisements')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting advertisement:', error);
    return { error };
  }
};

// Helper function to get vendor bills
export const getVendorBills = async () => {
  try {
    const { data, error } = await supabase
      .from('vendor_bills')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error fetching vendor bills:', error);
    return { data: null, error };
  }
};

// Helper function to create vendor bill
export const createVendorBill = async (billData: any, userId: string, societyId: string) => {
  try {
    const { data, error } = await supabase
      .from('vendor_bills')
      .insert([
        {
          ...billData,
          created_by: userId,
          society_id: societyId
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error creating vendor bill:', error);
    return { data: null, error };
  }
};

// Helper function to update vendor bill
export const updateVendorBill = async (id: string, billData: any) => {
  try {
    const { data, error } = await supabase
      .from('vendor_bills')
      .update(billData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error updating vendor bill:', error);
    return { data: null, error };
  }
};

// Helper function to delete vendor bill
export const deleteVendorBill = async (id: string) => {
  try {
    const { error } = await supabase
      .from('vendor_bills')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting vendor bill:', error);
    return { error };
  }
};

// Type-safe table names
export type TableName = 'auth_users' | 'branches' | 'contacts' | 'societies' | 'events' | 'society_members' | 'tickets' | 'society_charges' | 'maintenance_requests' | 'annual_maintenance_contracts' | 'transactions';

// Helper function for branch-filtered queries - FIXED to avoid TypeScript errors
export const getBranchFilteredQuery = (tableName: TableName, branchId: number | null) => {
  if (!branchId) {
    console.warn('No branch ID provided for filtered query');
    return supabase.from(tableName);
  }
  
  // Return the query builder for the given table without chaining eq method here
  // The eq method should be applied by the caller
  return supabase.from(tableName);
};

// New helper function to filter societies by branch
export const getBranchSocieties = async (branchId: number | null) => {
  if (!branchId) {
    console.warn('No branch ID provided for society query');
    return { data: [], error: null };
  }
  
  return await supabase
    .from('societies')
    .select('*')
    .eq('branch_id', branchId);
};

// New helper function to filter users by branch
export const getBranchUsers = async (branchId: number | null) => {
  if (!branchId) {
    console.warn('No branch ID provided for users query');
    return { data: [], error: null };
  }
  
  return await supabase
    .from('auth_users')
    .select('*')
    .eq('branch_id', branchId);
};

// Helper function for dynamic society charges columns
export const updateSocietyChargesDynamicColumns = async (societyId: string, columnData: Record<string, number>) => {
  try {
    // Check if society charges exist for this society
    const { data: existingCharges, error: fetchError } = await supabase
      .from('society_charges')
      .select('*')
      .eq('society_id', societyId)
      .single();
    
    if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 is "no rows returned"
      throw fetchError;
    }
    
    // Merge existing data with new column data
    const chargesData = {
      ...existingCharges,
      ...columnData,
      society_id: societyId
    };
    
    // Update or insert based on whether record exists
    if (existingCharges) {
      const { error } = await supabase
        .from('society_charges')
        .update(columnData)
        .eq('society_id', societyId);
      
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('society_charges')
        .insert(chargesData);
      
      if (error) throw error;
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error updating dynamic columns:', error);
    throw error;
  }
};

// Helper function to register a member as user in auth_users table
export const registerMemberAsUser = async (
  memberData: {
    email: string;
    name: string;
    branch_id: number | null;
    society_id: string;
    role?: string;
  },
  defaultPassword: string = generateSecurePassword()
) => {
  try {
    if (!memberData.email) {
      console.warn('No email provided for member registration');
      return { data: null, error: 'No email provided' };
    }

    // Normalize email by trimming and converting to lowercase
    const normalizedEmail = memberData.email.trim().toLowerCase();

    // Check if user already exists with this email (case insensitive)
    const { data: existingUser, error: checkError } = await supabase
      .from('auth_users')
      .select('id')
      .ilike('email', normalizedEmail)
      .single();

    if (existingUser) {
      console.log('User already exists with this email, updating society member link');
      
      // Update the society_members table to link to this auth_user
      await supabase
        .from('society_members')
        .update({ auth_user_id: existingUser.id })
        .eq('email', normalizedEmail)
        .eq('society_id', memberData.society_id);
      
      return { data: existingUser, error: null };
    }

    // Create new user in auth_users table
    // Maps from member_type to role
    // Use specified role if provided, otherwise default to MEMBER
    const { data, error } = await supabase
      .from('auth_users')
      .insert([{
        email: normalizedEmail,
        name: memberData.name,
        password_hash: defaultPassword,
        role: memberData.role || 'MEMBER',
        branch_id: memberData.branch_id,
        active: true,
      }])
      .select()
      .single();

    if (error) {
      console.error('Error registering member as user:', error);
      return { data: null, error };
    }

    // Update the society_members table to link to this new auth_user
    await supabase
      .from('society_members')
      .update({ auth_user_id: data.id })
      .eq('email', normalizedEmail)
      .eq('society_id', memberData.society_id);

    console.log('Successfully registered member as user and linked society member:', data);
    return { data, error: null };
  } catch (error) {
    console.error('Exception in registerMemberAsUser:', error);
    return { data: null, error };
  }
};

// Utility function to handle cascading deletes
export const deleteSocietyWithRelations = async (societyId: string) => {
  try {
    // Delete all events related to this society
    await supabase.from('events').delete().eq('society_id', societyId);
    
    // Delete all society members related to this society
    await supabase.from('society_members').delete().eq('society_id', societyId);
    
    // Delete all tickets related to this society
    await supabase.from('tickets').delete().eq('society_id', societyId);
    
    // Delete all contacts related to this society
    await supabase.from('contacts').delete().eq('society_id', societyId);
    
    // Delete all society charges related to this society
    await supabase.from('society_charges').delete().eq('society_id', societyId);
    
    // Delete all maintenance requests related to this society
    await supabase.from('maintenance_requests').delete().eq('society_id', societyId);
    
    // Delete all annual maintenance contracts related to this society
    await supabase.from('annual_maintenance_contracts').delete().eq('society_id', societyId);
    
    // Finally, delete the society itself
    const { error } = await supabase.from('societies').delete().eq('id', societyId);
    
    return { error };
  } catch (error) {
    console.error('Error in cascading delete:', error);
    throw error;
  }
};

// Utility function to handle manager deletion with foreign key constraints
export const deleteManagerWithValidation = async (managerId: string) => {
  try {
    // First, update any societies that reference this manager to have null manager_id
    const { error: updateError } = await supabase
      .from('societies')
      .update({ manager_id: null })
      .eq('manager_id', managerId);
    
    if (updateError) {
      console.error('Error updating societies manager reference:', updateError);
      throw updateError;
    }
    
    // Then delete the manager
    const { error } = await supabase.from('auth_users').delete().eq('id', managerId);
    
    return { error };
  } catch (error) {
    console.error('Error deleting manager:', error);
    return { error };
  }
};

// Utility function to handle branch deletion with foreign key constraints
export const deleteBranchWithValidation = async (branchId: number) => {
  try {
    console.log(`Attempting to delete branch with ID: ${branchId}`);
    
    // First, check for users associated with this branch
    const { data: users, error: usersError } = await supabase
      .from('auth_users')
      .select('id')
      .eq('branch_id', branchId);
      
    if (usersError) {
      console.error('Error fetching users associated with branch:', usersError);
      throw usersError;
    }
    
    // If there are users with this branch_id, update them to have null branch_id
    if (users && users.length > 0) {
      console.log(`Found ${users.length} users associated with this branch, updating...`);
      const { error: updateUsersError } = await supabase
        .from('auth_users')
        .update({ branch_id: null })
        .eq('branch_id', branchId);
        
      if (updateUsersError) {
        console.error('Error updating users branch reference:', updateUsersError);
        throw updateUsersError;
      }
      console.log('Successfully updated users, removing branch reference');
    }
    
    // Next, get all societies that reference this branch
    const { data: societies, error: fetchError } = await supabase
      .from('societies')
      .select('id')
      .eq('branch_id', branchId);
    
    if (fetchError) {
      console.error('Error fetching societies:', fetchError);
      throw fetchError;
    }
    
    console.log(`Found ${societies?.length || 0} societies referencing this branch`);
    
    // Update societies to set branch_id to null
    if (societies && societies.length > 0) {
      const { error: updateError } = await supabase
        .from('societies')
        .update({ branch_id: null })
        .eq('branch_id', branchId);
      
      if (updateError) {
        console.error('Error updating societies:', updateError);
        throw updateError;
      }
      
      console.log('Successfully updated societies, branch reference removed');
    }
    
    // Finally delete the branch
    const { error: deleteError } = await supabase
      .from('branches')
      .delete()
      .eq('id', branchId);
    
    if (deleteError) {
      console.error('Error deleting branch:', deleteError);
      throw deleteError;
    }
    
    console.log('Branch deleted successfully');
    
    return { error: null };
  } catch (error) {
    console.error('Error in branch deletion process:', error);
    return { error };
  }
};

// Helper function for CSV import of society members
export const importSocietyMembers = async (societyId: string, membersData: any[]) => {
  try {
    // Validate and format the data
    const formattedMembers = membersData.map(member => {
      // Convert numeric string values to actual numbers
      const flatAreaSqft = member.flat_area_sqft ? parseFloat(member.flat_area_sqft) : 0;
      const fourWheelers = member.four_wheelers ? parseInt(member.four_wheelers) : 0;
      const twoWheelers = member.two_wheelers ? parseInt(member.two_wheelers) : 0;
      const maintenanceCharge = member.maintenance_charge ? parseFloat(member.maintenance_charge) : 0;
      const parkingCharges = member.parking_charges ? parseFloat(member.parking_charges) : 0;
      const outstanding = member.outstanding ? parseFloat(member.outstanding) : 0;
      
      // Boolean conversions for checkboxes
      const hasMaid = member.has_maid === 'true';
      const hasPet = member.has_pet === 'true';
      const hasShareCertificate = member.has_share_certificate === 'true';
      const stilt = member.stilt === 'true';
      const hasRentAgreement = member.has_rent_agreement === 'true';
      const hasPoliceVerification = member.has_police_verification === 'true';
      const hasNoc = member.has_noc === 'true';
      const hasIdProof = member.has_id_proof === 'true';
      const hasElectricityBill = member.has_electricity_bill === 'true';
      const hasPropertyTax = member.has_property_tax === 'true';
      const hasMaintenanceReceipt = member.has_maintenance_receipt === 'true';
      
      return {
        society_id: societyId,
        user_id: member.user_id || crypto.randomUUID(),
        flat_number: member.flat_number,
        phone: member.phone,
        wing_building_no: member.wing_building_no || '',
        email: member.email || '',
        flat_owner_name: member.flat_owner_name || '',
        tenant_name: member.tenant_name || '',
        owner_contact: member.owner_contact || '',
        tenant_contact: member.tenant_contact || '',
        flat_type: member.flat_type || '',
        flat_area_sqft: flatAreaSqft,
        member_type: member.member_type || 'owner',
        has_share_certificate: hasShareCertificate,
        has_pet: hasPet,
        has_maid: hasMaid,
        stilt: stilt,
        four_wheelers: fourWheelers,
        two_wheelers: twoWheelers,
        maintenance_charge: maintenanceCharge,
        parking_charges: parkingCharges,
        outstanding: outstanding,
        has_rent_agreement: hasRentAgreement,
        has_police_verification: hasPoliceVerification,
        has_noc: hasNoc,
        has_id_proof: hasIdProof,
        has_electricity_bill: hasElectricityBill,
        has_property_tax: hasPropertyTax,
        has_maintenance_receipt: hasMaintenanceReceipt,
        remarks: member.remarks || '',
        status: member.status || 'active',
        auth_user_id: null // This will be updated by a separate operation after import
      };
    });
    
    // Import the data one by one to handle possible type mismatches better
    for (const member of formattedMembers) {
      // Use type assertion to resolve type conflicts
      await supabase.from('society_members').insert(member as any);
    }
    
    // Now try to link imported members with auth_users by email
    for (const member of membersData) {
      if (member.email) {
        // Check if this email exists in auth_users
        const { data: authUser } = await supabase
          .from('auth_users')
          .select('id')
          .ilike('email', member.email.trim().toLowerCase())
          .single();
          
        if (authUser) {
          // Update the society_member with this auth_user_id
          await supabase
            .from('society_members')
            .update({ auth_user_id: authUser.id })
            .eq('email', member.email)
            .eq('society_id', societyId);
        }
      }
    }
    
    return { data: formattedMembers, success: true };
  } catch (error) {
    console.error('Error importing society members:', error);
    throw error;
  }
};

// Helper function for CSV export of society members template
/**
 * Returns a template for society members CSV export and dropdown metadata.
 * Use the dropdowns object in your export logic to set up Excel/Sheets data validation.
 * @param wings Array of wing names for dropdown selection
 */
export const exportSocietyMembersTemplate = (wings: string[] = []) => {
  const template = [
    {
      flat_number: '101', // Required
      wing_building_no: '', // Leave blank for dropdown
      phone: '9876543210', // Required
      email: 'member@example.com',
      flat_owner_name: 'John Doe',
      owner_contact: '9876543211',
      member_type: 'owner', // or 'tenant'
      flat_type: '2BHK',
      flat_area_sqft: '1000',
      maintenance_charge: '0', // Numeric value
      parking_charges: '0', // Numeric value
      four_wheelers: '1',
      two_wheelers: '2',
      outstanding: '0', // Numeric value
      has_share_certificate: 'true',
      has_pet: 'false',
      has_maid: 'true',
      stilt: 'false',
      has_property_tax: 'false',
      has_electricity_bill: 'true',
      has_id_proof: 'true',
      has_maintenance_receipt: 'true',
      status: 'active', // or 'inactive'
      remarks: 'Sample data',
      tenant_name: 'Jane Smith', // Only if member_type is 'tenant'
      tenant_contact: '9876543212', // Only if member_type is 'tenant'
      has_rent_agreement: 'true', // Only if member_type is 'tenant'
      has_police_verification: 'true', // Only if member_type is 'tenant'
      has_noc: 'true' // Only if member_type is 'tenant'
    }
  ];
  return {
    template,
    dropdowns: {
      wing_building_no: wings
    }
  };
};

// Type-safe helper functions for working with tables
export const getSocietiesTable = () => {
  return supabase.from('societies');
};

export const getSocietyMembersTable = () => {
  return supabase.from('society_members');
};

export const getEventsTable = () => {
  return supabase.from('events');
};

export const getTicketsTable = () => {
  return supabase.from('tickets');
};

export const getContactsTable = () => {
  return supabase.from('contacts');
};

export const getSocietyChargesTable = () => {
  return supabase.from('society_charges');
};

export const getMaintenanceRequestsTable = () => {
  return supabase.from('maintenance_requests');
};

export const getAnnualMaintenanceContractsTable = () => {
  return supabase.from('annual_maintenance_contracts');
};

export const getTransactionsTable = () => {
  return supabase.from('transactions');
};

// Utility function to handle Contacts
export const getEmergencyContactsTable = () => supabase.from('emergency_contacts');

// --- Attendance Regularization Helpers ---

export const getAttendanceRegularizationTable = () => {
  return supabase.from('attendance_regularization');
};

/**
 * Create a new attendance regularization request.
 */
export const createAttendanceRegularization = async (data: {
  user_id: string;
  date: string;
  reason: string;
  check_in: string;
  check_out: string;
  status?: string;
}) => {
  try {
    const { data: result, error } = await getAttendanceRegularizationTable()
      .insert({
        ...data,
        status: data.status || 'pending',
        requested_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (error) throw error;
    return { data: result, error: null };
  } catch (error) {
    console.error('Error creating attendance regularization:', error);
    return { data: null, error };
  }
};

/**
 * Update an attendance regularization request by id.
 */
export const updateAttendanceRegularization = async (
  id: number,
  updates: Partial<{
    reason: string;
    check_in: string;
    check_out: string;
    status: string;
    reviewed_at: string;
    reviewed_by: string;
  }>
) => {
  try {
    const { data, error } = await getAttendanceRegularizationTable()
      .update({
        ...updates,
        reviewed_at: updates.reviewed_at || new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error updating attendance regularization:', error);
    return { data: null, error };
  }
};

/**
 * Fetch attendance regularization requests for a user.
 */
export const fetchAttendanceRegularizationsByUser = async (user_id: string) => {
  try {
    const { data, error } = await getAttendanceRegularizationTable()
      .select('*')
      .eq('user_id', user_id)
      .order('date', { ascending: false });
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error fetching attendance regularizations:', error);
    return { data: null, error };
  }
};

/**
 * Fetch all pending attendance regularization requests (for admin/manager).
 */
export const fetchPendingAttendanceRegularizations = async () => {
  try {
    const { data, error } = await getAttendanceRegularizationTable()
      .select('*')
      .eq('status', 'pending')
      .order('requested_at', { ascending: false });
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error fetching pending attendance regularizations:', error);
    return { data: null, error };
  }
};

/**
 * Get user's attendance for a specific date range.
 */
export const getUserAttendance = async (userId: string, startDate: string, endDate: string) => {
  try {
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false });
    
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error fetching user attendance:', error);
    return { data: null, error };
  }
};

// Helper function for creating an emergency contact
export const createEmergencyContact = async (contactData: {
  name: string;
  phone: number;
  contact_type: string;
  designation?: string;
  address?: string;
  society_name: string | null; // Changed from optional to required but can be null
  emergency_contact?: boolean;
}) => {
  try {
    // Make sure society_name is properly handled (null values are acceptable in the database)
    const formattedData = {
      ...contactData,
      society_name: contactData.society_name || null, // Ensure it's null if not provided
    };
    
    const { data, error } = await getEmergencyContactsTable()
      .insert(formattedData)
      .select();
    
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error creating emergency contact:', error);
    return { data: null, error };
  }
};

// Helper function for updating an emergency contact
export const updateEmergencyContact = async (id: number, contactData: {
  name?: string;
  phone?: number;
  contact_type?: string;
  designation?: string;
  address?: string;
  society_name?: string | null; // Allow for null values
  emergency_contact?: boolean;
}) => {
  try {
    // Handle null society_name explicitly
    const formattedData = {
      ...contactData,
      society_name: contactData.society_name === undefined ? undefined : contactData.society_name,
    };
    
    const { data, error } = await getEmergencyContactsTable()
      .update(formattedData)
      .eq('id', id)
      .select();
    
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error updating emergency contact:', error);
    return { data: null, error };
  }
};

// Helper function for deleting an emergency contact
export const deleteEmergencyContact = async (id: number) => {
  try {
    const { error } = await getEmergencyContactsTable()
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting emergency contact:', error);
    return { error };
  }
};
