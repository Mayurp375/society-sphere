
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
      complete: (results) => {
        if (results.errors && results.errors.length > 0) {
          console.error('CSV parsing errors:', results.errors);
          reject(new Error('Error parsing CSV file'));
          return;
        }
        
        // Transform boolean string values to actual booleans
        const processedData = (results.data as any[]).map(item => {
          const processedItem = { ...item };
          
          // Convert string boolean values to actual booleans
          for (const key in processedItem) {
            if (processedItem[key] === 'true') {
              processedItem[key] = true;
            } else if (processedItem[key] === 'false') {
              processedItem[key] = false;
            }
          }
          
          return processedItem;
        });
        
        resolve(processedData as T[]);
      },
      error: (error) => {
        console.error('CSV import error:', error);
        reject(error);
      }
    });
  });
};

/**
 * Formats a date for filename use
 */
const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0]; // YYYY-MM-DD
};
