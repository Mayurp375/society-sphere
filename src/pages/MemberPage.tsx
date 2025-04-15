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
import PageLayout from '@/components/layout/PageLayout';

interface SocietyMember {
  id: string;
  created_at: string;
  society_id: string;
  user_id: string;
  flat_number: string;
  member_type: string;
  auth_users: {
    name: string;
    email: string;
    phone: string | null;
  };
}

const MemberPage = () => {
  const { user } = useAuth();
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchMembers = async () => {
      setIsLoading(true);
      try {
        if (!user?.societyId) {
          console.warn("Society ID is missing for the user.");
          return;
        }

        const { data, error } = await supabase
          .from('society_members')
          .select(`
            id, created_at, society_id, user_id, flat_number, member_type,
            auth_users (name, email, phone)
          `)
          .eq('society_id', user.societyId)
          .order('created_at', { ascending: false });

        if (error) {
          console.error("Error fetching members:", error);
          toast.error("Failed to load members.");
          return;
        }

        if (data) {
          setMembers(data as SocietyMember[]);
        }
      } catch (error) {
        console.error("Unexpected error:", error);
        toast.error("An unexpected error occurred.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchMembers();
  }, [user?.societyId]);

  const filteredMembers = members.filter(member => {
    const query = searchQuery.toLowerCase();
    return (
      member.auth_users.name.toLowerCase().includes(query) ||
      member.auth_users.email.toLowerCase().includes(query) ||
      member.flat_number.toLowerCase().includes(query)
    );
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <PageLayout title="Society Members" icon={<UserPlus className="h-6 w-6" />}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search members..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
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
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                      No members found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">{member.auth_users.name}</TableCell>
                      <TableCell>{member.auth_users.email}</TableCell>
                      <TableCell>{member.flat_number}</TableCell>
                      <TableCell>{member.member_type}</TableCell>
                      <TableCell>{formatDate(member.created_at)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </PageLayout>
  );
};

export default MemberPage;
