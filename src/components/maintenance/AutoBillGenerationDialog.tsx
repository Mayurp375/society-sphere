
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
import { Calculator } from 'lucide-react';
import { generateCombinedMaintenanceBills } from '@/lib/bill-generation-utils';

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
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const handleGenerateBills = async () => {
    if (!user || !societyId) return;

    setIsGenerating(true);
    setProgress({ current: 0, total: 0 });

    try {
      const result = await generateCombinedMaintenanceBills(
        societyId,
        user.id,
        (current, total) => {
          setProgress({ current, total });
        }
      );

      if (result.success) {
        toast({
          title: 'Success',
          description: result.message,
        });
        onSuccess?.();
        onOpenChange(false);
      } else {
        toast({
          title: 'Error',
          description: result.message,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error generating bills:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to generate bills',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
      setProgress({ current: 0, total: 0 });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Generate Combined Maintenance Bills
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="text-center space-y-4">
            <p className="text-muted-foreground">
              This will generate combined maintenance bills for all active members in your society based on the current bill generation settings.
            </p>
            
            {isGenerating && progress.total > 0 && (
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">
                  Generating bills: {progress.current} of {progress.total}
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${(progress.current / progress.total) * 100}%` }}
                  />
                </div>
              </div>
            )}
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
              onClick={handleGenerateBills}
              disabled={isGenerating || !societyId}
            >
              {isGenerating ? 'Generating...' : 'Generate Bills'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
