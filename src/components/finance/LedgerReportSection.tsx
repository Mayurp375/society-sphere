import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import SocietyLedgerReport from './SocietyLedgerReport';
import FlatOwnerLedgerReport from './FlatOwnerLedgerReport';
import VendorLedgerReport from './VendorLedgerReport';
import { supabase } from '@/integrations/supabase/client';

const LedgerReportSection = () => {
  const { user } = useAuth();
  const [reportType, setReportType] = useState<'society' | 'flatowner' | 'vendor'>('society');
  const [date, setDate] = useState<DateRange | undefined>({
    from: new Date(new Date().getFullYear(), 0, 1), // January 1st of current year
    to: new Date(),
  });
  const [selectedSocietyId, setSelectedSocietyId] = useState<string>('');
  const [selectedFlatNumber, setSelectedFlatNumber] = useState<string>('');
  const [selectedVendorName, setSelectedVendorName] = useState<string>('');
  const [societies, setSocieties] = useState<any[]>([]);
  const [flatNumbers, setFlatNumbers] = useState<string[]>([]);
  const [vendorNames, setVendorNames] = useState<string[]>([]);
  const [refreshKey, setRefreshKey] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  // Fetch societies when component mounts
  React.useEffect(() => {
    const fetchSocieties = async () => {
      try {
        let query = supabase.from('societies').select('*');

        if (user) {
          if (
            user.role === 'MEMBER' ||
            user.role === 'COMMITTEE' ||
            user.role === 'SCT'
          ) {
            if (user.societyId) {
              query = query.eq('id', user.societyId);
            } else {
              console.warn('User has member-type role but no societyId');
              setSocieties([]);
              return;
            }
          } else if (user.role === 'MANAGER') {
            query = query.eq('manager_id', user.id);
          } else if (user.role === 'ADMIN' && user.branchId) {
            query = query.eq('branch_id', user.branchId);
          }
        }

        query = query.eq('status', 'active');

        const { data, error } = await query.order('name');

        if (error) throw error;

        setSocieties(data || []);
        if (data && data.length > 0) {
          setSelectedSocietyId(data[0].id);
        }
      } catch (error) {
        console.error('Error fetching societies:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load societies",
        });
      }
    };

    fetchSocieties();
  }, [user]);

  // Fetch flat numbers when society changes
  React.useEffect(() => {
    if (!selectedSocietyId) return;
    
    const fetchFlatNumbers = async () => {
      try {
        const { data, error } = await supabase
          .from('society_members')
          .select('flat_number')
          .eq('society_id', selectedSocietyId)
          .order('flat_number');
          
        if (error) throw error;
        
        const uniqueFlatNumbers = [...new Set(data?.map(item => item.flat_number))];
        setFlatNumbers(uniqueFlatNumbers);
        if (uniqueFlatNumbers.length > 0) {
          setSelectedFlatNumber(uniqueFlatNumbers[0]);
        }
      } catch (error) {
        console.error('Error fetching flat numbers:', error);
      }
    };
    
    // Fetch vendor names from transactions with category 'society_expense'
    const fetchVendorNames = async () => {
      try {
        const { data, error } = await supabase
          .from('transactions')
          .select('metadata')
          .eq('society_id', selectedSocietyId)
          .eq('category', 'society_expense')
          .not('metadata', 'is', null);
          
        if (error) throw error;
        
        // Extract vendor names from metadata with proper type checking
        const vendors = data
          ?.map(item => {
            // Check if metadata is an object and has vendor_name property
            if (item.metadata && 
                typeof item.metadata === 'object' && 
                'vendor_name' in item.metadata) {
              return item.metadata.vendor_name as string;
            }
            return null;
          })
          .filter(Boolean) as string[];
          
        const uniqueVendors = [...new Set(vendors)];
        setVendorNames(uniqueVendors);
        if (uniqueVendors.length > 0) {
          setSelectedVendorName(uniqueVendors[0]);
        }
      } catch (error) {
        console.error('Error fetching vendor names:', error);
      }
    };
    
    fetchFlatNumbers();
    fetchVendorNames();
  }, [selectedSocietyId]);

  const handleGenerateReport = () => {
    if (!selectedSocietyId || !date?.from || !date?.to) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please select all required fields",
      });
      return;
    }

    if (reportType === 'flatowner' && !selectedFlatNumber) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please select a flat number",
      });
      return;
    }

    if (reportType === 'vendor' && !selectedVendorName) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please select a vendor",
      });
      return;
    }

    setLoading(true);
    // Trigger refresh of reports by incrementing the key
    setRefreshKey(prev => prev + 1);
    setTimeout(() => setLoading(false), 500);
  };

  return (
    <Card className="p-6">
      <h3 className="font-medium mb-4">Ledger Reports</h3>
      
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Report Type</label>
            <Tabs value={reportType} onValueChange={(value) => setReportType(value as any)}>
              <TabsList className="grid grid-cols-3 mb-2">
                <TabsTrigger value="society">Society</TabsTrigger>
                <TabsTrigger value="flatowner">Flat Owner</TabsTrigger>
                <TabsTrigger value="vendor">Vendor</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          
          <div>
            <label className="text-sm font-medium mb-1 block">Date Range</label>
            <div className="flex flex-col space-y-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    id="date"
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date?.from ? (
                      date.to ? (
                        <>
                          {format(date.from, "LLL dd, y")} - {format(date.to, "LLL dd, y")}
                        </>
                      ) : (
                        format(date.from, "LLL dd, y")
                      )
                    ) : (
                      <span>Pick a date range</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={date?.from}
                    selected={date}
                    onSelect={setDate}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Society</label>
            <Select value={selectedSocietyId} onValueChange={setSelectedSocietyId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a society" />
              </SelectTrigger>
              <SelectContent>
                {societies.map(society => (
                  <SelectItem key={society.id} value={society.id}>{society.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {reportType === 'flatowner' && (
            <div>
              <label className="text-sm font-medium mb-1 block">Flat Number</label>
              <Select value={selectedFlatNumber} onValueChange={setSelectedFlatNumber}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a flat number" />
                </SelectTrigger>
                <SelectContent>
                  {flatNumbers.map(flatNumber => (
                    <SelectItem key={flatNumber} value={flatNumber}>{flatNumber}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          
          {reportType === 'vendor' && (
            <div>
              <label className="text-sm font-medium mb-1 block">Vendor</label>
              <Select value={selectedVendorName} onValueChange={setSelectedVendorName}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a vendor" />
                </SelectTrigger>
                <SelectContent>
                  {vendorNames.map(vendor => (
                    <SelectItem key={vendor} value={vendor}>{vendor}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        
        <div className="flex justify-end">
          <Button 
            onClick={handleGenerateReport} 
            disabled={loading}
            className="min-w-32"
          >
            {loading ? "Generating..." : "Generate Report"}
          </Button>
        </div>
      </div>
      
      <div className="mt-8">
        <Tabs value={reportType} onValueChange={(value) => setReportType(value as any)}>
          <TabsContent value="society" className="mt-0">
            {selectedSocietyId && date?.from && date?.to && (
              <SocietyLedgerReport 
                societyId={selectedSocietyId} 
                startDate={format(date.from, 'yyyy-MM-dd')} 
                endDate={format(date.to, 'yyyy-MM-dd')}
                refreshKey={refreshKey}
              />
            )}
          </TabsContent>
          
          <TabsContent value="flatowner" className="mt-0">
            {selectedSocietyId && selectedFlatNumber && date?.from && date?.to && (
              <FlatOwnerLedgerReport 
                societyId={selectedSocietyId}
                flatNumber={selectedFlatNumber}
                startDate={format(date.from, 'yyyy-MM-dd')}
                endDate={format(date.to, 'yyyy-MM-dd')}
                refreshKey={refreshKey}
              />
            )}
          </TabsContent>
          
          <TabsContent value="vendor" className="mt-0">
            {selectedSocietyId && selectedVendorName && date?.from && date?.to && (
              <VendorLedgerReport
                societyId={selectedSocietyId}
                vendorName={selectedVendorName}
                startDate={format(date.from, 'yyyy-MM-dd')}
                endDate={format(date.to, 'yyyy-MM-dd')}
                refreshKey={refreshKey}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Card>
  );
};

export default LedgerReportSection;
