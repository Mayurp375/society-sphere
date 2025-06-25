import { useState, useEffect, Dispatch, SetStateAction } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Users, FileText, Settings, Download, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/lib/types';
import { type SocietyMember } from '@/lib/database.types';
import PageLayout from '@/components/layout/PageLayout';
import CreateMemberDialog from '@/components/members/CreateMemberDialog';
import MemberDetailDialog from '@/components/members/MemberDetailDialog';
import DeleteMemberDialog from '@/components/members/DeleteMemberDialog';
import ImportMembersDialog from '@/components/members/ImportMembersDialog';
import BulkUserImportDialog from '@/components/members/BulkUserImportDialog';
import DocumentRangeDialog from '@/components/members/DocumentRangeDialog';

interface MemberPageProps {
  // Define any props if needed
}

const MemberPage: React.FC<MemberPageProps> = () => {
  const { user } = useAuth();
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredMembers, setFilteredMembers] = useState<SocietyMember[]>([]);
  const [selectedMember, setSelectedMember] = useState<SocietyMember | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isBulkUserImportDialogOpen, setIsBulkUserImportDialogOpen] = useState(false);
  const [isDocumentRangeDialogOpen, setIsDocumentRangeDialogOpen] = useState(false);

  useEffect(() => {
    if (user?.societyId) {
      fetchMembers();
    }
  }, [user]);

  useEffect(() => {
    const results = members.filter(member =>
      member.flat_owner_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.flat_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.tenant_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredMembers(results);
  }, [searchTerm, members]);

  const fetchMembers = async () => {
    if (!user?.societyId) return;

    try {
      const { data, error } = await supabase
        .from('society_members')
        .select('*')
        .eq('society_id', user.societyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMembers(data || []);
      setFilteredMembers(data || []);
    } catch (error) {
      console.error('Error fetching members:', error);
      toast.error('Failed to fetch members');
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleCreate = () => {
    setIsCreateDialogOpen(true);
  };

  const handleEdit = (member: SocietyMember) => {
    setSelectedMember(member);
    setIsDetailDialogOpen(true);
  };

  const handleDelete = (member: SocietyMember) => {
    setSelectedMember(member);
    setIsDeleteDialogOpen(true);
  };

  const handleImport = () => {
    setIsImportDialogOpen(true);
  };

  const handleBulkUserImport = () => {
    setIsBulkUserImportDialogOpen(true);
  };

  const handleDocumentRange = () => {
    setIsDocumentRangeDialogOpen(true);
  };

  return (
    <PageLayout title="Member Management" icon={<Users className="h-6 w-6" />}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Members
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div className="flex items-center justify-between">
                <Input
                  type="search"
                  placeholder="Search members..."
                  value={searchTerm}
                  onChange={handleSearch}
                />
                <Button onClick={handleCreate}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Member
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="text-left py-2">Flat No.</th>
                      <th className="text-left py-2">Owner Name</th>
                      <th className="text-left py-2">Phone</th>
                      <th className="text-left py-2">Email</th>
                      <th className="text-left py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((member) => (
                      <tr key={member.id}>
                        <td className="py-2">{member.flat_number}</td>
                        <td className="py-2">{member.flat_owner_name}</td>
                        <td className="py-2">{member.phone}</td>
                        <td className="py-2">{member.email || '-'}</td>
                        <td className="py-2">
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleEdit(member)}>
                              <FileText className="h-4 w-4 mr-2" />
                              Details
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleDelete(member)}>
                              <Settings className="h-4 w-4 mr-2" />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Button onClick={handleImport}>
              <Upload className="h-4 w-4 mr-2" />
              Import Members
            </Button>
            <Button onClick={handleBulkUserImport}>
              <Download className="h-4 w-4 mr-2" />
              Bulk User Import
            </Button>
            <Button onClick={handleDocumentRange}>
              <FileText className="h-4 w-4 mr-2" />
              Document Range
            </Button>
          </CardContent>
        </Card>
      </div>
      
      {/* Import Members Dialog */}
      <ImportMembersDialog
        isOpen={isImportDialogOpen}
        onClose={() => setIsImportDialogOpen(false)}
        societyId={user?.societyId || ''}
        onSuccess={fetchMembers}
      />

      {/* Create Member Dialog */}
      <CreateMemberDialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        societyId={user?.societyId || ''}
        onSuccess={fetchMembers}
      />

      {/* Member Detail Dialog */}
      <MemberDetailDialog
        isOpen={isDetailDialogOpen}
        onClose={() => setIsDetailDialogOpen(false)}
        member={selectedMember}
        onSuccess={fetchMembers}
      />

      {/* Delete Member Dialog */}
      <DeleteMemberDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        member={selectedMember}
        onSuccess={fetchMembers}
      />

      {/* Bulk User Import Dialog */}
      <BulkUserImportDialog
        isOpen={isBulkUserImportDialogOpen}
        onClose={() => setIsBulkUserImportDialogOpen(false)}
        societyId={user?.societyId || ''}
        onSuccess={fetchMembers}
      />

      {/* Document Range Dialog */}
      <DocumentRangeDialog
        isOpen={isDocumentRangeDialogOpen}
        onClose={() => setIsDocumentRangeDialogOpen(false)}
        societyId={user?.societyId || ''}
      />
    </PageLayout>
  );
};

export default MemberPage;
