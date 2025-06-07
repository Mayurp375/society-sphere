
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Plus, Upload, X } from 'lucide-react';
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

interface Advertisement {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  targetAudience: 'all' | 'members' | 'managers' | 'committee';
  status: 'active' | 'inactive' | 'expired';
  startDate: string;
  endDate: string;
  location?: string;
  expiresAt: string;
  vendor?: string;
  cost?: number;
}

interface CreateAdDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (adData: Omit<Advertisement, 'id' | 'createdAt'>) => void;
  editingAd: Advertisement | null;
}

export const CreateAdDialog: React.FC<CreateAdDialogProps> = ({
  isOpen,
  onOpenChange,
  onSubmit,
  editingAd
}) => {
  const [formData, setFormData] = useState<{
    title: string;
    description: string;
    imageUrl: string;
    targetAudience: 'all' | 'members' | 'managers' | 'committee';
    status: 'active' | 'inactive';
    startDate: string;
    endDate: string;
    expiresAt: string;
    location: string;
    vendor: string;
    cost: string;
  }>({
    title: '',
    description: '',
    imageUrl: '',
    targetAudience: 'all',
    status: 'active',
    startDate: '',
    endDate: '',
    expiresAt: '',
    location: '',
    vendor: '',
    cost: ''
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  useEffect(() => {
    if (editingAd) {
      setFormData({
        title: editingAd.title,
        description: editingAd.description,
        imageUrl: editingAd.imageUrl || '',
        targetAudience: editingAd.targetAudience,
        status: editingAd.status === 'expired' ? 'active' : editingAd.status,
        startDate: editingAd.startDate,
        endDate: editingAd.endDate,
        expiresAt: editingAd.expiresAt.split('T')[0], // Convert to date format
        location: editingAd.location || '',
        vendor: editingAd.vendor || '',
        cost: editingAd.cost?.toString() || ''
      });
      setImagePreview(editingAd.imageUrl || '');
    } else {
      // Reset form for new ad
      setFormData({
        title: '',
        description: '',
        imageUrl: '',
        targetAudience: 'all',
        status: 'active',
        startDate: '',
        endDate: '',
        expiresAt: '',
        location: '',
        vendor: '',
        cost: ''
      });
      setImagePreview('');
      setImageFile(null);
    }
  }, [editingAd, isOpen]);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setImagePreview(result);
        setFormData({ ...formData, imageUrl: result });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview('');
    setFormData({ ...formData, imageUrl: '' });
  };

  const handleSubmit = () => {
    // Convert expiresAt to full timestamp
    const expiresAtTimestamp = formData.expiresAt 
      ? `${formData.expiresAt}T23:59:59Z`
      : `${formData.endDate}T23:59:59Z`;

    const adData = {
      ...formData,
      expiresAt: expiresAtTimestamp,
      cost: formData.cost ? parseFloat(formData.cost) : undefined
    };

    onSubmit(adData);
    
    // Reset form
    setFormData({
      title: '',
      description: '',
      imageUrl: '',
      targetAudience: 'all',
      status: 'active',
      startDate: '',
      endDate: '',
      expiresAt: '',
      location: '',
      vendor: '',
      cost: ''
    });
    setImagePreview('');
    setImageFile(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Create Advertisement
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingAd ? 'Edit Advertisement' : 'Create New Advertisement'}
          </DialogTitle>
          <DialogDescription>
            {editingAd 
              ? 'Update the advertisement details'
              : 'Add a new advertisement for society members'
            }
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Image Upload Section */}
          <div>
            <Label>Advertisement Image</Label>
            <div className="mt-2">
              {imagePreview ? (
                <div className="relative">
                  <img 
                    src={imagePreview} 
                    alt="Preview"
                    className="w-full h-48 object-cover rounded-lg border"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={removeImage}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6">
                  <div className="text-center">
                    <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                    <Label htmlFor="image-upload" className="cursor-pointer">
                      <span className="text-sm text-muted-foreground">
                        Click to upload image or drag and drop
                      </span>
                    </Label>
                    <Input
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            <div>
              <Label htmlFor="expiresAt">Expiry Date</Label>
              <Input
                id="expiresAt"
                type="date"
                value={formData.expiresAt}
                onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                placeholder="When should this ad expire?"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="location">Location (Optional)</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Event location"
              />
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select 
                value={formData.status} 
                onValueChange={(value: 'active' | 'inactive') => 
                  setFormData({ ...formData, status: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="vendor">Vendor (Optional)</Label>
              <Input
                id="vendor"
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                placeholder="Vendor name"
              />
            </div>
            <div>
              <Label htmlFor="cost">Cost (Optional)</Label>
              <Input
                id="cost"
                type="number"
                value={formData.cost}
                onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                placeholder="0.00"
              />
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              {editingAd ? 'Update Advertisement' : 'Create Advertisement'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
