
import { useState, useEffect } from 'react';
import { UserPlus, Edit2, Trash2, Check, X, Search } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import PageLayout from '@/components/layout/PageLayout';
import MemberDetailDialog from '@/components/members/MemberDetailDialog';

interface Society {
  id: string;
  name: string;
  branch_id: number | null;
}

interface SocietyMember {
  id: string;
  created_at: string;
  society_id: string;
  user_id: string;
  flat_number: string;
  member_type: string;
  phone: string;       // Added required property
  status: string;      // Added required property
  auth_users: {
    name: string;
    email: string;
    phone: string | null;
  } | null;
}

const MemberPage = () => {
  const { user } = useAuth();
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [selectedSocietyId, setSelectedSocietyId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<SocietyMember | null>(null);
  const [isMemberDetailOpen, setIsMemberDetailOpen] = useState(false);

  // Fetch societies based on user role and branch
  useEffect(() => {
    const fetchSocieties = async () => {
      try {
        let query = supabase.from('societies').select('id, name, branch_id');
        
        if (user) {
          // Filter by societyId for member roles
          if (user.role === UserRole.MEMBER || user.role === UserRole.COMMITTEE || user.role === UserRole.SCT) {
            if (user.societyId) {
              query = query.eq('id', user.societyId);
            }
          } 
          // Filter by manager ID for managers
          else if (user.role === UserRole.MANAGER) {
            query = query.eq('manager_id', user.id);
          } 
          // Filter by branch for admins
          else if (user.role === UserRole.ADMIN && user.branchId) {
            query = query.eq('branch_id', user.branchId);
          }
        }
        
        const { data, error } = await query;
        
        if (error) {
          console.error("Error fetching societies:", error);
          toast.error("Failed to load societies");
          return;
        }
        
        if (data && data.length > 0) {
          setSocieties(data);
          
          // Set initial selection
          if (user?.societyId) {
            setSelectedSocietyId(user.societyId);
          } else if (data.length > 0) {
            setSelectedSocietyId(data[0].id);
          }
        }
      } catch (error) {
        console.error("Error in fetchSocieties:", error);
        toast.error("An unexpected error occurred");
      }
    };
    
    fetchSocieties();
  }, [user]);

  // Fetch members based on selected society
  useEffect(() => {
    const fetchMembers = async () => {
      if (!selectedSocietyId) return;
      
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('society_members')
          .select(`
            id, created_at, society_id, user_id, flat_number, member_type,
            auth_users (name, email, phone)
          `)
          .eq('society_id', selectedSocietyId)
          .order('created_at', { ascending: false });

        if (error) {
          console.error("Error fetching members:", error);
          toast.error("Failed to load members");
          return;
        }

        if (data) {
          setMembers(data as SocietyMember[]);
        }
      } catch (error) {
        console.error("Unexpected error:", error);
        toast.error("An unexpected error occurred");
      } finally {
        setIsLoading(false);
      }
    };

    fetchMembers();
  }, [selectedSocietyId]);

  const filteredMembers = members.filter(member => {
    const query = searchQuery.toLowerCase();
    return (
      (member.auth_users?.name?.toLowerCase().includes(query) || '') ||
      (member.auth_users?.email?.toLowerCase().includes(query) || '') ||
      member.flat_number.toLowerCase().includes(query)
    );
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };
  
  const handleSocietyChange = (value: string) => {
    setSelectedSocietyId(value);
  };

  const handleViewMemberDetails = (member: SocietyMember) => {
    setSelectedMember(member);
    setIsMemberDetailOpen(true);
  };

  const handleCloseMemberDetail = () => {
    setIsMemberDetailOpen(false);
    setSelectedMember(null);
  };

  // Determine if user is allowed to change society selection
  const isSocietySelectDisabled = user?.role === UserRole.MEMBER || 
                                 user?.role === UserRole.COMMITTEE || 
                                 user?.role === UserRole.SCT;

  return (
    <PageLayout title="Society Members" icon={<UserPlus className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search members..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Select
              value={selectedSocietyId}
              onValueChange={handleSocietyChange}
              disabled={isSocietySelectDisabled}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select Society" />
              </SelectTrigger>
              <SelectContent>
                {societies.map((society) => (
                  <SelectItem key={society.id} value={society.id}>
                    {society.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button variant="outline">
              Add Member
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
          </div>
        ) : (
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Flat Number</TableHead>
                  <TableHead>Member Type</TableHead>
                  <TableHead>Joined Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                      No members found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">{member.auth_users?.name || 'N/A'}</TableCell>
                      <TableCell>{member.auth_users?.email || 'N/A'}</TableCell>
                      <TableCell>{member.flat_number}</TableCell>
                      <TableCell>{member.member_type}</TableCell>
                      <TableCell>{formatDate(member.created_at)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => handleViewMemberDetails(member)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
      
      {selectedMember && (
        <MemberDetailDialog
          isOpen={isMemberDetailOpen}
          onClose={handleCloseMemberDetail}
          member={selectedMember}
        />
      )}
    </PageLayout>
  );
};

export default MemberPage;
