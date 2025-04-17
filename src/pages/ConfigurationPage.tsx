import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui-custom/Card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Check, ChevronLeft, Plus, Save, Search, Trash2 } from 'lucide-react';
import { Branch, AccessLevel, UserRole } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';

const userRoleLabels: Record<Exclude<UserRole, UserRole.SUPER_ADMIN>, string> = {
  [UserRole.ADMIN]: 'Admin',
  [UserRole.MANAGER]: 'Manager',
  [UserRole.SCT]: 'SCT Member',
  [UserRole.COMMITTEE]: 'Committee Member',
  [UserRole.MEMBER]: 'Regular Member',
  [UserRole.TENANT]: 'Tenant Member'
};

const featureLabels: Record<string, string> = {
  ticketing: 'Ticketing System',
  events: 'Events Management',
  maintenance: 'Maintenance Management',
  finance: 'Finance Management',
  emergency: 'Emergency Contacts',
  profile: 'User Profiles',
};

const ConfigurationPage: React.FC = () => {
  const { branchId } = useParams<{ branchId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [branch, setBranch] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);
  const [newPackage, setNewPackage] = useState('');
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [optionSearch, setOptionSearch] = useState('');
  const [packageSearch, setPackageSearch] = useState('');
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);

  useEffect(() => {
    const fetchBranchData = async () => {
      setLoading(true);
      try {
        if (!branchId) {
          navigate('/branches');
          return;
        }

        const branchIdNumber = parseInt(branchId, 10); // Convert the string parameter to a number
        
        const { data, error } = await supabase
          .from('branches')
          .select('*')
          .eq('id', branchIdNumber) // Use the numeric ID
          .single();

        if (error) {
          throw error;
        }

        if (data) {
          const defaultUserTypes: Record<Exclude<UserRole, UserRole.SUPER_ADMIN>, AccessLevel> = {
            [UserRole.ADMIN]: 'full',
            [UserRole.MANAGER]: 'full',
            [UserRole.SCT]: 'custom',
            [UserRole.COMMITTEE]: 'custom',
            [UserRole.MEMBER]: 'custom',
            [UserRole.TENANT]: 'custom'
          };
          
          const defaultFeatures: Record<string, boolean> = {
            ticketing: true,
            events: true,
            maintenance: true,
            finance: true,
            emergency: true,
            profile: true,
          };
          
          const branchData: Branch = {
            id: data.id,
            name: data.name,
            client_name: data.client_name,
            status: data.status as 'active' | 'inactive',
            package: data.package || [],
            purchase_date: data.purchase_date,
            expiry_date: data.expiry_date,
            configuration: {
              userTypes: data.user_types as Record<Exclude<UserRole, UserRole.SUPER_ADMIN>, AccessLevel> || defaultUserTypes,
              features: data.features as Record<string, boolean> || defaultFeatures,
              package: data.package || []
            }
          };
          
          setBranch(branchData);
          
          if (branchData.configuration?.features) {
            setSelectedOptions(
              Object.entries(branchData.configuration.features)
                .filter(([_, enabled]) => enabled)
                .map(([feature]) => feature)
            );
          }
        } else {
          toast({
            title: "Branch not found",
            description: "The requested branch could not be found.",
            variant: "destructive"
          });
          navigate('/branches');
        }
      } catch (error) {
        console.error('Error fetching branch:', error);
        toast({
          title: "Error",
          description: "Failed to fetch branch details",
          variant: "destructive"
        });
        navigate('/branches');
      } finally {
        setLoading(false);
      }
    };

    fetchBranchData();
  }, [branchId, navigate, toast]);

  const handleUserTypeChange = (role: Exclude<UserRole, 'super_admin'>, value: AccessLevel) => {
    if (!branch) return;
    
    const updatedUserTypes = {
      ...branch.configuration?.userTypes,
      [role]: value
    };
    
    setBranch({
      ...branch,
      configuration: {
        ...branch.configuration!,
        userTypes: updatedUserTypes
      }
    });
    setUnsavedChanges(true);
  };

  const handleFeatureToggle = (feature: string) => {
    if (!branch) return;
    
    const newFeatureState = !branch.configuration?.features[feature];
    
    setBranch({
      ...branch,
      configuration: {
        ...branch.configuration!,
        features: {
          ...branch.configuration!.features,
          [feature]: newFeatureState
        }
      }
    });
    
    if (newFeatureState) {
      setSelectedOptions([...selectedOptions, feature]);
    } else {
      setSelectedOptions(selectedOptions.filter(opt => opt !== feature));
    }
    
    setUnsavedChanges(true);
  };

  const handleAddPackage = () => {
    if (!branch || !newPackage.trim()) return;
    
    if (branch.package.includes(newPackage.trim())) {
      toast({
        title: "Package already exists",
        description: "This package is already in the list.",
        variant: "destructive"
      });
      return;
    }
    
    setBranch({
      ...branch,
      package: [...branch.package, newPackage.trim()],
      configuration: {
        ...branch.configuration!,
        package: [...(branch.configuration?.package || []), newPackage.trim()]
      }
    });
    
    setNewPackage('');
    setUnsavedChanges(true);
  };

  const handleRemovePackage = (packageName: string) => {
    if (!branch) return;
    
    setBranch({
      ...branch,
      package: branch.package.filter(pkg => pkg !== packageName),
      configuration: {
        ...branch.configuration!,
        package: (branch.configuration?.package || []).filter(pkg => pkg !== packageName)
      }
    });
    setUnsavedChanges(true);
  };

  const clearAllOptions = () => {
    if (!branch) return;
    
    const clearedFeatures = Object.keys(branch.configuration!.features).reduce(
      (acc, feature) => ({ ...acc, [feature]: false }),
      {}
    );
    
    setBranch({
      ...branch,
      configuration: {
        ...branch.configuration!,
        features: clearedFeatures as Record<string, boolean>
      }
    });
    
    setSelectedOptions([]);
    setUnsavedChanges(true);
  };

  const handleSaveConfiguration = async () => {
    if (!branch) return;
    
    try {
      const { error } = await supabase
        .from('branches')
        .update({
          user_types: branch.configuration?.userTypes,
          features: branch.configuration?.features,
          package: branch.configuration?.package
        })
        .eq('id', branch.id);

      if (error) {
        throw error;
      }
      
      setUnsavedChanges(false);
      setSaveDialogOpen(false);
      
      toast({
        title: "Configuration Saved",
        description: "Branch configuration has been updated successfully."
      });
    } catch (error) {
      console.error('Error updating branch configuration:', error);
      toast({
        title: "Error",
        description: "Failed to update configuration",
        variant: "destructive"
      });
    }
  };

  const promptSave = () => {
    if (unsavedChanges) {
      setSaveDialogOpen(true);
    } else {
      navigate('/branches');
    }
  };

  const getFilteredOptions = () => {
    if (!branch) return [];
    
    const searchTerm = optionSearch.toLowerCase();
    return Object.entries(featureLabels)
      .filter(([key, label]) => 
        searchTerm === '' || 
        key.toLowerCase().includes(searchTerm) || 
        label.toLowerCase().includes(searchTerm)
      );
  };

  const getFilteredPackages = () => {
    if (!branch) return [];
    
    const searchTerm = packageSearch.toLowerCase();
    return (branch.configuration?.package || branch.package)
      .filter(pkg => searchTerm === '' || pkg.toLowerCase().includes(searchTerm)) || [];
  };

  if (loading) {
    return (
      <Layout>
        <div className="container px-4 py-6 max-w-7xl mx-auto">
          <div className="flex justify-center items-center h-[60vh]">
            <div className="animate-pulse">Loading configuration...</div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!branch) {
    return (
      <Layout>
        <div className="container px-4 py-6 max-w-7xl mx-auto">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-10">
                <h2 className="text-xl font-semibold mb-2">Branch Not Found</h2>
                <p className="text-muted-foreground mb-6">
                  The branch you're looking for doesn't exist or has been removed.
                </p>
                <Button onClick={() => navigate('/branches')}>
                  Go Back to Branches
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container px-4 py-6 max-w-7xl mx-auto">
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={promptSave} className="mr-4">
            <ChevronLeft size={16} className="mr-1" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Branch Configuration</h1>
            <p className="text-muted-foreground">
              {branch?.name} - {branch?.status === 'active' ? 'Active' : 'Inactive'}
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Configuration Settings</CardTitle>
            <CardDescription>
              Manage user access levels, features, and packages for this branch.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <h3 className="text-lg font-medium mb-2">Branch Information</h3>
                <p className="text-sm text-muted-foreground mb-1">
                  Name: <span className="font-medium">{branch.name}</span>
                </p>
                <p className="text-sm text-muted-foreground mb-1">
                  Client: <span className="font-medium">{branch.client_name || 'N/A'}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  Status: <span className="font-medium">{branch.status}</span>
                </p>
              </div>
              <div>
                <h3 className="text-lg font-medium mb-2">Search Options</h3>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search customization options..."
                    className="pl-8"
                    value={optionSearch}
                    onChange={(e) => setOptionSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-muted/30 p-4 rounded-lg border">
                <h3 className="text-lg font-medium mb-4">User Types</h3>
                <div className="space-y-4">
                  {branch && branch.configuration && (Object.keys(userRoleLabels) as Array<Exclude<UserRole, 'super_admin'>>).map((role) => (
                    <div key={role} className="p-3 bg-background border rounded-md hover:shadow-sm transition-shadow">
                      <h4 className="font-medium mb-2">{userRoleLabels[role]}</h4>
                      <div className="flex space-x-3">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input 
                            type="radio" 
                            name={`access-${role}`}
                            checked={branch.configuration?.userTypes[role] === 'full'}
                            onChange={() => handleUserTypeChange(role, 'full')}
                            className="rounded"
                          />
                          <span>Full Access</span>
                        </label>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input 
                            type="radio"
                            name={`access-${role}`}
                            checked={branch.configuration?.userTypes[role] === 'custom'}
                            onChange={() => handleUserTypeChange(role, 'custom')}
                            className="rounded"
                          />
                          <span>Required Access</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="bg-muted/30 p-4 rounded-lg border">
                <h3 className="text-lg font-medium mb-4">Customization Options</h3>
                <div className="mb-3 flex justify-between items-center">
                  <span className="text-sm">Selected: <span className="text-primary font-medium">{selectedOptions.length}</span></span>
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={clearAllOptions}>
                    Clear All
                  </Button>
                </div>
                <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                  {getFilteredOptions().map(([key, label]) => (
                    <div key={key} className="p-3 bg-background border rounded-md hover:shadow-sm transition-shadow grid grid-cols-2 items-center">
                      <label className="flex items-start space-x-2 cursor-pointer">
                        <input 
                          type="checkbox"
                          className="mt-1 rounded"
                          checked={branch.configuration?.features[key] || false}
                          onChange={() => handleFeatureToggle(key)}
                        />
                        <span>{label}</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer justify-end">
                        <input type="checkbox" className="rounded" />
                        <span className="text-sm">readonly</span>
                      </label>
                    </div>
                  ))}
                  {getFilteredOptions().length === 0 && (
                    <div className="text-center p-4 text-muted-foreground">
                      No options match your search
                    </div>
                  )}
                </div>
              </div>
              
              <div className="bg-muted/30 p-4 rounded-lg border">
                <h3 className="text-lg font-medium mb-4">Configuration Preview</h3>
                <div className="bg-background border p-4 rounded-md h-[50vh] overflow-y-auto">
                  <div className="space-y-4">
                    <div className="border-b pb-2">
                      <h4 className="font-medium text-sm">Selected Branch</h4>
                      <p className="text-muted-foreground">{branch.name}</p>
                    </div>
                    <div className="border-b pb-2">
                      <h4 className="font-medium text-sm">User Types</h4>
                      <div className="space-y-1 mt-1">
                        {(Object.keys(userRoleLabels) as Array<Exclude<UserRole, 'super_admin'>>).map((role) => (
                          <p key={role} className="text-muted-foreground text-sm">
                            {userRoleLabels[role]}: <span className="font-medium">{branch.configuration?.userTypes[role] === 'full' ? 'Full Access' : 'Custom Access'}</span>
                          </p>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">Selected Options</h4>
                      <ul className="text-muted-foreground list-disc pl-5 mt-2 space-y-1">
                        {selectedOptions.map(option => (
                          <li key={option} className="text-sm">{featureLabels[option] || option}</li>
                        ))}
                        {selectedOptions.length === 0 && <li className="text-sm italic">No options selected</li>}
                      </ul>
                    </div>
                  </div>
                </div>
                <Button className="w-full mt-4">
                  Create Package
                </Button>
              </div>
              
              <div className="bg-muted/30 p-4 rounded-lg border">
                <h3 className="text-lg font-medium mb-4">Package History</h3>
                <div className="mb-3">
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search packages..."
                      className="pl-8"
                      value={packageSearch}
                      onChange={(e) => setPackageSearch(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex gap-2 mb-3">
                  <Input
                    placeholder="New package name"
                    value={newPackage}
                    onChange={(e) => setNewPackage(e.target.value)}
                    className="flex-1"
                  />
                  <Button 
                    onClick={handleAddPackage}
                    disabled={!newPackage.trim()}
                    size="sm"
                    className="whitespace-nowrap"
                  >
                    <Plus size={16} className="mr-1" />
                    Add
                  </Button>
                </div>
                <div className="space-y-2 max-h-[45vh] overflow-y-auto pr-1">
                  {getFilteredPackages().map((pkg) => (
                    <div key={pkg} className="p-3 bg-background border rounded-md hover:shadow-sm transition-shadow flex justify-between items-center">
                      <span>{pkg}</span>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleRemovePackage(pkg)}
                        className="h-7 w-7 p-0"
                      >
                        <Trash2 size={16} className="text-destructive" />
                      </Button>
                    </div>
                  ))}
                  {branch.configuration?.package.length === 0 && (
                    <div className="text-center p-4 text-muted-foreground">
                      No packages defined
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between border-t pt-6">
            <Button variant="outline" onClick={promptSave}>
              Cancel
            </Button>
            <Button 
              onClick={() => setSaveDialogOpen(true)}
              disabled={!unsavedChanges}
              className="bg-green-600 hover:bg-green-700"
            >
              <Save size={16} className="mr-2" />
              Save Configuration
            </Button>
          </CardFooter>
        </Card>
      </div>

      <AlertDialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Save Changes</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to save these configuration changes?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSaveDialogOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSaveConfiguration}>Save</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
};

export default ConfigurationPage;
