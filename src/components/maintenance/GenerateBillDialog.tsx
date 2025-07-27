import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Settings } from 'lucide-react';
import dayjs from 'dayjs';
import { useSociety } from '@/contexts/SocietyContext';
import { generateCombinedMaintenanceBills } from '@/lib/bill-generation-utils';

interface GenerateBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
  onSuccess?: () => void;
}

export default function GenerateBillDialog({
  open,
  onOpenChange,
  societyId,
  onSuccess
}: GenerateBillDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const societyContext = useSociety?.();
  const selectedSocietyId = societyContext?.selectedSocietyId ?? '';
  const societies = societyContext?.societies ?? [];
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Form state
  const [billingHead, setBillingHead] = useState('');
  const [category, setCategory] = useState('Normal');
  const [period, setPeriod] = useState('');
  const [year, setYear] = useState('2025');
  const [billingDate, setBillingDate] = useState('');
  const [creditTerms, setCreditTerms] = useState('1 week');
  const [customDueDate, setCustomDueDate] = useState('');
  const [gracePeriod, setGracePeriod] = useState('0');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [prefix, setPrefix] = useState('BILL');
  const [suffix, setSuffix] = useState('BILL');
  const [counter, setCounter] = useState('10001');
  const [treatmentOfInterest, setTreatmentOfInterest] = useState('');

  // Helper to get today's date in yyyy-mm-dd
  const todayStr = dayjs().format('YYYY-MM-DD');

  // When period or year changes, set startDate to first of month
  useEffect(() => {
    if (period && year) {
      const monthIndex = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ].indexOf(period);
      if (monthIndex !== -1) {
        const firstDay = dayjs(`${year}-${String(monthIndex + 1).padStart(2, '0')}-01`).format('YYYY-MM-DD');
        setStartDate(firstDay);
      }
    }
  }, [period, year]);

  // Auto-select last date of month when startDate changes
  useEffect(() => {
    if (startDate) {
      const lastDay = dayjs(startDate).endOf('month').format('YYYY-MM-DD');
      setEndDate(lastDay);
    }
  }, [startDate]);

  // If creditTerms is not custom, clear and disable customDueDate
  useEffect(() => {
    if (creditTerms !== 'custom') {
      setCustomDueDate('');
    }
  }, [creditTerms]);

  // Set prefix to initials of selected society name when dialog opens or society changes
  useEffect(() => {
    if (open && societies && selectedSocietyId) {
      const society = societies.find((s: any) => s.id === selectedSocietyId);
      if (society && society.name) {
        const initials = society.name
          .split(' ')
          .filter((w: string) => w.length > 0)
          .map((w: string) => w[0].toUpperCase())
          .join('');
        setPrefix(initials);
      }
    }
  }, [open, selectedSocietyId, societies]);

  // Set suffix to the current year when dialog opens or year changes
  useEffect(() => {
    if (open && year) {
      setSuffix(year);
    }
  }, [open, year]);

  // Load existing settings when dialog opens
  useEffect(() => {
    if (open && societyId) {
      loadExistingSettings();
    }
  }, [open, societyId]);

  const loadExistingSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('bill_generation_settings')
        .select('*')
        .eq('society_id', societyId)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading settings:', error);
        return;
      }

      if (data) {
        setBillingHead(data.billing_head || '');
        setCategory(data.category || 'Normal');
        setPeriod(data.period || '');
        setYear(data.year || '2025');
        setBillingDate(data.billing_date || '');
        setCreditTerms(data.credit_terms || '1 week');
        setCustomDueDate(data.custom_due_date || '');
        setGracePeriod(data.grace_period?.toString() || '0');
        setStartDate(data.start_date || '');
        setEndDate(data.end_date || '');
        setPrefix(data.prefix || 'BILL');
        setSuffix(data.suffix || 'BILL');
        setCounter(data.counter?.toString() || '10001');
        setTreatmentOfInterest(data.treatment_of_interest || '');
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const saveBillSettingsAndGenerate = async () => {
    if (!user || !societyId) return;

    setIsGenerating(true);
    try {
      // Deactivate existing settings for this society
      await supabase
        .from('bill_generation_settings')
        .update({ is_active: false })
        .eq('society_id', societyId);

      // Save new settings
      const { data, error } = await supabase
        .from('bill_generation_settings')
        .insert({
          society_id: societyId,
          billing_head: billingHead,
          category: category,
          period: period,
          year: year,
          billing_date: billingDate,
          credit_terms: creditTerms,
          custom_due_date: customDueDate || null,
          grace_period: parseInt(gracePeriod) || 0,
          start_date: startDate,
          end_date: endDate,
          prefix: prefix,
          suffix: suffix,
          counter: parseInt(counter) || 10001,
          treatment_of_interest: treatmentOfInterest,
          created_by: user.id,
          is_active: true
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      console.log('Bill settings saved successfully:', data);

      // Generate combined bills using the new settings
      const result = await generateCombinedMaintenanceBills(
        societyId,
        user.id,
        (current, total) => {
          console.log(`Generating bills: ${current}/${total}`);
        }
      );

      if (result.success) {
        toast({
          title: 'Success',
          description: `Bill generation settings saved and ${result.billsGenerated} bills generated successfully.`,
        });
      } else {
        toast({
          title: 'Partial Success',
          description: `Settings saved successfully but bill generation failed: ${result.message}`,
          variant: 'destructive',
        });
      }

      onSuccess?.();
      onOpenChange(false);
      
      // Reset form
      resetForm();
      
    } catch (error: any) {
      console.error('Error saving bill settings and generating bills:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to save bill generation settings and generate bills',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const resetForm = () => {
    setBillingHead('');
    setCategory('Normal');
    setPeriod('');
    setYear('2025');
    setBillingDate('');
    setCreditTerms('1 week');
    setCustomDueDate('');
    setGracePeriod('0');
    setStartDate('');
    setEndDate('');
    setPrefix('BILL');
    setSuffix('BILL');
    setCounter('10001');
    setTreatmentOfInterest('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Generate Bill Settings
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Billing Details Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4 border-b pb-2">Billing Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="billingHead">Billing Head*</Label>
                <Select value={billingHead} onValueChange={setBillingHead}>
                  <SelectTrigger>
                    <SelectValue placeholder="--Select--" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="maintenance_bill">Maintenance Bill</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="category">Category*</Label>
                <Select value={category} onValueChange={setCategory} disabled>
                  <SelectTrigger className="bg-gray-100 text-gray-500 cursor-not-allowed">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Normal">Normal</SelectItem>
                    <SelectItem value="Urgent">Urgent</SelectItem>
                    <SelectItem value="Overdue">Overdue</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="period">Period*</Label>
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger>
                    <SelectValue placeholder="--Select--" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="January">January</SelectItem>
                    <SelectItem value="February">February</SelectItem>
                    <SelectItem value="March">March</SelectItem>
                    <SelectItem value="April">April</SelectItem>
                    <SelectItem value="May">May</SelectItem>
                    <SelectItem value="June">June</SelectItem>
                    <SelectItem value="July">July</SelectItem>
                    <SelectItem value="August">August</SelectItem>
                    <SelectItem value="September">September</SelectItem>
                    <SelectItem value="October">October</SelectItem>
                    <SelectItem value="November">November</SelectItem>
                    <SelectItem value="December">December</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="year">Year*</Label>
                <Input
                  id="year"
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
              <div>
                <Label htmlFor="billingDate">Billing Date*</Label>
                <Input
                  id="billingDate"
                  type="date"
                  value={billingDate}
                  onChange={(e) => setBillingDate(e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="creditTerms">Credit Terms*</Label>
                <Select value={creditTerms} onValueChange={setCreditTerms}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1 week">1 week</SelectItem>
                    <SelectItem value="2 weeks">2 weeks</SelectItem>
                    <SelectItem value="1 month">1 month</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {creditTerms === 'custom' && (
                <div>
                  <Label htmlFor="customDueDate">Custom Due Date</Label>
                  <Input
                    id="customDueDate"
                    type="date"
                    value={customDueDate}
                    onChange={(e) => setCustomDueDate(e.target.value)}
                    placeholder="dd----yyyy"
                  />
                </div>
              )}
              
              <div>
                <Label htmlFor="gracePeriod">Grace Period (No. of Days)</Label>
                <Input
                  id="gracePeriod"
                  type="number"
                  value={gracePeriod}
                  onChange={(e) => setGracePeriod(e.target.value)}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <Label htmlFor="startDate">Start Date*</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  placeholder="dd----yyyy"
                />
              </div>
              
              <div>
                <Label htmlFor="endDate">End Date*</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  placeholder="dd----yyyy"
                />
              </div>
            </div>
          </div>

          {/* Billing Series Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4 border-b pb-2">Billing Series</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="prefix">Prefix</Label>
                <Input
                  id="prefix"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  placeholder="BILL"
                  readOnly
                  className="bg-gray-100 text-gray-500 cursor-not-allowed"
                />
              </div>
              
              <div>
                <Label htmlFor="suffix">Suffix</Label>
                <Input
                  id="suffix"
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value)}
                  placeholder="BILL"
                  readOnly
                  className="bg-gray-100 text-gray-500 cursor-not-allowed"
                />
              </div>
              
              <div>
                <Label htmlFor="counter">Counter*</Label>
                <Input
                  id="counter"
                  type="number"
                  value={counter}
                  onChange={(e) => setCounter(e.target.value)}
                  placeholder="10001"
                  min={1}
                  max={10000}
                />
              </div>
              
              <div>
                <Label htmlFor="billNumber">Bill Number</Label>
                <Input
                  id="billNumber"
                  value={`${prefix}${counter}${suffix}`}
                  readOnly
                  className="bg-gray-100 text-gray-500 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* Miscellaneous Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4 border-b pb-2">Miscellaneous</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="treatmentOfInterest">Treatment of Interest/DPC*</Label>
                <Select value={treatmentOfInterest} onValueChange={setTreatmentOfInterest}>
                  <SelectTrigger>
                    <SelectValue placeholder="--Select--" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="include">Include in Bill</SelectItem>
                    <SelectItem value="separate">Generate Separate Bill</SelectItem>
                    <SelectItem value="none">No Interest</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={isGenerating}
            >
              Cancel
            </Button>
            <Button 
              onClick={saveBillSettingsAndGenerate}
              disabled={isGenerating || !billingHead || !billingDate || !startDate || !endDate || !treatmentOfInterest}
            >
              {isGenerating ? 'Saving & Generating...' : 'Save Settings & Generate Bills'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
