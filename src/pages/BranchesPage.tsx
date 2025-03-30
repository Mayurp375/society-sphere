
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui-custom/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Plus, Edit, Trash2, Check, X, Settings } from 'lucide-react';
import { Branch } from '@/lib/types';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';

const BranchesPage: React.FC = () => {
  const navigate = useNavigate();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [branchToDelete, setBranchToDelete] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [newBranch, setNewBranch] = useState<{
    id: string;
    name: string;
    client_name: string;
    purchase_date: string;
    tenure: string;
    expiry_date: string;
  }>({
    id: '',
    name: '',
    client_name: '',
    purchase_date: '',
    tenure: '6m',
    expiry_date: ''
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchBranches();
  }, []);

  const fetchBranches = async () => {
    try {
      setIsLoading(true);
      console.log('Fetching branches...');
      const { data, error } = await supabase
        .from('branches')
        .select('*');

      if (error) {
        throw error;
      }

      console.log('Branches data received:', data);
      
      if (data && data.length > 0) {
        const mappedBranches = data.map(branch => ({
          id: branch.id,
          name: branch.name,
          client_name: branch.client_name,
          status: branch.status as 'active' | 'inactive',
          purchase_date: branch.purchase_date,
          expiry_date: branch.expiry_date,
          package: branch.package || [],
        }));

        setBranches(mappedBranches);
      } else {
        console.log('No branches found');
        setBranches([]);
      }
    } catch (error) {
      console.error('Error fetching branches:', error);
      toast({
        title: "Error",
        description: "Failed to fetch branches from the database",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const calculatePackageType = (tenure: string): string => {
    const months = parseInt(tenure.replace('m', ''), 10);
    if (months <= 12) return 'Basic';
    if (months <= 24) return 'Standard';
    if (months <= 36) return 'Premium';
    return 'Enterprise';
  };

  const calculateExpiryDate = (purchaseDate: string, tenure: string): string => {
    if (!purchaseDate) return '';
    const months = parseInt(tenure.replace('m', ''), 10);
    const date = new Date(purchaseDate);
    date.setMonth(date.getMonth() + months);
    return date.toISOString().split('T')[0];
  };

  const handleAddBranch = async () => {
    if (!newBranch.id || !newBranch.name || !newBranch.client_name || !newBranch.purchase_date || !newBranch.tenure) {
      toast({
        title: "Error",
        description: "All fields are required",
        variant: "destructive"
      });
      return;
    }

    // Validate that the ID is a number
    const branchId = parseInt(newBranch.id, 10);
    if (isNaN(branchId)) {
      toast({
        title: "Error",
        description: "Branch ID must be a valid number",
        variant: "destructive"
      });
      return;
    }

    const expiry_date = calculateExpiryDate(newBranch.purchase_date, newBranch.tenure);
    const packageType = [calculatePackageType(newBranch.tenure)];

    try {
      console.log('Adding branch with data:', {
        id: branchId, // Use the parsed integer instead of the string value
        name: newBranch.name,
        client_name: newBranch.client_name,
        status: 'active',
        purchase_date: newBranch.purchase_date,
        expiry_date,
        package: packageType
      });

      const { data, error } = await supabase
        .from('branches')
        .insert({
          id: branchId, // Use the parsed integer instead of the string value
          name: newBranch.name,
          client_name: newBranch.client_name,
          status: 'active',
          purchase_date: newBranch.purchase_date,
          expiry_date,
          package: packageType
        })
        .select();

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: "Branch has been added successfully",
      });

      // Add the new branch to the state
      if (data && data.length > 0) {
        const newBranchData = data[0];
        const formattedBranch: Branch = {
          id: newBranchData.id,
          name: newBranchData.name,
          client_name: newBranchData.client_name,
          status: newBranchData.status as 'active' | 'inactive',
          purchase_date: newBranchData.purchase_date,
          expiry_date: newBranchData.expiry_date,
          package: newBranchData.package || [],
        };
        
        setBranches([...branches, formattedBranch]);
      } else {
        // If we don't get data back, refetch branches
        fetchBranches();
      }

      setIsAddDialogOpen(false);
      setNewBranch({
        id: '',
        name: '',
        client_name: '',
        purchase_date: '',
        tenure: '6m',
        expiry_date: ''
      });
    } catch (error) {
      console.error('Error creating branch:', error);
      toast({
        title: "Error",
        description: "Failed to create branch: " + (error as any).message,
        variant: "destructive"
      });
    }
  };

  const toggleBranchStatus = async (id: number) => {
    const branchToUpdate = branches.find(branch => branch.id === id);
    if (!branchToUpdate) return;
  
    const newStatus = branchToUpdate.status === 'active' ? 'inactive' : 'active';
  
    try {
      const { error } = await supabase
        .from('branches')
        .update({ status: newStatus })
        .eq('id', id);
  
      if (error) {
        throw error;
      }
  
      setBranches(branches.map(branch => 
        branch.id === id ? { ...branch, status: newStatus } : branch
      ));
  
      toast({
        title: "Status Updated",
        description: `Branch status has been updated to ${newStatus}`,
      });
    } catch (error) {
      console.error('Error updating branch status:', error);
      toast({
        title: "Error",
        description: "Failed to update branch status: " + (error as any).message,
        variant: "destructive"
      });
    }
  };

  const confirmDeleteBranch = (id: number) => {
    setBranchToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteBranch = async () => {
    if (!branchToDelete) return;

    try {
      const { error } = await supabase
        .from('branches')
        .delete()
        .eq('id', branchToDelete);

      if (error) {
        throw error;
      }

      setBranches(branches.filter(branch => branch.id !== branchToDelete));
      
      toast({
        title: "Success",
        description: "Branch has been deleted successfully",
      });
    } catch (error) {
      console.error('Error deleting branch:', error);
      toast({
        title: "Error",
        description: "Failed to delete branch: " + (error as any).message,
        variant: "destructive"
      });
    } finally {
      setDeleteDialogOpen(false);
      setBranchToDelete(null);
    }
  };

  const navigateToConfiguration = (branchId: number) => {
    navigate(`/configuration/${branchId}`);
  };

  return (
    <Layout>
      <div className="container px-4 py-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Branch Management</h1>
          <div className="flex items-center gap-4">
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-1">
                  <Plus size={16} />
                  <span>Add Branch</span>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Branch</DialogTitle>
                  <DialogDescription>
                    Create a new branch to expand your organization.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="id">Branch ID</Label>
                    <Input
                      id="id"
                      type="number" 
                      value={newBranch.id}
                      onChange={(e) => setNewBranch({ ...newBranch, id: e.target.value })}
                      placeholder="Enter branch ID (numbers only)"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="name">Branch Name</Label>
                    <Input
                      id="name"
                      value={newBranch.name}
                      onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
                      placeholder="Enter branch name"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="client_name">Client Name</Label>
                    <Input
                      id="client_name"
                      value={newBranch.client_name}
                      onChange={(e) => setNewBranch({ ...newBranch, client_name: e.target.value })}
                      placeholder="Enter client name"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="purchase_date">Purchase Date</Label>
                    <Input
                      id="purchase_date"
                      type="date"
                      value={newBranch.purchase_date}
                      onChange={(e) => {
                        const purchase_date = e.target.value;
                        const expiry_date = calculateExpiryDate(purchase_date, newBranch.tenure);
                        setNewBranch({ ...newBranch, purchase_date, expiry_date });
                      }}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="tenure">Subscription Tenure</Label>
                    <select
                      id="tenure"
                      value={newBranch.tenure}
                      onChange={(e) => {
                        const tenure = e.target.value;
                        const expiry_date = calculateExpiryDate(newBranch.purchase_date, tenure);
                        setNewBranch({ ...newBranch, tenure, expiry_date });
                      }}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                    >
                      <option value="6m">6 months</option>
                      <option value="12m">12 months</option>
                      <option value="24m">24 months</option>
                      <option value="36m">36 months</option>
                      <option value="60m">60 months</option>
                    </select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="expiry_date">Expiry Date</Label>
                    <Input
                      id="expiry_date"
                      type="date"
                      value={newBranch.expiry_date}
                      readOnly
                      className="bg-gray-100"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleAddBranch}>Create Branch</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Branches</CardTitle>
            <CardDescription>
              Manage your organization's branches and their status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all">
              <TabsList className="mb-4">
                <TabsTrigger value="all">All Branches</TabsTrigger>
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="inactive">Inactive</TabsTrigger>
              </TabsList>

              {isLoading ? (
                <div className="py-8 text-center text-muted-foreground">Loading branches...</div>
              ) : (
                <>
                  <TabsContent value="all">
                    <BranchTable
                      branches={branches}
                      toggleStatus={toggleBranchStatus}
                      deleteBranch={confirmDeleteBranch}
                      configureBranch={navigateToConfiguration}
                    />
                  </TabsContent>

                  <TabsContent value="active">
                    <BranchTable
                      branches={branches.filter(b => b.status === 'active')}
                      toggleStatus={toggleBranchStatus}
                      deleteBranch={confirmDeleteBranch}
                      configureBranch={navigateToConfiguration}
                    />
                  </TabsContent>

                  <TabsContent value="inactive">
                    <BranchTable
                      branches={branches.filter(b => b.status === 'inactive')}
                      toggleStatus={toggleBranchStatus}
                      deleteBranch={confirmDeleteBranch}
                      configureBranch={navigateToConfiguration}
                    />
                  </TabsContent>
                </>
              )}
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the branch 
              and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteDialogOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteBranch} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
};

interface BranchTableProps {
  branches: Branch[];
  toggleStatus: (id: number) => void;
  deleteBranch: (id: number) => void;
  configureBranch: (id: number) => void;
}

const BranchTable: React.FC<BranchTableProps> = ({ 
  branches, 
  toggleStatus, 
  deleteBranch,
  configureBranch
}) => {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Branch ID</TableHead>
            <TableHead>Branch Name</TableHead>
            <TableHead>Client Name</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Package</TableHead>
            <TableHead>Purchase Date</TableHead>
            <TableHead>Expiry Date</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {branches.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-6 text-muted-foreground">
                No branches found
              </TableCell>
            </TableRow>
          ) : (
            branches.map((branch) => (
              <TableRow key={branch.id}>
                <TableCell className="font-medium">{branch.id}</TableCell>
                <TableCell>{branch.name}</TableCell>
                <TableCell>{branch.client_name || 'N/A'}</TableCell>
                <TableCell>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    branch.status === 'active' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {branch.status === 'active' ? 'Active' : 'Inactive'}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {branch.package && branch.package.map((pkg, index) => (
                      <span key={index} className="px-2 py-0.5 rounded-full text-xs bg-blue-100 text-blue-800">
                        {pkg}
                      </span>
                    ))}
                  </div>
                </TableCell>
                <TableCell>{branch.purchase_date || 'N/A'}</TableCell>
                <TableCell>{branch.expiry_date || 'N/A'}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleStatus(branch.id)}
                      title={branch.status === 'active' ? 'Deactivate' : 'Activate'}
                    >
                      {branch.status === 'active' ?
                        <X size={16} className="text-red-500" /> :
                        <Check size={16} className="text-green-500" />
                      }
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => configureBranch(branch.id)}
                      title="Configure"
                    >
                      <Settings size={16} />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteBranch(branch.id)}
                      title="Delete"
                    >
                      <Trash2 size={16} className="text-red-500" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default BranchesPage;
