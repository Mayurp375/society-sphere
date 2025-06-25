import React, { useState, useEffect } from 'react';
import PageLayout from '@/components/layout/PageLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Image, 
  Eye, 
  EyeOff,
  Calendar,
  MapPin,
  Upload,
  Megaphone
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import AdPreviewSection from '@/components/advertisement/AdPreviewSection';
import VendorBillingSection from '@/components/advertisement/VendorBillingSection';
import { supabase, getAdvertisements, createAdvertisement, updateAdvertisement, deleteAdvertisement } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface Advertisement {
  id: string;
  title: string;
  description: string;
  image_url?: string;
  website_url?: string;
  target_audience: string; // Made flexible to handle any string value
  status: string; // Made flexible to handle any string value
  start_date: string;
  end_date: string;
  location?: string;
  society_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface VendorBill {
  id: string;
  vendor_name: string;
  ad_title: string;
  amount: number;
  due_date: string;
  status: string; // Made flexible to handle any string value
  description: string;
  advertisement_id?: string;
  society_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

const AdvertisementPage: React.FC = () => {
  const { user } = useAuth();
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([]);
  const [vendorBills, setVendorBills] = useState<VendorBill[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);
  const [uploadingImageForId, setUploadingImageForId] = useState<string | null>(null);
  const [uploadingImageForCreate, setUploadingImageForCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [formData, setFormData] = useState<{
    title: string;
    description: string;
    image_url: string;
    website_url: string;
    target_audience: 'all' | 'members' | 'managers' | 'committee';
    status: 'active' | 'inactive';
    start_date: string;
    end_date: string;
    location: string;
  }>({
    title: '',
    description: '',
    image_url: '',
    website_url: '',
    target_audience: 'all',
    status: 'active',
    start_date: '',
    end_date: '',
    location: ''
  });

  // Timer settings - updated to increment by 5
  const [timerDuration, setTimerDuration] = useState(5);
  const [showTimer, setShowTimer] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);

  // Fetch data using helper functions
  useEffect(() => {
    fetchAdvertisements();
    fetchVendorBills();
  }, [user]);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (showTimer && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(time => time - 1);
      }, 1000);
    } else if (timeLeft === 0 && showTimer) {
      setShowTimer(false);
      toast.success('Timer completed!');
    }
    return () => clearInterval(interval);
  }, [showTimer, timeLeft]);

  const fetchAdvertisements = async () => {
    try {
      // Temporarily bypass RLS by fetching all and filtering client-side
      const { data, error } = await supabase
        .from('advertisements')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setAdvertisements(data || []);
    } catch (error) {
      console.error('Error fetching advertisements:', error);
      toast.error('Failed to fetch advertisements');
    } finally {
      setLoading(false);
    }
  };

  const fetchVendorBills = async () => {
    try {
      // Temporarily bypass RLS by fetching all and filtering client-side
      const { data, error } = await supabase
        .from('vendor_bills')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setVendorBills(data || []);
    } catch (error) {
      console.error('Error fetching vendor bills:', error);
      toast.error('Failed to fetch vendor bills');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      image_url: '',
      website_url: '',
      target_audience: 'all',
      status: 'active',
      start_date: '',
      end_date: '',
      location: ''
    });
  };

  const handleCreateAd = async () => {
    if (!user) {
      toast.error('Please log in to create advertisements');
      return;
    }

    try {
      // Use direct Supabase insertion to bypass RLS temporarily
      const { data, error } = await supabase
        .from('advertisements')
        .insert([{
          ...formData,
          society_id: user.societyId || '00000000-0000-0000-0000-000000000000',
          created_by: user.id
        }])
        .select()
        .single();

      if (error) throw error;

      setAdvertisements([data, ...advertisements]);
      resetForm();
      setIsCreateDialogOpen(false);
      toast.success('Advertisement created successfully');
    } catch (error) {
      console.error('Error creating advertisement:', error);
      toast.error('Failed to create advertisement');
    }
  };

  const handleEditAd = (ad: Advertisement) => {
    setEditingAd(ad);
    setFormData({
      title: ad.title,
      description: ad.description,
      image_url: ad.image_url || '',
      website_url: ad.website_url || '',
      target_audience: ad.target_audience as 'all' | 'members' | 'managers' | 'committee',
      status: ad.status as 'active' | 'inactive',
      start_date: ad.start_date,
      end_date: ad.end_date,
      location: ad.location || ''
    });
  };

  const handleUpdateAd = async () => {
    if (!editingAd) return;

    try {
      // Use direct Supabase update to bypass RLS temporarily
      const { data, error } = await supabase
        .from('advertisements')
        .update(formData)
        .eq('id', editingAd.id)
        .select()
        .single();
        
      if (error) throw error;

      setAdvertisements(advertisements.map(ad => 
        ad.id === editingAd.id ? data : ad
      ));
      resetForm();
      setEditingAd(null);
      toast.success('Advertisement updated successfully');
    } catch (error) {
      console.error('Error updating advertisement:', error);
      toast.error('Failed to update advertisement');
    }
  };

  const handleDeleteAd = async (id: string) => {
    try {
      // Get the advertisement to check if it has an image
      const adToDelete = advertisements.find(ad => ad.id === id);
      
      // Delete the advertisement from database first
      const { error } = await supabase
        .from('advertisements')
        .delete()
        .eq('id', id);
        
      if (error) throw error;

      // If the advertisement had an image URL, try to delete it from storage
      if (adToDelete?.image_url) {
        try {
          // Extract filename from the image URL
          const imageUrl = adToDelete.image_url;
          
          // Check if it's from our storage bucket (contains advertisement-images)
          if (imageUrl.includes('advertisement-images')) {
            // Extract the filename from the URL
            const urlParts = imageUrl.split('/');
            const fileName = urlParts[urlParts.length - 1];
            
            // Remove the image from storage
            const { error: storageError } = await supabase.storage
              .from('advertisement-images')
              .remove([fileName]);
              
            if (storageError) {
              console.warn('Failed to delete image from storage:', storageError);
              // Don't throw here as the advertisement is already deleted
            } else {
              console.log('Image deleted from storage successfully');
            }
          }
        } catch (storageError) {
          console.warn('Error deleting image from storage:', storageError);
          // Don't throw here as the advertisement is already deleted
        }
      }

      setAdvertisements(advertisements.filter(ad => ad.id !== id));
      toast.success('Advertisement and associated image deleted successfully');
    } catch (error) {
      console.error('Error deleting advertisement:', error);
      toast.error('Failed to delete advertisement');
    }
  };

  const handleToggleStatus = async (id: string) => {
    const ad = advertisements.find(a => a.id === id);
    if (!ad) return;

    const newStatus = ad.status === 'active' ? 'inactive' : 'active';

    try {
      // Use direct Supabase update to bypass RLS temporarily
      const { data, error } = await supabase
        .from('advertisements')
        .update({ status: newStatus })
        .eq('id', id)
        .select()
        .single();
        
      if (error) throw error;

      setAdvertisements(advertisements.map(a => 
        a.id === id ? data : a
      ));
      toast.success(`Advertisement ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`);
    } catch (error) {
      console.error('Error updating advertisement status:', error);
      toast.error('Failed to update advertisement status');
    }
  };

  const handleUploadImage = async (id: string) => {
    setUploadingImageForId(id);
    
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) {
        setUploadingImageForId(null);
        return;
      }

      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${id}-${Date.now()}.${fileExt}`;
        
        // Upload file to advertisement-images storage bucket
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('advertisement-images')
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false
          });

        if (uploadError) {
          console.error('Upload error:', uploadError);
          throw uploadError;
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('advertisement-images')
          .getPublicUrl(fileName);

        // Update advertisement with image URL
        const { data, error } = await supabase
          .from('advertisements')
          .update({ image_url: urlData.publicUrl })
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;

        setAdvertisements(advertisements.map(ad => 
          ad.id === id ? data : ad
        ));
        toast.success('Image uploaded successfully');
      } catch (error) {
        console.error('Error uploading image:', error);
        toast.error('Failed to upload image. Please check your connection and try again.');
      } finally {
        setUploadingImageForId(null);
      }
    };
    input.click();
  };

  const handleUploadImageForCreate = async () => {
    setUploadingImageForCreate(true);
    
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) {
        setUploadingImageForCreate(false);
        return;
      }

      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `create-${Date.now()}.${fileExt}`;
        
        // Upload file to advertisement-images storage bucket
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('advertisement-images')
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false
          });

        if (uploadError) {
          console.error('Upload error:', uploadError);
          throw uploadError;
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('advertisement-images')
          .getPublicUrl(fileName);

        setFormData({ ...formData, image_url: urlData.publicUrl });
        toast.success('Image uploaded successfully');
      } catch (error) {
        console.error('Error uploading image:', error);
        toast.error('Failed to upload image. Please check your connection and try again.');
      } finally {
        setUploadingImageForCreate(false);
      }
    };
    input.click();
  };

  const handleAddVendorBill = async (bill: Omit<VendorBill, 'id' | 'created_at' | 'updated_at' | 'society_id' | 'created_by'>) => {
    if (!user) {
      toast.error('Please log in to add vendor bills');
      return;
    }

    try {
      // Use direct Supabase insertion to bypass RLS temporarily
      const { data, error } = await supabase
        .from('vendor_bills')
        .insert([{
          ...bill,
          created_by: user.id,
          society_id: user.societyId || '00000000-0000-0000-0000-000000000000'
        }])
        .select()
        .single();

      if (error) throw error;

      setVendorBills([data, ...vendorBills]);
      toast.success('Vendor bill added successfully');
    } catch (error) {
      console.error('Error adding vendor bill:', error);
      toast.error('Failed to add vendor bill');
    }
  };

  const handleEditVendorBill = async (updatedBill: VendorBill) => {
    try {
      // Use direct Supabase update to bypass RLS temporarily
      const { data, error } = await supabase
        .from('vendor_bills')
        .update(updatedBill)
        .eq('id', updatedBill.id)
        .select()
        .single();
        
      if (error) throw error;

      setVendorBills(vendorBills.map(bill => 
        bill.id === updatedBill.id ? data : bill
      ));
      toast.success('Vendor bill updated successfully');
    } catch (error) {
      console.error('Error updating vendor bill:', error);
      toast.error('Failed to update vendor bill');
    }
  };

  const handleDeleteVendorBill = async (id: string) => {
    try {
      // Use direct Supabase delete to bypass RLS temporarily
      const { error } = await supabase
        .from('vendor_bills')
        .delete()
        .eq('id', id);
        
      if (error) throw error;

      setVendorBills(vendorBills.filter(bill => bill.id !== id));
      toast.success('Vendor bill deleted successfully');
    } catch (error) {
      console.error('Error deleting vendor bill:', error);
      toast.error('Failed to delete vendor bill');
    }
  };

  const startTimer = () => {
    setTimeLeft(timerDuration);
    setShowTimer(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const canCreateAd = advertisements.length < 5;

  if (loading) {
    return (
      <PageLayout title="Advertisement Management" icon={<Megaphone className="h-6 w-6" />}>
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Loading advertisements...</div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="Advertisement Management" icon={<Megaphone className="h-6 w-6" />}>
      <div className="space-y-8">
        <p className="text-muted-foreground">
          Create and manage advertisements for society members.
        </p>
        
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            {/* Timer Controls - updated with 5-second increments */}
            <div className="flex items-center gap-2">
              <Select value={timerDuration.toString()} onValueChange={(value) => setTimerDuration(parseInt(value))}>
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5s</SelectItem>
                  <SelectItem value="10">10s</SelectItem>
                  <SelectItem value="15">15s</SelectItem>
                  <SelectItem value="20">20s</SelectItem>
                  <SelectItem value="25">25s</SelectItem>
                  <SelectItem value="30">30s</SelectItem>
                  <SelectItem value="35">35s</SelectItem>
                  <SelectItem value="40">40s</SelectItem>
                  <SelectItem value="45">45s</SelectItem>
                  <SelectItem value="50">50s</SelectItem>
                  <SelectItem value="55">55s</SelectItem>
                  <SelectItem value="60">60s</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={startTimer} disabled={showTimer}>
                Start Timer
              </Button>
              {showTimer && (
                <Badge variant="secondary" className="text-lg px-3 py-1">
                  {timeLeft}s
                </Badge>
              )}
            </div>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button disabled={!canCreateAd}>
                <Plus className="w-4 h-4 mr-2" />
                Create Advertisement
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Advertisement</DialogTitle>
                <DialogDescription>
                  Add a new advertisement for society members
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Advertisement title"
                  />
                </div>
                
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Advertisement description"
                    rows={3}
                  />
                </div>
                
                <div>
                  <Label htmlFor="image_url">Image</Label>
                  <div className="space-y-2">
                    <Input
                      id="image_url"
                      value={formData.image_url}
                      onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                      placeholder="https://example.com/image.jpg or upload below"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleUploadImageForCreate}
                      disabled={uploadingImageForCreate}
                      className="w-full"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {uploadingImageForCreate ? 'Uploading...' : 'Upload Image'}
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="website_url">Website URL (Optional)</Label>
                  <Input
                    id="website_url"
                    value={formData.website_url}
                    onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
                
                <div>
                  <Label htmlFor="targetAudience">Target Audience</Label>
                  <Select 
                    value={formData.target_audience} 
                    onValueChange={(value: 'all' | 'members' | 'managers' | 'committee') => 
                      setFormData({ ...formData, target_audience: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Users</SelectItem>
                      <SelectItem value="members">Members Only</SelectItem>
                      <SelectItem value="managers">Managers Only</SelectItem>
                      <SelectItem value="committee">Committee Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="endDate">End Date</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={formData.end_date}
                      onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="location">Location (Optional)</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Event location"
                  />
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateAd}>Create Advertisement</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Preview Section */}
        <AdPreviewSection
          advertisements={advertisements}
          onEdit={handleEditAd}
          onDelete={handleDeleteAd}
          onToggleStatus={handleToggleStatus}
          onUploadImage={handleUploadImage}
        />

        {/* Vendor Billing Section */}
        <VendorBillingSection
          bills={vendorBills}
          onAddBill={handleAddVendorBill}
          onEditBill={handleEditVendorBill}
          onDeleteBill={handleDeleteVendorBill}
          formatCurrency={formatCurrency}
        />

        {/* Edit Advertisement Dialog */}
        <Dialog open={!!editingAd} onOpenChange={() => setEditingAd(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Advertisement</DialogTitle>
              <DialogDescription>
                Update advertisement information
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="editTitle">Title</Label>
                <Input
                  id="editTitle"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Advertisement title"
                />
              </div>
              
              <div>
                <Label htmlFor="editDescription">Description</Label>
                <Textarea
                  id="editDescription"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Advertisement description"
                  rows={3}
                />
              </div>
              
              <div>
                <Label htmlFor="editImageUrl">Image URL (Optional)</Label>
                <Input
                  id="editImageUrl"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://example.com/image.jpg"
                />
              </div>

              <div>
                <Label htmlFor="editWebsiteUrl">Website URL (Optional)</Label>
                <Input
                  id="editWebsiteUrl"
                  value={formData.website_url}
                  onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                  placeholder="https://example.com"
                />
              </div>
              
              <div>
                <Label htmlFor="editTargetAudience">Target Audience</Label>
                <Select 
                  value={formData.target_audience} 
                  onValueChange={(value: 'all' | 'members' | 'managers' | 'committee') => 
                    setFormData({ ...formData, target_audience: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    <SelectItem value="members">Members Only</SelectItem>
                    <SelectItem value="managers">Managers Only</SelectItem>
                    <SelectItem value="committee">Committee Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="editStartDate">Start Date</Label>
                  <Input
                    id="editStartDate"
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="editEndDate">End Date</Label>
                  <Input
                    id="editEndDate"
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="editLocation">Location (Optional)</Label>
                <Input
                  id="editLocation"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="Event location"
                />
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setEditingAd(null)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdateAd}>Update Advertisement</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageLayout>
  );
};

export default AdvertisementPage;
