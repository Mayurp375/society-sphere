import { saveAs } from 'file-saver';
import Papa from 'papaparse';
import { toast } from 'sonner';

/**
 * Converts data to CSV and triggers a download
 * @param data Array of objects to convert to CSV
 * @param filename Name of the file to download
 */
export const exportToCSV = <T extends Record<string, any>>(data: T[], filename: string): void => {
  try {
    if (!data || data.length === 0) {
      toast.error('No data available to export');
      return;
    }

    // Convert data to CSV string
    const csv = Papa.unparse(data);
    
    // Create a Blob from the CSV string
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    
    // Trigger the download
    saveAs(blob, `${filename}_${formatDate(new Date())}.csv`);
    
    toast.success(`${filename} successfully exported`);
  } catch (error) {
    console.error('Error exporting CSV:', error);
    toast.error('Failed to export CSV file');
  }
};

/**
 * Parses a CSV file and returns the data
 * @param file CSV file to parse
 * @returns Promise that resolves to the parsed data
 */
export const importFromCSV = <T extends Record<string, any>>(file: File): Promise<T[]> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true, // Auto-convert numeric values
      complete: (results) => {
        if (results.errors && results.errors.length > 0) {
          console.error('CSV parsing errors:', results.errors);
          reject(new Error('Error parsing CSV file'));
          return;
        }
        
        // Convert all numeric strings to actual numbers
        const data = results.data.map((row: any) => {
          const cleanedRow: Record<string, any> = {};
          
          Object.entries(row).forEach(([key, value]) => {
            // Skip null or undefined values
            if (value === null || value === undefined) {
              cleanedRow[key] = value;
              return;
            }
            
            // Handle boolean values stored as strings
            if (typeof value === 'string' && (value.toLowerCase() === 'true' || value.toLowerCase() === 'false')) {
              cleanedRow[key] = value.toLowerCase() === 'true';
              return;
            }
            
            // Handle numeric values stored as strings
            if (typeof value === 'string' && !isNaN(Number(value)) && value.trim() !== '') {
              const numValue = Number(value);
              // Detect if it should be an integer or float
              cleanedRow[key] = Number.isInteger(numValue) ? parseInt(value) : parseFloat(value);
              return;
            }
            
            // Keep other values as is
            cleanedRow[key] = value;
          });
          
          return cleanedRow;
        });
        
        resolve(data as T[]);
      },
      error: (error) => {
        console.error('CSV import error:', error);
        reject(error);
      }
    });
  });
};

/**
 * Validates a CSV file against a template
 * @param data The data to validate
 * @param requiredFields Array of field names that are required
 * @returns Object with validation results
 */
export const validateCSVData = <T extends Record<string, any>>(
  data: T[],
  requiredFields: string[] = []
): { valid: boolean; missingFields: Record<number, string[]>; } => {
  const missingFields: Record<number, string[]> = {};
  
  data.forEach((row, index) => {
    const missing = requiredFields.filter(field => {
      const value = row[field];
      return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
    });
    
    if (missing.length > 0) {
      missingFields[index] = missing;
    }
  });
  
  return {
    valid: Object.keys(missingFields).length === 0,
    missingFields
  };
};

/**
 * Formats a date for filename use
 */
const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0]; // YYYY-MM-DD
};
