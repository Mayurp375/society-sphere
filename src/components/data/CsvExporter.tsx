
import React from 'react';
import { Button } from '@/components/ui/button';
import { exportToCSV } from '@/utils/csvUtils';
import { Download } from 'lucide-react';

interface CsvExporterProps<T> {
  data: T[];
  filename: string;
  buttonText?: string;
  onBeforeExport?: () => any[]; // Flexible typing to allow any array return type
  disabled?: boolean;
  className?: string;
}

/**
 * Component for exporting data to CSV files
 * Supports custom transformation of data before export via onBeforeExport prop
 */
function CsvExporter<T extends Record<string, any>>({
  data,
  filename,
  buttonText = 'Export CSV',
  onBeforeExport,
  disabled = false,
  className
}: CsvExporterProps<T>) {
  
  const handleExport = () => {
    try {
      // If there's a transform function, use it
      const exportData = onBeforeExport ? onBeforeExport() : data;
      
      // Ensure filename has .csv extension
      const finalFilename = filename.endsWith('.csv') ? filename : `${filename}.csv`;
      exportToCSV(exportData, finalFilename);
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  return (
    <Button 
      variant="outline" 
      onClick={handleExport}
      disabled={disabled || !data || data.length === 0}
      className={`flex items-center gap-2 ${className || ''}`}
    >
      <Download className="h-4 w-4" />
      {buttonText}
    </Button>
  );
}

export default CsvExporter;
