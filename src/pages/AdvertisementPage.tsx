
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
  Upload, 
  Eye, 
  EyeOff,
  Calendar,
  MapPin,
  MoreHorizontal,
  Settings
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AdPreviewSection } from '@/components/advertisement/AdPreviewSection';
import { CreateAdDialog } from '@/components/advertisement/CreateAdDialog';
import { VendorBillingSection } from '@/components/advertisement/VendorBillingSection';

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
  createdAt: string;
  expiresAt: string;
  vendor?: string;
  cost?: number;
}

interface VendorBilling {
  id: string;
  vendorName: string;
  adTitle: string;
  amount: number;
  billingDate: string;
  dueDate: string;
  status: 'pending' | 'paid' | 'overdue';
  invoiceNumber: string;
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
      expiresAt: '2024-12-31T23:59:59Z',
      location: 'Community Center',
      createdAt: '2024-06-01T10:00:00Z',
      vendor: 'Green Spaces Ltd',
      cost: 5000
    },
    {
      id: '2',
      title: 'Annual Society Meeting',
      description: 'Important annual meeting to discuss society matters and budget planning.',
      targetAudience: 'members',
      status: 'active',
      startDate: '2024-06-15',
      endDate: '2024-06-15',
      expiresAt: '2024-06-15T23:59:59Z',
      location: 'Main Hall',
      createdAt: '2024-06-01T10:00:00Z'
    }
  ]);

  const [vendorBilling, setVendorBilling] = useState<VendorBilling[]>([
    {
      id: '1',
      vendorName: 'Green Spaces Ltd',
      adTitle: 'Community Garden Initiative',
      amount: 5000,
      billingDate: '2024-06-01',
      dueDate: '2024-06-30',
      status: 'paid',
      invoiceNumber: 'INV-001'
    },
    {
      id: '2',
      vendorName: 'Event Solutions',
      adTitle: 'Society Event Promotion',
      amount: 2500,
      billingDate: '2024-06-15',
      dueDate: '2024-07-15',
      status: 'pending',
      invoiceNumber: 'INV-002'
    }
  ]);

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);

  // Get active ads for preview (max 5)
  const activeAds = advertisements.filter(ad => ad.status === 'active').slice(0, 5);

  const handleCreateAd = (adData: Omit<Advertisement, 'id' | 'createdAt'>) => {
    const newAd: Advertisement = {
      ...adData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    };
    setAdvertisements([newAd, ...advertisements]);
    setIsCreateDialogOpen(false);
  };

  const handleEditAd = (adData: Omit<Advertisement, 'id' | 'createdAt'>) => {
    if (!editingAd) return;
    
    setAdvertisements(advertisements.map(ad => 
      ad.id === editingAd.id 
        ? { ...ad, ...adData }
        : ad
    ));
    setEditingAd(null);
  };

  const handleDeleteAd = (id: string) => {
    setAdvertisements(advertisements.filter(ad => ad.id !== id));
  };

  const toggleAdStatus = (id: string) => {
    setAdvertisements(advertisements.map(ad => 
      ad.id === id 
        ? { ...ad, status: ad.status === 'active' ? 'inactive' : 'active' }
        : ad
    ));
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      active: 'bg-green-100 text-green-800',
      inactive: 'bg-gray-100 text-gray-800',
      expired: 'bg-red-100 text-red-800'
    };
    return colors[status as keyof typeof colors] || colors.active;
  };

  const getTargetAudienceBadge = (audience: string) => {
    const colors = {
      all: 'bg-blue-100 text-blue-800',
      members: 'bg-green-100 text-green-800',
      managers: 'bg-purple-100 text-purple-800',
      committee: 'bg-orange-100 text-orange-800'
    };
    return colors[audience as keyof typeof colors] || colors.all;
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Advertisement Management</h1>
            <p className="text-muted-foreground">
              Create, manage and preview advertisements for society members
            </p>
          </div>
          
          <CreateAdDialog
            isOpen={isCreateDialogOpen}
            onOpenChange={setIsCreateDialogOpen}
            onSubmit={handleCreateAd}
            editingAd={null}
          />
        </div>

        {/* Preview Section */}
        <AdPreviewSection ads={activeAds} />

        {/* Advertisement Management Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Advertisements</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Advertisement</TableHead>
                  <TableHead>Target Audience</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Vendor/Cost</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {advertisements.map((ad) => (
                  <TableRow key={ad.id}>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        {ad.imageUrl && (
                          <img 
                            src={ad.imageUrl} 
                            alt={ad.title}
                            className="w-12 h-12 object-cover rounded"
                          />
                        )}
                        <div>
                          <div className="font-medium">{ad.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {ad.description.length > 50 
                              ? `${ad.description.substring(0, 50)}...` 
                              : ad.description
                            }
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getTargetAudienceBadge(ad.targetAudience)}>
                        {ad.targetAudience.charAt(0).toUpperCase() + ad.targetAudience.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusBadge(ad.status)}>
                        {ad.status === 'active' && <Eye className="w-3 h-3 mr-1" />}
                        {ad.status === 'inactive' && <EyeOff className="w-3 h-3 mr-1" />}
                        {ad.status.charAt(0).toUpperCase() + ad.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-1" />
                          {new Date(ad.startDate).toLocaleDateString()} - {new Date(ad.endDate).toLocaleDateString()}
                        </div>
                        <div className="text-muted-foreground">
                          Expires: {new Date(ad.expiresAt).toLocaleDateString()}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {ad.vendor && (
                        <div className="text-sm">
                          <div>{ad.vendor}</div>
                          {ad.cost && (
                            <div className="text-muted-foreground">₹{ad.cost}</div>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditingAd(ad)}>
                            <Edit className="w-4 h-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toggleAdStatus(ad.id)}>
                            {ad.status === 'active' ? (
                              <>
                                <EyeOff className="w-4 h-4 mr-2" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <Eye className="w-4 h-4 mr-2" />
                                Activate
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleDeleteAd(ad.id)}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Vendor Billing Section */}
        <VendorBillingSection 
          vendorBilling={vendorBilling}
          setVendorBilling={setVendorBilling}
        />

        {/* Edit Dialog */}
        {editingAd && (
          <CreateAdDialog
            isOpen={!!editingAd}
            onOpenChange={(open) => !open && setEditingAd(null)}
            onSubmit={handleEditAd}
            editingAd={editingAd}
          />
        )}
      </div>
    </Layout>
  );
};

export default AdvertisementPage;
