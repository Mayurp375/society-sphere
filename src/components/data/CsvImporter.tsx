
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { importFromCSV } from '@/utils/csvUtils';
import { toast } from 'sonner';
import { Upload, FileText, AlertTriangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface CsvImporterProps<T> {
  onImport: (data: T[]) => Promise<void>;
  title?: string;
  description?: string;
  buttonText?: string;
  validationFn?: (data: T[]) => { valid: boolean; message?: string };
  buttonProps?: React.ComponentProps<typeof Button>;
  buttonIcon?: React.ReactNode;
  className?: string;
  templateType?: string;
}

function CsvImporter<T extends Record<string, any>>({
  onImport,
  title = 'Import Data',
  description = 'Upload a CSV file to import data',
  buttonText = 'Import CSV',
  validationFn,
  buttonProps,
  buttonIcon,
  className,
  templateType
}: CsvImporterProps<T>) {
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      // Check file type
      const file = e.target.files[0];
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        setValidationError('Please select a valid CSV file');
        return;
      }
      
      setSelectedFile(file);
      setValidationError(null);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      setValidationError('Please select a file first');
      return;
    }

    try {
      setIsLoading(true);
      
      // Parse the CSV file
      const data = await importFromCSV<T>(selectedFile);
      
      // Add template type if provided
      if (templateType && Array.isArray(data)) {
        data.forEach(item => {
          if (typeof item === 'object' && item !== null) {
            (item as any).occupancy_status = templateType;
          }
        });
      }
      
      // Validate the data if validation function is provided
      if (validationFn) {
        const validation = validationFn(data);
        if (!validation.valid) {
          setValidationError(validation.message || 'Invalid data format');
          setIsLoading(false);
          return;
        }
      }
      
      // Process the import
      await onImport(data);
      
      // Reset and close dialog
      setSelectedFile(null);
      setIsDialogOpen(false);
      toast.success('Data imported successfully');
    } catch (error: any) {
      console.error('Import error:', error);
      setValidationError(error.message || 'Failed to import data');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Button 
        variant="outline" 
        onClick={() => setIsDialogOpen(true)}
        className={className}
        {...buttonProps}
      >
        {buttonIcon || <Upload className="h-4 w-4 mr-2" />}
        {buttonText}
      </Button>
      
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <Input
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground">
                Only CSV files are supported
              </p>
            </div>
            
            {selectedFile && (
              <div className="flex items-center gap-2 text-sm">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span>{selectedFile.name}</span>
              </div>
            )}
            
            {validationError && (
              <div className="flex items-center gap-2 text-sm text-destructive rounded p-2 bg-destructive/10">
                <AlertTriangle className="h-4 w-4" />
                <span>{validationError}</span>
              </div>
            )}
          </div>
          
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleImport}
              disabled={isLoading || !selectedFile}
            >
              {isLoading ? 'Importing...' : 'Import'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default CsvImporter;
