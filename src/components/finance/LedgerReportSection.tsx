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
import { addDays, isAfter, getYear, getMonth } from 'date-fns';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const LedgerReportSection = () => {
  const { user } = useAuth();
  const [reportType, setReportType] = useState<'society' | 'flatowner' | 'vendor'>('society');
  const [customRange, setCustomRange] = useState<{ from: Date | null; to: Date | null }>({
    from: new Date(new Date().getFullYear(), 0, 1),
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

  // Refs to child report components
  const societyReportRef = React.useRef<any>(null);
  const flatOwnerReportRef = React.useRef<any>(null);
  const vendorReportRef = React.useRef<any>(null);

  // Fetch societies when component mounts
  React.useEffect(() => {
    const fetchSocieties = async () => {
      try {
        let query = supabase.from('societies').select('*');

        if (user) {
          if (
            user.role === 'MEMBER' ||
            user.role === 'COMMITTEE' ||
            user.role === 'SCT' ||
            user.role === 'TENANT'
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
    if (!selectedSocietyId || !customRange.from || !customRange.to) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please select all required fields",
      });
      return;
    }

    if (isAfter(customRange.from, customRange.to)) {
      toast({
        variant: "destructive",
        title: "Invalid date range",
        description: "Start date cannot be after end date",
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
    setRefreshKey(prev => prev + 1);
    setTimeout(() => setLoading(false), 500);
  };

  // Helper to get current report data and meta
  const getReportDataAndMeta = async () => {
    if (reportType === 'society' && societyReportRef.current?.getReportData) {
      return societyReportRef.current.getReportData();
    }
    if (reportType === 'flatowner' && flatOwnerReportRef.current?.getReportData) {
      return flatOwnerReportRef.current.getReportData();
    }
    if (reportType === 'vendor' && vendorReportRef.current?.getReportData) {
      return vendorReportRef.current.getReportData();
    }
    return { data: [], meta: {} };
  };

  // Export PDF handler
  const handleExportReport = async () => {
    // Fetch meta info
    let society = societies.find(s => s.id === selectedSocietyId);
    let societyName = society?.name || '';
    let societyAddress = society?.address || '';
    let fromDate = customRange.from ? format(customRange.from, 'yyyy-MM-dd') : '';
    let toDate = customRange.to ? format(customRange.to, 'yyyy-MM-dd') : '';
    let reportDate = format(new Date(), 'yyyy-MM-dd HH:mm');
    let reportTitle = '';
    let extraInfo = '';

    if (reportType === 'society') {
      reportTitle = 'Society Ledger Report';
      extraInfo = '';
    } else if (reportType === 'flatowner') {
      reportTitle = 'Flat Owner Ledger Report';
      extraInfo = `Flat Number: ${selectedFlatNumber}`;
    } else if (reportType === 'vendor') {
      reportTitle = 'Vendor Ledger Report';
      extraInfo = `Vendor: ${selectedVendorName}`;
    }

    // Get ledger data and columns from child
    const { data, columns } = await getReportDataAndMeta();

    // PDF generation
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

    let y = 40;
    doc.setFontSize(16);
    doc.text(reportTitle, 40, y);
    y += 24;

    doc.setFontSize(11);
    doc.text(`Society Name: ${societyName}`, 40, y);
    doc.text(`From: ${fromDate}`, 300, y);
    doc.text(`To: ${toDate}`, 420, y);
    y += 18;

    if (extraInfo) {
      doc.text(extraInfo, 40, y);
      y += 18;
    }

    doc.text(`Society Address: ${societyAddress}`, 40, y);
    y += 18;
    doc.text(`Report Generated: ${reportDate}`, 40, y);
    y += 18;

    // Ledger Table
    autoTable(doc, {
      startY: y + 10,
      head: [columns.map(col => col.header)],
      body: data.map(row => columns.map(col => row[col.accessor])),
      styles: { fontSize: 9 },
      theme: 'grid',
      margin: { left: 40, right: 40 },
      headStyles: { fillColor: [41, 128, 185] },
    });

    doc.save(`${reportTitle.replace(/\s/g, '_')}_${fromDate}_to_${toDate}.pdf`);
  };

  return (
    <Card className="p-6">
      <h3 className="font-medium mb-4">Ledger Reports</h3>
      
      <div className="space-y-4">
        {/* Row 1: Report Type, From, To */}
        <div className="flex flex-col md:flex-row md:items-end md:space-x-4 space-y-4 md:space-y-0">
          {/* Report Type */}
          <div className="w-full md:w-1/2">
            <label className="text-sm font-medium mb-1 block">Report Type</label>
            <Tabs value={reportType} onValueChange={(value) => setReportType(value as any)}>
              <TabsList className="grid grid-cols-3">
                <TabsTrigger value="society">Society</TabsTrigger>
                <TabsTrigger value="flatowner">Flat Owner</TabsTrigger>
                <TabsTrigger value="vendor">Vendor</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          {/* From */}
          <div className="w-full md:w-1/4">
            <label className="text-xs block mb-1">From</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !customRange.from && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {customRange.from ? format(customRange.from, "LLL dd, y") : <span>Pick start date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={customRange.from ?? undefined}
                  onSelect={(date) => {
                    if (date && !isAfter(date, new Date())) setCustomRange(r => ({ ...r, from: date }));
                  }}
                  disabled={(date) => isAfter(date, new Date())}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
          {/* To */}
          <div className="w-full md:w-1/4">
            <label className="text-xs block mb-1">To</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !customRange.to && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {customRange.to ? format(customRange.to, "LLL dd, y") : <span>Pick end date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={customRange.to ?? undefined}
                  onSelect={(date) => {
                    if (date && !isAfter(date, new Date())) setCustomRange(r => ({ ...r, to: date }));
                  }}
                  disabled={(date) => isAfter(date, new Date())}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
          {/* Spacer for alignment */}
          <div className="flex-1 hidden md:block" />
        </div>
        {/* Row 2: Society, Flat Number/Vendor, Export Report */}
        <div className="flex flex-col md:flex-row md:items-end md:space-x-4 space-y-4 md:space-y-0">
          {/* Society */}
          <div className="w-full md:w-1/3">
            <label className="text-sm font-medium mb-1 block">Society</label>
            <Select value={selectedSocietyId} onValueChange={setSelectedSocietyId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a society" />
              </SelectTrigger>
              <SelectContent>
                {societies
                  .filter(society => society.id && society.id.trim() !== '')
                  .map(society => (
                    <SelectItem key={society.id} value={society.id}>{society.name}</SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          {/* Flat Number or Vendor */}
          {reportType === 'flatowner' && (
            <div className="w-full md:w-1/3">
              <label className="text-sm font-medium mb-1 block">Flat Number</label>
              <Select value={selectedFlatNumber} onValueChange={setSelectedFlatNumber}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a flat number" />
                </SelectTrigger>
                <SelectContent>
                  {flatNumbers
                    .filter(flatNumber => flatNumber && flatNumber.trim() !== '')
                    .map(flatNumber => (
                      <SelectItem key={flatNumber} value={flatNumber}>{flatNumber}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {reportType === 'vendor' && (
            <div className="w-full md:w-1/3">
              <label className="text-sm font-medium mb-1 block">Vendor</label>
              <Select value={selectedVendorName} onValueChange={setSelectedVendorName}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a vendor" />
                </SelectTrigger>
                <SelectContent>
                  {vendorNames
                    .filter(vendor => vendor && vendor.trim() !== '')
                    .map(vendor => (
                      <SelectItem key={vendor} value={vendor}>{vendor}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {/* Export Report Button */}
          <div className="w-full md:w-auto flex items-end">
            <Button
              onClick={handleExportReport}
              disabled={loading || !selectedSocietyId || !customRange.from || !customRange.to || (reportType === 'flatowner' && !selectedFlatNumber) || (reportType === 'vendor' && !selectedVendorName)}
              className="min-w-32"
              variant="secondary"
            >
              Export Report
            </Button>
          </div>
        </div>
      </div>
      <div className="mt-8">
        <Tabs value={reportType} onValueChange={(value) => setReportType(value as any)}>
          <TabsContent value="society" className="mt-0">
            {selectedSocietyId && customRange.from && customRange.to && (
              <SocietyLedgerReport 
                ref={societyReportRef}
                societyId={selectedSocietyId} 
                startDate={format(customRange.from, 'yyyy-MMM-dd')} 
                endDate={format(customRange.to, 'yyyy-MMM-dd')}
                refreshKey={refreshKey}
              />
            )}
          </TabsContent>
          <TabsContent value="flatowner" className="mt-0">
            {selectedSocietyId && selectedFlatNumber && customRange.from && customRange.to && (
              <FlatOwnerLedgerReport 
                ref={flatOwnerReportRef}
                societyId={selectedSocietyId}
                flatNumber={selectedFlatNumber}
                startDate={format(customRange.from, 'yyyy-MMM-dd')}
                endDate={format(customRange.to, 'yyyy-MMM-dd')}
                refreshKey={refreshKey}
              />
            )}
          </TabsContent>
          <TabsContent value="vendor" className="mt-0">
            {selectedSocietyId && selectedVendorName && customRange.from && customRange.to && (
              <VendorLedgerReport
                ref={vendorReportRef}
                societyId={selectedSocietyId}
                vendorName={selectedVendorName}
                startDate={format(customRange.from, 'yyyy-MMM-dd')}
                endDate={format(customRange.to, 'yyyy-MMM-dd')}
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
