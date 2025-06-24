
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Calculator, CheckCircle, FileText } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { generateCombinedMaintenanceBills, getBillGenerationSettings } from '@/lib/bill-generation-utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';

interface AutoBillGenerationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  societyId: string;
  onSuccess?: () => void;
}

export default function AutoBillGenerationDialog({
  open,
  onOpenChange,
  societyId,
  onSuccess
}: AutoBillGenerationDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [totalMembers, setTotalMembers] = useState(0);
  const [currentMember, setCurrentMember] = useState(0);
  const [generationComplete, setGenerationComplete] = useState(false);
  const [billsGenerated, setBillsGenerated] = useState(0);
  const [includeAdditionalBills, setIncludeAdditionalBills] = useState(false);

  const handleGenerateBills = async () => {
    if (!user || !societyId) return;

    // First check if settings exist
    const settings = await getBillGenerationSettings(societyId);
    if (!settings) {
      toast({
        title: 'No Settings Found',
        description: 'Please configure bill generation settings first using the "Generate Bill Settings" button.',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    setGenerationComplete(false);
    setProgress(0);
    setBillsGenerated(0);

    try {
      // Generate bills using settings
      const result = await generateCombinedMaintenanceBills(
        societyId,
        user.id,
        (current, total) => {
          setCurrentMember(current);
          setTotalMembers(total);
          setProgress((current / total) * 100);
        }
      );

      if (result.success && result.billsGenerated > 0) {
        // Store batch info with correct field names
        const currentDate = new Date();
        const generationMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        
        const batchData = {
          society_id: societyId,
          generated_by: user.id,
          generation_month: generationMonth.toISOString().split('T')[0],
          batch_name: `BATCH-${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`,
          generation_settings_id: settings.id,
          total_bills_generated: result.billsGenerated,
          status: 'completed' as const,
          completed_at: new Date().toISOString()
        };

        const { data: batch, error: batchError } = await supabase
          .from('bill_generation_batches')
          .insert(batchData)
          .select()
          .single();

        if (batchError) throw batchError;

        setBillsGenerated(result.billsGenerated);
        setGenerationComplete(true);

        toast({
          title: 'Success',
          description: result.message,
        });

        onSuccess?.();
      } else {
        toast({
          title: 'Generation Failed',
          description: result.message,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error generating bills:', error);
      toast({
        title: 'Error',
        description: 'An unexpected error occurred while generating bills',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClose = () => {
    if (!isGenerating) {
      onOpenChange(false);
      setGenerationComplete(false);
      setProgress(0);
      setBillsGenerated(0);
      setCurrentMember(0);
      setTotalMembers(0);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Auto Generate Combined Maintenance Bills
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {!isGenerating && !generationComplete && (
            <div className="space-y-4">
              <div className="p-6 bg-blue-50 rounded-lg">
                <Calculator className="h-12 w-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-blue-900 mb-2 text-center">
                  Generate Combined Maintenance Bills
                </h3>
                <p className="text-blue-700 text-sm text-center">
                  This will generate comprehensive maintenance bills combining all charge categories for each flat.
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <h4 className="font-medium text-sm">Included Charges:</h4>
                  <div className="text-xs text-gray-600 space-y-1">
                    <p>• Maintenance charges (per sq.ft or fixed)</p>
                    <p>• Parking charges (per sq.ft or fixed)</p>
                    <p>• Sinking fund (per sq.ft or fixed)</p>
                    <p>• Repair & maintenance (per sq.ft or fixed)</p>
                    <p>• Fine/penalty charges (per sq.ft or fixed)</p>
                    <p>• All custom charges (per sq.ft or fixed)</p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <h4 className="font-medium text-sm">Bill Features:</h4>
                  <div className="text-xs text-gray-600 space-y-1">
                    <p>• Combined single bill per flat</p>
                    <p>• Detailed breakdown of all charges</p>
                    <p>• Auto-calculated based on flat area</p>
                    <p>• Uses saved bill generation settings</p>
                    <p>• Sequential bill numbering</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2 p-4 bg-gray-50 rounded-lg">
                <Checkbox
                  id="includeAdditional"
                  checked={includeAdditionalBills}
                  onCheckedChange={(checked) => setIncludeAdditionalBills(checked === true)}
                />
                <Label htmlFor="includeAdditional" className="text-sm font-medium">
                  Include additional bills (Common/Personal) in the same bill cycle
                </Label>
              </div>
            </div>
          )}

          {isGenerating && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-medium mb-2">Generating Combined Bills...</h3>
                <p className="text-sm text-gray-600">
                  Processing member {currentMember} of {totalMembers}
                </p>
              </div>
              
              <div className="space-y-2">
                <Progress value={progress} className="w-full" />
                <p className="text-xs text-center text-gray-500">
                  {Math.round(progress)}% Complete
                </p>
              </div>
              
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 text-blue-700 text-sm">
                  <FileText className="h-4 w-4" />
                  <span>Creating detailed bills with charge breakdowns...</span>
                </div>
              </div>
            </div>
          )}

          {generationComplete && (
            <div className="text-center space-y-4">
              <div className="p-6 bg-green-50 rounded-lg">
                <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-green-900 mb-2">
                  Combined Bills Generated Successfully!
                </h3>
                <p className="text-green-700 text-sm">
                  {billsGenerated} comprehensive maintenance bills have been generated with detailed charge breakdowns.
                </p>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg text-left">
                <h4 className="font-medium text-sm mb-2">What was generated:</h4>
                <div className="text-xs text-gray-600 space-y-1">
                  <p>• Single combined bill per active flat</p>
                  <p>• All charges calculated based on their method (fixed/per sq.ft)</p>
                  <p>• Detailed breakdown showing each charge component</p>
                  <p>• Bills available in Maintenance Bills section</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button 
              variant="outline" 
              onClick={handleClose}
              disabled={isGenerating}
            >
              {generationComplete ? 'Close' : 'Cancel'}
            </Button>
            
            {!generationComplete && (
              <Button 
                onClick={handleGenerateBills}
                disabled={isGenerating}
                className="min-w-[200px]"
              >
                {isGenerating ? 'Generating Bills...' : 'Generate Combined Bills'}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
