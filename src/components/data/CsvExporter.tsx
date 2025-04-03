
import React from 'react';
import { Button } from '@/components/ui/button';
import { exportToCSV } from '@/utils/csvUtils';
import { Download } from 'lucide-react';

interface CsvExporterProps<T> {
  data: T[];
  filename: string;
  buttonText?: string;
  onBeforeExport?: () => T[];
  disabled?: boolean;
  buttonProps?: React.ComponentProps<typeof Button>;
  buttonIcon?: React.ReactNode;
  className?: string;
}

function CsvExporter<T extends Record<string, any>>({
  data,
  filename,
  buttonText = 'Export CSV',
  onBeforeExport,
  disabled = false,
  buttonProps,
  buttonIcon,
  className
}: CsvExporterProps<T>) {
  
  const handleExport = () => {
    try {
      // If there's a transform function, use it
      const exportData = onBeforeExport ? onBeforeExport() : data;
      exportToCSV(exportData, filename);
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  return (
    <Button 
      variant="outline" 
      onClick={handleExport}
      disabled={disabled || !data || data.length === 0}
      className={className}
      {...buttonProps}
    >
      {buttonIcon || <Download className="h-4 w-4 mr-2" />}
      {buttonText}
    </Button>
  );
}

export default CsvExporter;
