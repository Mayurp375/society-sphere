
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
import { Calculator, CheckCircle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { generateAutomaticBills, getBillGenerationSettings } from '@/lib/bill-generation-utils';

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

  const handleGenerateBills = async () => {
    if (!user || !societyId) return;

    // First check if settings exist
    const settings = await getBillGenerationSettings(societyId);
    if (!settings) {
      toast({
        title: 'No Settings Found',
        description: 'Please configure bill generation settings first using the "Generate Bill" button.',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    setGenerationComplete(false);
    setProgress(0);
    setBillsGenerated(0);

    try {
      const result = await generateAutomaticBills(
        societyId,
        user.id,
        (current, total) => {
          setCurrentMember(current);
          setTotalMembers(total);
          setProgress((current / total) * 100);
        }
      );

      if (result.success) {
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
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Automatic Bill Generation
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {!isGenerating && !generationComplete && (
            <div className="text-center space-y-4">
              <div className="p-6 bg-blue-50 rounded-lg">
                <Calculator className="h-12 w-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-blue-900 mb-2">
                  Generate Bills Automatically
                </h3>
                <p className="text-blue-700 text-sm">
                  This will generate maintenance bills for all active members based on your saved bill generation settings and society charges.
                </p>
              </div>
              
              <div className="text-sm text-gray-600 space-y-2">
                <p>• Bills will be generated using your saved settings</p>
                <p>• Member-specific charges will be applied where available</p>
                <p>• Bill numbers will be auto-generated with your chosen series</p>
              </div>
            </div>
          )}

          {isGenerating && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-medium mb-2">Generating Bills...</h3>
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
            </div>
          )}

          {generationComplete && (
            <div className="text-center space-y-4">
              <div className="p-6 bg-green-50 rounded-lg">
                <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-green-900 mb-2">
                  Bills Generated Successfully!
                </h3>
                <p className="text-green-700 text-sm">
                  {billsGenerated} bills have been generated and are now available in the maintenance bills section.
                </p>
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
                className="min-w-[150px]"
              >
                {isGenerating ? 'Generating...' : 'Generate Bills'}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
