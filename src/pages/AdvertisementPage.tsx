
import React, { useState } from 'react';
import { Layout } from '@/components/layout/Layout';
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
  Upload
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

interface Advertisement {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  targetAudience: 'all' | 'members' | 'managers' | 'committee';
  status: 'active' | 'inactive';
  startDate: string;
  endDate: string;
  location?: string;
  createdAt: string;
}

interface VendorBill {
  id: string;
  vendorName: string;
  adTitle: string;
  amount: number;
  dueDate: string;
  status: 'pending' | 'paid' | 'overdue';
  description: string;
  createdAt: string;
}

const AdvertisementPage: React.FC = () => {
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([
    {
      id: '1',
      title: 'Community Garden Initiative',
      description: 'Join us in creating a beautiful community garden for all residents to enjoy.',
      imageUrl: 'https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=400',
      targetAudience: 'all',
      status: 'active',
      startDate: '2024-06-01',
      endDate: '2024-12-31',
      location: 'Community Center',
      createdAt: '2024-06-01T10:00:00Z'
    },
    {
      id: '2',
      title: 'Annual Society Meeting',
      description: 'Important annual meeting to discuss society matters and budget planning.',
      targetAudience: 'members',
      status: 'active',
      startDate: '2024-06-15',
      endDate: '2024-06-15',
      location: 'Main Hall',
      createdAt: '2024-06-01T10:00:00Z'
    }
  ]);

  const [vendorBills, setVendorBills] = useState<VendorBill[]>([
    {
      id: '1',
      vendorName: 'Creative Designs Co.',
      adTitle: 'Community Garden Initiative',
      amount: 500.00,
      dueDate: '2024-07-15',
      status: 'pending',
      description: 'Design and printing costs',
      createdAt: '2024-06-01T10:00:00Z'
    },
    {
      id: '2',
      vendorName: 'Digital Print Solutions',
      adTitle: 'Annual Society Meeting',
      amount: 250.00,
      dueDate: '2024-06-20',
      status: 'paid',
      description: 'Banner printing and setup',
      createdAt: '2024-06-01T10:00:00Z'
    }
  ]);

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);
  const [uploadingImageForId, setUploadingImageForId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState<{
    title: string;
    description: string;
    imageUrl: string;
    targetAudience: 'all' | 'members' | 'managers' | 'committee';
    status: 'active' | 'inactive';
    startDate: string;
    endDate: string;
    location: string;
  }>({
    title: '',
    description: '',
    imageUrl: '',
    targetAudience: 'all',
    status: 'active',
    startDate: '',
    endDate: '',
    location: ''
  });

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      imageUrl: '',
      targetAudience: 'all',
      status: 'active',
      startDate: '',
      endDate: '',
      location: ''
    });
  };

  const handleCreateAd = () => {
    const newAd: Advertisement = {
      id: Date.now().toString(),
      ...formData,
      createdAt: new Date().toISOString()
    };
    setAdvertisements([newAd, ...advertisements]);
    resetForm();
    setIsCreateDialogOpen(false);
  };

  const handleEditAd = (ad: Advertisement) => {
    setEditingAd(ad);
    setFormData({
      title: ad.title,
      description: ad.description,
      imageUrl: ad.imageUrl || '',
      targetAudience: ad.targetAudience,
      status: ad.status,
      startDate: ad.startDate,
      endDate: ad.endDate,
      location: ad.location || ''
    });
  };

  const handleUpdateAd = () => {
    if (editingAd) {
      setAdvertisements(advertisements.map(ad => 
        ad.id === editingAd.id 
          ? { ...editingAd, ...formData }
          : ad
      ));
      resetForm();
      setEditingAd(null);
    }
  };

  const handleDeleteAd = (id: string) => {
    setAdvertisements(advertisements.filter(ad => ad.id !== id));
  };

  const handleToggleStatus = (id: string) => {
    setAdvertisements(advertisements.map(ad => 
      ad.id === id 
        ? { ...ad, status: ad.status === 'active' ? 'inactive' : 'active' }
        : ad
    ));
  };

  const handleUploadImage = (id: string) => {
    setUploadingImageForId(id);
    // Create file input element
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        // In a real app, you would upload to a server and get back a URL
        const reader = new FileReader();
        reader.onload = (e) => {
          const imageUrl = e.target?.result as string;
          setAdvertisements(advertisements.map(ad => 
            ad.id === id 
              ? { ...ad, imageUrl }
              : ad
          ));
        };
        reader.readAsDataURL(file);
      }
      setUploadingImageForId(null);
    };
    input.click();
  };

  // Vendor billing handlers
  const handleAddVendorBill = (bill: Omit<VendorBill, 'id' | 'createdAt'>) => {
    const newBill: VendorBill = {
      id: Date.now().toString(),
      ...bill,
      createdAt: new Date().toISOString()
    };
    setVendorBills([newBill, ...vendorBills]);
  };

  const handleEditVendorBill = (updatedBill: VendorBill) => {
    setVendorBills(vendorBills.map(bill => 
      bill.id === updatedBill.id ? updatedBill : bill
    ));
  };

  const handleDeleteVendorBill = (id: string) => {
    setVendorBills(vendorBills.filter(bill => bill.id !== id));
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Advertisement Management</h1>
            <p className="text-muted-foreground">
              Create and manage advertisements for society members
            </p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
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
                  <Label htmlFor="imageUrl">Image URL (Optional)</Label>
                  <Input
                    id="imageUrl"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
                
                <div>
                  <Label htmlFor="targetAudience">Target Audience</Label>
                  <Select 
                    value={formData.targetAudience} 
                    onValueChange={(value: 'all' | 'members' | 'managers' | 'committee') => 
                      setFormData({ ...formData, targetAudience: value })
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
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="endDate">End Date</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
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
              {/* Same form fields as create dialog */}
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
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder="https://example.com/image.jpg"
                />
              </div>
              
              <div>
                <Label htmlFor="editTargetAudience">Target Audience</Label>
                <Select 
                  value={formData.targetAudience} 
                  onValueChange={(value: 'all' | 'members' | 'managers' | 'committee') => 
                    setFormData({ ...formData, targetAudience: value })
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
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="editEndDate">End Date</Label>
                  <Input
                    id="editEndDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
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
    </Layout>
  );
};

export default AdvertisementPage;
