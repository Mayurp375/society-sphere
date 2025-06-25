import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Calendar, DollarSign, FileText, Building2, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import AdvertisementCarousel from '@/components/advertisement/AdvertisementCarousel';
import AdPreviewSection from '@/components/advertisement/AdPreviewSection';
import VendorBillingSection from '@/components/advertisement/VendorBillingSection';
import PageLayout from '@/components/layout/PageLayout';

interface Advertisement {
  id: string;
  society_id: string;
  title: string;
  description: string;
  target_audience: string;
  start_date: string;
  end_date: string;
  location?: string;
  website_url?: string;
  image_url?: string;
  status: string;
  created_by: string;
  created_at?: string;
  updated_at?: string;
}

interface VendorBill {
  id: string;
  society_id: string;
  advertisement_id?: string;
  vendor_name: string;
  ad_title: string;
  description: string;
  amount: number;
  due_date: string;
  status: string;
  created_by: string;
  created_at?: string;
  updated_at?: string;
}

const AdvertisementPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('advertisements');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isBillingDialogOpen, setIsBillingDialogOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);
  const [editingBill, setEditingBill] = useState<VendorBill | null>(null);
  const [selectedAd, setSelectedAd] = useState<Advertisement | null>(null);
  const [isAdPreviewOpen, setIsAdPreviewOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([]);
  const [vendorBills, setVendorBills] = useState<VendorBill[]>([]);

  const isManager = user?.role === UserRole.MANAGER;
  const isAdmin = user?.role === UserRole.ADMIN;
  const canManage = isManager || isAdmin;

  useEffect(() => {
    if (user?.societyId) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    if (!user?.societyId) return;

    setIsLoading(true);
    try {
      await Promise.all([
        fetchAdvertisements(),
        fetchVendorBills()
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to fetch advertisement data');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAdvertisements = async () => {
    if (!user?.societyId) return;

    try {
      const { data, error } = await supabase
        .from('advertisements')
        .select('*')
        .eq('society_id', user.societyId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform data to match our interface
      const transformedAds = (data || []).map(ad => ({
        ...ad,
        target_audience: ad.target_audience || 'all',
        status: ad.status || 'active'
      })) as Advertisement[];

      setAdvertisements(transformedAds);
    } catch (error) {
      console.error('Error fetching advertisements:', error);
      toast.error('Failed to fetch advertisements');
    }
  };

  const fetchVendorBills = async () => {
    if (!user?.societyId) return;

    try {
      const { data, error } = await supabase
        .from('vendor_bills')
        .select('*')
        .eq('society_id', user.societyId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform data to match our interface
      const transformedBills = (data || []).map(bill => ({
        ...bill,
        status: bill.status || 'pending'
      })) as VendorBill[];

      setVendorBills(transformedBills);
    } catch (error) {
      console.error('Error fetching vendor bills:', error);
      toast.error('Failed to fetch vendor bills');
    }
  };

  const handleCreateAd = () => {
    setEditingAd(null);
    setIsDialogOpen(true);
  };

  const handleEditAd = (ad: Advertisement) => {
    setEditingAd(ad);
    setIsDialogOpen(true);
  };

  const handleCreateBill = () => {
    setEditingBill(null);
    setIsBillingDialogOpen(true);
  };

  const handleEditBill = (bill: VendorBill) => {
    setEditingBill(bill);
    setIsBillingDialogOpen(true);
  };

  const handleDeleteAd = async (adId: string) => {
    if (!adId) return;
    const confirmed = window.confirm('Are you sure you want to delete this advertisement?');
    if (!confirmed) return;
    try {
      await supabase.from('advertisements').delete().eq('id', adId);
      fetchAdvertisements();
    } catch (error) {
      alert('Failed to delete advertisement.');
      console.error(error);
    }
  };

  const handleDeleteBill = async (billId: string) => {
    if (!billId) return;
    const confirmed = window.confirm('Are you sure you want to delete this bill?');
    if (!confirmed) return;
    try {
      await supabase.from('vendor_bills').delete().eq('id', billId);
      fetchVendorBills();
    } catch (error) {
      alert('Failed to delete bill.');
      console.error(error);
    }
  };

  const showAdPreview = (ad: Advertisement) => {
    setSelectedAd(ad);
    setIsAdPreviewOpen(true);
  };

  const tabs = [
    { id: 'advertisements', label: 'Advertisements', icon: TrendingUp },
    { id: 'vendor-bills', label: 'Vendor Bills', icon: DollarSign },
  ];

  return (
    <PageLayout title="Advertisement Management" icon={<Building2 className="h-6 w-6" />}>
      <div className="space-y-6">
        {/* Tab Navigation */}
        <div className="flex space-x-1 bg-muted p-1 rounded-lg w-fit">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Action Buttons */}
        {canManage && (
          <div className="flex gap-2 flex-wrap">
            {activeTab === 'advertisements' && (
              <Button onClick={handleCreateAd}>
                <Plus className="h-4 w-4 mr-2" />
                Create Advertisement
              </Button>
            )}
            {activeTab === 'vendor-bills' && (
              <Button onClick={handleCreateBill}>
                <Plus className="h-4 w-4 mr-2" />
                Create Vendor Bill
              </Button>
            )}
          </div>
        )}

        {/* Content based on active tab */}
        {activeTab === 'advertisements' && (
          <>
            <AdvertisementCarousel advertisements={advertisements} />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {advertisements.map((ad) => (
                <Card key={ad.id} className="bg-white shadow-md rounded-lg overflow-hidden">
                  <CardHeader className="p-4">
                    <CardTitle className="text-lg font-semibold">{ad.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <p className="text-sm text-gray-600">{ad.description}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div>
                        <Badge variant="secondary">
                          {format(new Date(ad.start_date), 'dd MMM yyyy')} - {format(new Date(ad.end_date), 'dd MMM yyyy')}
                        </Badge>
                        <Badge variant="outline" className="ml-2">{ad.target_audience}</Badge>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={() => showAdPreview(ad)}>
                          Preview
                        </Button>
                        {canManage && (
                          <>
                            <Button variant="secondary" size="sm" onClick={() => handleEditAd(ad)}>
                              Edit
                            </Button>
                            <Button variant="destructive" size="sm" onClick={() => handleDeleteAd(ad.id)}>
                              Delete
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}

        {activeTab === 'vendor-bills' && (
          <VendorBillingSection
            bills={vendorBills}
            onEdit={handleEditBill}
            onDelete={handleDeleteBill}
            onRefresh={fetchVendorBills}
            canManage={canManage}
          />
        )}

        {/* Dialogs */}
        {canManage && (
          <>
            <AdPreviewSection
              isOpen={isAdPreviewOpen}
              onClose={() => setIsAdPreviewOpen(false)}
              advertisement={selectedAd}
            />
          </>
        )}
      </div>
    </PageLayout>
  );
};

export default AdvertisementPage;
