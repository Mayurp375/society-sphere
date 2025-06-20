import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Plus, CreditCard, Loader } from 'lucide-react';

import { Society, SocietyMember } from '@/lib/database.types';
import {
  getSocieties,
  getSocietyMembers,
  addSociety,
  updateSociety,
  deleteSociety,
  addSocietyMember,
  updateSocietyMember,
  deleteSocietyMember,
} from '@/lib/database-operations-societies';
import { useAuth } from '@/contexts/AuthContext';

import PageLayout from '@/components/layout/PageLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import { useForm } from 'react-hook-form';
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Separator } from "@/components/ui/separator"
import { Copy, CopyCheck } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"

import BankAccountList from '@/components/societies/BankAccountList';
import { 
  getSocietyBankAccounts, 
  addSocietyBankAccount, 
  updateSocietyBankAccount, 
  deleteSocietyBankAccount,
  type SocietyBankAccount 
} from '@/lib/database-operations-bank';
import BankAccountDialog from '@/components/societies/BankAccountDialog';

interface SocietyFormValues {
  name: string;
  address: string;
  status: string;
  manager_id?: string | null;
  branch_id?: number | null;
}

interface SocietyMemberFormValues {
  flat_number: string;
  phone: string;
  status: string;
  email: string;
  flat_owner_name: string;
  wing_building_no: string;
  flat_type: string;
  flat_area_sqft: number;
  four_wheelers: number;
  two_wheelers: number;
  maintenance_charge: number;
  parking_charges: number;
  outstanding: number;
}

const societySchema = z.object({
  name: z.string().min(2, {
    message: "Society name must be at least 2 characters.",
  }),
  address: z.string().min(10, {
    message: "Address must be at least 10 characters.",
  }),
  status: z.enum(['active', 'inactive']),
  manager_id: z.string().nullable().optional(),
  branch_id: z.number().nullable().optional(),
})

const societyMemberSchema = z.object({
  flat_number: z.string().min(1, {
    message: "Flat number must be at least 1 character.",
  }),
  phone: z.string().min(10, {
    message: "Phone number must be at least 10 characters.",
  }),
  status: z.enum(['active', 'inactive']),
  email: z.string().email({
    message: "Invalid email address.",
  }),
  flat_owner_name: z.string().min(2, {
    message: "Flat owner name must be at least 2 characters.",
  }),
  wing_building_no: z.string().min(1, {
    message: "Wing/Building number must be at least 1 character.",
  }),
  flat_type: z.string().min(2, {
    message: "Flat type must be at least 2 characters.",
  }),
  flat_area_sqft: z.number().min(1, {
    message: "Flat area must be at least 1 sqft.",
  }),
  four_wheelers: z.number().min(0, {
    message: "Four wheelers must be at least 0.",
  }),
  two_wheelers: z.number().min(0, {
    message: "Two wheelers must be at least 0.",
  }),
  maintenance_charge: z.number().min(0, {
    message: "Maintenance charge must be at least 0.",
  }),
  parking_charges: z.number().min(0, {
    message: "Parking charges must be at least 0.",
  }),
  outstanding: z.number().min(0, {
    message: "Outstanding amount must be at least 0.",
  }),
})

const SocietiesPage = () => {
  const [societies, setSocieties] = useState<Society[]>([]);
  const [selectedSociety, setSelectedSociety] = useState<Society | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSocietyLoading, setIsSocietyLoading] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isSocietyMemberDialogOpen, setIsSocietyMemberDialogOpen] = useState(false);
  const [isSocietyMemberLoading, setIsSocietyMemberLoading] = useState(false);
  const [selectedSocietyMember, setSelectedSocietyMember] = useState<SocietyMember | null>(null);
  const [isDeleteSocietyMemberDialogOpen, setIsDeleteSocietyMemberDialogOpen] = useState(false);
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [bankAccounts, setBankAccounts] = useState<SocietyBankAccount[]>([]);
  const [selectedBankAccount, setSelectedBankAccount] = useState<SocietyBankAccount | null>(null);
  const [isBankAccountDialogOpen, setIsBankAccountDialogOpen] = useState(false);
  const [isBankAccountLoading, setIsBankAccountLoading] = useState(false);
  const [loadingBankAccounts, setLoadingBankAccounts] = useState(false);

  const { user } = useAuth();

  const societyForm = useForm<SocietyFormValues>({
    resolver: zodResolver(societySchema),
    defaultValues: {
      name: "",
      address: "",
      status: "active",
      manager_id: null,
      branch_id: null,
    },
  })

  const societyMemberForm = useForm<SocietyMemberFormValues>({
    resolver: zodResolver(societyMemberSchema),
    defaultValues: {
      flat_number: "",
      phone: "",
      status: "active",
      email: "",
      flat_owner_name: "",
      wing_building_no: "",
      flat_type: "",
      flat_area_sqft: 0,
      four_wheelers: 0,
      two_wheelers: 0,
      maintenance_charge: 0,
      parking_charges: 0,
      outstanding: 0,
    },
  })

  const fetchSocieties = async () => {
    setIsSocietyLoading(true);
    try {
      const societies = await getSocieties();
      setSocieties(societies);
    } catch (error) {
      console.error('Error fetching societies:', error);
      toast.error('Failed to load societies');
    } finally {
      setIsSocietyLoading(false);
    }
  };

  const fetchMembers = async (societyId: string) => {
    if (!societyId) return;

    setLoadingMembers(true);
    try {
      const members = await getSocietyMembers(societyId);
      setMembers(members);
    } catch (error) {
      console.error('Error fetching members:', error);
      toast.error('Failed to load members');
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleSocietySave = async (formData: SocietyFormValues) => {
    setIsSocietyLoading(true);
    try {
      const societyData = {
        name: formData.name,
        address: formData.address,
        status: formData.status,
        manager_id: formData.manager_id || null,
        branch_id: formData.branch_id || null,
      };

      if (selectedSociety) {
        // Update existing society
        await updateSociety(selectedSociety.id, societyData);
        toast.success('Society updated successfully');
      } else {
        // Add new society
        await addSociety(societyData);
        toast.success('Society added successfully');
      }
      await fetchSocieties();
      setIsDialogOpen(false);
      setSelectedSociety(null);
    } catch (error) {
      console.error('Error saving society:', error);
      toast.error('Failed to save society');
    } finally {
      setIsSocietyLoading(false);
    }
  };

  const handleSocietyEdit = (society: Society) => {
    setSelectedSociety(society);
    societyForm.reset({
      name: society.name,
      address: society.address,
      status: society.status,
      manager_id: society.manager_id,
      branch_id: society.branch_id,
    });
    setIsDialogOpen(true);
  };

  const handleSocietyDelete = async () => {
    if (!selectedSociety) return;

    try {
      await deleteSociety(selectedSociety.id);
      toast.success('Society deleted successfully');
      await fetchSocieties();
    } catch (error) {
      console.error('Error deleting society:', error);
      toast.error('Failed to delete society');
    } finally {
      setIsDeleteDialogOpen(false);
      setSelectedSociety(null);
    }
  };

  const handleAddSociety = () => {
    setSelectedSociety(null);
    societyForm.reset({
      name: "",
      address: "",
      status: "active",
      manager_id: null,
      branch_id: null,
    });
    setIsDialogOpen(true);
  };

  const handleSocietyMemberSave = async (formData: SocietyMemberFormValues) => {
    if (!selectedSociety) return;

    setIsSocietyMemberLoading(true);
    try {
      const memberData = {
        ...formData,
        society_id: selectedSociety.id,
        user_id: null, // Add the required user_id field
      };

      if (selectedSocietyMember) {
        // Update existing member
        await updateSocietyMember(selectedSocietyMember.id, formData);
        toast.success('Member updated successfully');
      } else {
        // Add new member
        await addSocietyMember(memberData);
        toast.success('Member added successfully');
      }
      await fetchMembers(selectedSociety.id);
      setIsSocietyMemberDialogOpen(false);
      setSelectedSocietyMember(null);
    } catch (error) {
      console.error('Error saving member:', error);
      toast.error('Failed to save member');
    } finally {
      setIsSocietyMemberLoading(false);
    }
  };

  const handleSocietyMemberEdit = (member: SocietyMember) => {
    setSelectedSocietyMember(member);
    societyMemberForm.reset({
      flat_number: member.flat_number,
      phone: member.phone,
      status: member.status,
      email: member.email || '',
      flat_owner_name: member.flat_owner_name || '',
      wing_building_no: member.wing_building_no || '',
      flat_type: member.flat_type || '',
      flat_area_sqft: member.flat_area_sqft || 0,
      four_wheelers: member.four_wheelers || 0,
      two_wheelers: member.two_wheelers || 0,
      maintenance_charge: member.maintenance_charge || 0,
      parking_charges: member.parking_charges || 0,
      outstanding: member.outstanding || 0,
    });
    setIsSocietyMemberDialogOpen(true);
  };

  const handleSocietyMemberDelete = async () => {
    if (!selectedSocietyMember) return;

    try {
      await deleteSocietyMember(selectedSocietyMember.id);
      toast.success('Member deleted successfully');
      await fetchMembers(selectedSociety.id);
    } catch (error) {
      console.error('Error deleting member:', error);
      toast.error('Failed to delete member');
    } finally {
      setIsDeleteSocietyMemberDialogOpen(false);
      setSelectedSocietyMember(null);
    }
  };

  const handleAddSocietyMember = () => {
    setSelectedSocietyMember(null);
    societyMemberForm.reset({
      flat_number: "",
      phone: "",
      status: "active",
      email: "",
      flat_owner_name: "",
      wing_building_no: "",
      flat_type: "",
      flat_area_sqft: 0,
      four_wheelers: 0,
      two_wheelers: 0,
      maintenance_charge: 0,
      parking_charges: 0,
      outstanding: 0,
    });
    setIsSocietyMemberDialogOpen(true);
  };

  const fetchBankAccounts = async (societyId: string) => {
    if (!societyId) return;
    
    setLoadingBankAccounts(true);
    try {
      const accounts = await getSocietyBankAccounts(societyId);
      setBankAccounts(accounts);
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
      toast.error('Failed to load bank accounts');
    } finally {
      setLoadingBankAccounts(false);
    }
  };

  const handleBankAccountSave = async (formData: any) => {
    if (!selectedSociety) return;

    setIsBankAccountLoading(true);
    try {
      if (selectedBankAccount) {
        // Update existing account
        await updateSocietyBankAccount(selectedBankAccount.id, formData);
        toast.success('Bank account updated successfully');
      } else {
        // Add new account
        await addSocietyBankAccount({
          ...formData,
          society_id: selectedSociety.id,
        });
        toast.success('Bank account added successfully');
      }
      
      await fetchBankAccounts(selectedSociety.id);
      setIsBankAccountDialogOpen(false);
      setSelectedBankAccount(null);
    } catch (error) {
      console.error('Error saving bank account:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save bank account');
    } finally {
      setIsBankAccountLoading(false);
    }
  };

  const handleBankAccountEdit = (account: SocietyBankAccount) => {
    setSelectedBankAccount(account);
    setIsBankAccountDialogOpen(true);
  };

  const handleBankAccountDelete = async (accountId: string) => {
    if (!selectedSociety) return;

    try {
      await deleteSocietyBankAccount(accountId);
      toast.success('Bank account deleted successfully');
      await fetchBankAccounts(selectedSociety.id);
    } catch (error) {
      console.error('Error deleting bank account:', error);
      toast.error('Failed to delete bank account');
    }
  };

  const handleAddBankAccount = () => {
    setSelectedBankAccount(null);
    setIsBankAccountDialogOpen(true);
  };

  useEffect(() => {
    fetchSocieties();
  }, []);

  useEffect(() => {
    if (selectedSociety) {
      fetchMembers(selectedSociety.id);
      fetchBankAccounts(selectedSociety.id);
    } else {
      setMembers([]);
      setBankAccounts([]);
    }
  }, [selectedSociety]);

  return (
    <PageLayout title="Societies Management">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Societies</CardTitle>
            <Button onClick={handleAddSociety} disabled={isSocietyLoading}>
              Add Society
            </Button>
          </div>
          <CardDescription>Manage societies and their details</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {societies.map((society) => (
                <TableRow key={society.id} onClick={() => setSelectedSociety(society)} className="cursor-pointer hover:bg-muted">
                  <TableCell>{society.name}</TableCell>
                  <TableCell>{society.address}</TableCell>
                  <TableCell>
                    <Badge variant={society.status === 'active' ? 'default' : 'destructive'}>
                      {society.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={(e) => {
                      e.stopPropagation();
                      handleSocietyEdit(society);
                    }}>
                      Edit
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700" onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSociety(society);
                          setIsDeleteDialogOpen(true);
                        }}>
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the society
                            and remove all its data.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleSocietyDelete}>Continue</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Society Member Management Section */}
      {selectedSociety && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Members of {selectedSociety.name}</CardTitle>
                <CardDescription>Manage members of the selected society</CardDescription>
              </div>
              <Button onClick={handleAddSocietyMember} disabled={loadingMembers}>
                Add Member
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Flat Number</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Flat Owner Name</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>{member.flat_number}</TableCell>
                    <TableCell>{member.phone}</TableCell>
                    <TableCell>
                      <Badge variant={member.status === 'active' ? 'default' : 'destructive'}>
                        {member.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{member.email}</TableCell>
                    <TableCell>{member.flat_owner_name}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => handleSocietyMemberEdit(member)}>
                        Edit
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700" onClick={() => {
                            setSelectedSocietyMember(member);
                            setIsDeleteSocietyMemberDialogOpen(true);
                          }}>
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the member
                              and remove all its data.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleSocietyMemberDelete}>Continue</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Bank Account Details Section */}
      {selectedSociety && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Bank Account Details
                </CardTitle>
                <CardDescription>
                  Manage bank accounts for {selectedSociety.name}
                </CardDescription>
              </div>
              <Button 
                onClick={handleAddBankAccount}
                disabled={bankAccounts.length >= 4}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Account
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <BankAccountList
              accounts={bankAccounts}
              onEdit={handleBankAccountEdit}
              onDelete={handleBankAccountDelete}
              isLoading={loadingBankAccounts}
            />
          </CardContent>
        </Card>
      )}

      {/* Society Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={() => setIsDialogOpen(false)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{selectedSociety ? 'Edit Society' : 'Add Society'}</DialogTitle>
            <DialogDescription>
              {selectedSociety ? 'Edit the society details' : 'Create a new society'}
            </DialogDescription>
          </DialogHeader>
          <Form {...societyForm}>
            <form onSubmit={societyForm.handleSubmit(handleSocietySave)} className="space-y-4">
              <FormField
                control={societyForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Society Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Society Address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit" disabled={isSocietyLoading}>
                  {isSocietyLoading ? (
                    <>
                      Saving...
                      <Loader className="ml-2 h-4 w-4 animate-spin" />
                    </>
                  ) : (
                    selectedSociety ? 'Update Society' : 'Save Society'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Society Member Dialog */}
      <Dialog open={isSocietyMemberDialogOpen} onOpenChange={() => setIsSocietyMemberDialogOpen(false)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{selectedSocietyMember ? 'Edit Member' : 'Add Member'}</DialogTitle>
            <DialogDescription>
              {selectedSocietyMember ? 'Edit the member details' : 'Create a new member'}
            </DialogDescription>
          </DialogHeader>
          <Form {...societyMemberForm}>
            <form onSubmit={societyMemberForm.handleSubmit(handleSocietyMemberSave)} className="space-y-4">
              <FormField
                control={societyMemberForm.control}
                name="flat_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flat Number</FormLabel>
                    <FormControl>
                      <Input placeholder="Flat Number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyMemberForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="Phone" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyMemberForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyMemberForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="Email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyMemberForm.control}
                name="flat_owner_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flat Owner Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Flat Owner Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyMemberForm.control}
                name="wing_building_no"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Wing/Building Number</FormLabel>
                    <FormControl>
                      <Input placeholder="Wing/Building Number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyMemberForm.control}
                name="flat_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flat Type</FormLabel>
                    <FormControl>
                      <Input placeholder="Flat Type" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyMemberForm.control}
                name="flat_area_sqft"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Flat Area (sqft)</FormLabel>
                    <FormControl>
                      <Input placeholder="Flat Area (sqft)" type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyMemberForm.control}
                name="four_wheelers"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Four Wheelers</FormLabel>
                    <FormControl>
                      <Input placeholder="Four Wheelers" type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={societyMemberForm.control}
                name="two_wheelers"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Two Wheelers</FormLabel>
                    <FormControl>
                      <Input placeholder="Two Wheelers" type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
                />
                <FormField
                  control={societyMemberForm.control}
                  name="maintenance_charge"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Maintenance Charge</FormLabel>
                      <FormControl>
                        <Input placeholder="Maintenance Charge" type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={societyMemberForm.control}
                  name="parking_charges"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Parking Charges</FormLabel>
                      <FormControl>
                        <Input placeholder="Parking Charges" type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={societyMemberForm.control}
                  name="outstanding"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Outstanding Amount</FormLabel>
                      <FormControl>
                        <Input placeholder="Outstanding Amount" type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              <DialogFooter>
                <Button type="submit" disabled={isSocietyMemberLoading}>
                  {isSocietyMemberLoading ? (
                    <>
                      Saving...
                      <Loader className="ml-2 h-4 w-4 animate-spin" />
                    </>
                  ) : (
                    selectedSocietyMember ? 'Update Member' : 'Save Member'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Bank Account Dialog */}
      <BankAccountDialog
        isOpen={isBankAccountDialogOpen}
        onClose={() => {
          setIsBankAccountDialogOpen(false);
          setSelectedBankAccount(null);
        }}
        society={selectedSociety}
        onSave={handleBankAccountSave}
        isLoading={isBankAccountLoading}
        existingAccount={selectedBankAccount}
        accountCount={bankAccounts.length}
      />
    </PageLayout>
  );
};

export default SocietiesPage;
