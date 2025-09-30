// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import Papa from 'papaparse';
import { toast } from 'sonner';
import { supabase, importSocietyMembers, exportSocietyMembersTemplate, registerMemberAsUser } from '@/integrations/supabase/client';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Download, Upload, AlertCircle, CheckCircle2 } from 'lucide-react';
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";

// Define the interface for member CSV data
interface MemberCsvData {
  flat_number: string;
  wing_building_no?: string;
  flat_owner_name?: string;
  owner_contact?: string;
  tenant_name?: string;
  tenant_contact?: string;
  phone: string;
  email?: string;
  flat_type?: string;
  flat_area_sqft?: string;
  member_type?: string;
  has_share_certificate?: string;
  has_maid?: string;
  has_pet?: string;
  two_wheelers?: string;
  four_wheelers?: string;
  stilt?: string;
  maintenance_charge?: string;
  parking_charges?: string;
  outstanding?: string;
  has_rent_agreement?: string;
  has_police_verification?: string;
  has_noc?: string;
  has_id_proof?: string;
  has_electricity_bill?: string;
  has_property_tax?: string;
  has_maintenance_receipt?: string;
  remarks?: string;
  status?: string;
  [key: string]: string | undefined;
}

interface Society {
  id: string;
  name: string;
}

interface ImportMembersDialogProps {
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  societyId: string;
  onSuccess: () => void;
  enableSocietySelection?: boolean;
}

const ImportMembersDialog: React.FC<ImportMembersDialogProps> = ({
  isOpen,
  setIsOpen,
  societyId,
  onSuccess,
  enableSocietySelection = false,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [selectedSocietyId, setSelectedSocietyId] = useState<string>(societyId || '');
  const [parsedData, setParsedData] = useState<MemberCsvData[]>([]);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [successCount, setSuccessCount] = useState(0);
  const [errorCount, setErrorCount] = useState(0);

  // Fetch societies for the selection dropdown
  useEffect(() => {
    const fetchSocieties = async () => {
      try {
        const { data, error } = await supabase
          .from('societies')
          .select('id, name')
          .order('name');
        
        if (error) throw error;
        if (data) setSocieties(data);
      } catch (error) {
        console.error('Error fetching societies:', error);
      }
    };

    if (enableSocietySelection) {
      fetchSocieties();
    }
  }, [enableSocietySelection]);

  // Update the selected society when societyId prop changes
  useEffect(() => {
    if (societyId) {
      setSelectedSocietyId(societyId);
    }
  }, [societyId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);

      // Mapping from display names to expected keys
      const keyMap: Record<string, string> = {
        "Flat Number": "flat_number",
        "Wing Building No": "wing_building_no",
        "Phone": "phone",
        "Email": "email",
        "Flat Owner Name": "flat_owner_name",
        "Owner Contact": "owner_contact",
        "Member Type": "member_type",
        "Flat Type": "flat_type",
        "Flat Area Sqft": "flat_area_sqft",
        "Maintenance Charge": "maintenance_charge",
        "Parking Charges": "parking_charges",
        "Four Wheelers": "four_wheelers",
        "Two Wheelers": "two_wheelers",
        "Outstanding": "outstanding",
        "Has Share Certificate": "has_share_certificate",
        "Has Pet": "has_pet",
        "Has Maid": "has_maid",
        "Stilt": "stilt",
        "Has Property Tax": "has_property_tax",
        "Has Electricity Bill": "has_electricity_bill",
        "Has Id Proof": "has_id_proof",
        "Has Maintenance Receipt": "has_maintenance_receipt",
        "Status": "status",
        "Remarks": "remarks",
        "Tenant Name": "tenant_name",
        "Tenant Contact": "tenant_contact",
        "Has Rent Agreement": "has_rent_agreement",
        "Has Police Verification": "has_police_verification",
        "Has Noc": "has_noc",
      };

      // Helper to normalize keys
      const normalizeRow = (row: Record<string, any>) => {
        const normalized: Record<string, any> = {};
        Object.keys(row).forEach((key) => {
          const mappedKey = keyMap[key] || key;
          normalized[mappedKey] = row[key];
        });
        return normalized;
      };

      const fileName = selectedFile.name.toLowerCase();
      if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        // Parse XLSX file
        const reader = new FileReader();
        reader.onload = (evt) => {
          const data = evt.target?.result;
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData: MemberCsvData[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
          setParsedData(jsonData.map(normalizeRow) as MemberCsvData[]);
        };
        reader.readAsArrayBuffer(selectedFile);
      } else {
        // Parse CSV file
        Papa.parse<MemberCsvData>(selectedFile, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            setParsedData(results.data.map(normalizeRow) as MemberCsvData[]);
          },
          error: (error) => {
            console.error('Error parsing CSV:', error);
            toast.error('Failed to parse CSV file');
          }
        });
      }
    }
  };

  // Helper to export template with dropdown for wing_building_no using ExcelJS
  const exportTemplateWithDropdown = async (template: any[], wings: string[], filename: string) => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Members");

    // Define columns explicitly to avoid merged column names
    worksheet.columns = [
      { header: "Flat Number", key: "flat_number", width: 20 },
      { header: "Wing Building No", key: "wing_building_no", width: 20 },
      { header: "Phone", key: "phone", width: 20 },
      { header: "Email", key: "email", width: 25 },
      { header: "Flat Owner Name", key: "flat_owner_name", width: 25 },
      { header: "Owner Contact", key: "owner_contact", width: 20 },
      { header: "Member Type", key: "member_type", width: 15 },
      { header: "Flat Type", key: "flat_type", width: 15 },
      { header: "Flat Area Sqft", key: "flat_area_sqft", width: 15 },
      { header: "Maintenance Charge", key: "maintenance_charge", width: 20 },
      { header: "Parking Charges", key: "parking_charges", width: 20 },
      { header: "Four Wheelers", key: "four_wheelers", width: 15 },
      { header: "Two Wheelers", key: "two_wheelers", width: 15 },
      { header: "Outstanding", key: "outstanding", width: 15 },
      { header: "Has Share Certificate", key: "has_share_certificate", width: 20 },
      { header: "Has Pet", key: "has_pet", width: 10 },
      { header: "Has Maid", key: "has_maid", width: 10 },
      { header: "Stilt", key: "stilt", width: 10 },
      { header: "Has Property Tax", key: "has_property_tax", width: 20 },
      { header: "Has Electricity Bill", key: "has_electricity_bill", width: 20 },
      { header: "Has Id Proof", key: "has_id_proof", width: 15 },
      { header: "Has Maintenance Receipt", key: "has_maintenance_receipt", width: 20 },
      { header: "Status", key: "status", width: 10 },
      { header: "Remarks", key: "remarks", width: 20 },
      { header: "Tenant Name", key: "tenant_name", width: 20 },
      { header: "Tenant Contact", key: "tenant_contact", width: 20 },
      { header: "Has Rent Agreement", key: "has_rent_agreement", width: 20 },
      { header: "Has Police Verification", key: "has_police_verification", width: 20 },
      { header: "Has Noc", key: "has_noc", width: 10 },
    ];

    // Add template rows, set "Select Wing" as default value for wing_building_no
    template.forEach(row => {
      row.wing_building_no = "Select Wing";
      worksheet.addRow(row);
    });

    // Add dropdown validation to wing_building_no column
    const dropdownOptions = ['Select Wing', ...wings];
    worksheet.getColumn("wing_building_no").eachCell((cell, rowNumber) => {
      if (rowNumber > 1) {
        cell.dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [`"${dropdownOptions.join(",")}"`],
          showErrorMessage: true,
          errorTitle: "Invalid Wing",
          error: `Please select one of: ${dropdownOptions.join(", ")}`,
        };
        // Set default value for new rows if empty
        if (!cell.value) {
          cell.value = "Select Wing";
        }
      }
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    saveAs(blob, `${filename}.xlsx`);
  };

  const downloadTemplate = async () => {
    try {
      // Get society name for the template
      const { data: societyData, error: societyError } = await supabase
        .from('societies')
        .select('*')
        .eq('id', selectedSocietyId)
        .single();
      
      if (societyError) throw societyError;
      
      const societyName = societyData.name || 'Society';
      const templateObj = exportSocietyMembersTemplate(societyData.wings || []);
      // Use ExcelJS export with dropdown for wing_building_no
      await exportTemplateWithDropdown(
        templateObj.template,
        societyData.wings || [],
        `${societyName.replace(/\s+/g, '_')}_members_template`
      );
    } catch (error) {
      console.error('Error downloading template:', error);
      toast.error('Failed to download template');
    }
  };

  const handleSocietyChange = (value: string) => {
    setSelectedSocietyId(value);
  };

  const validateCsvData = (data: MemberCsvData[]): string[] => {
    const errors: string[] = [];
    
    if (data.length === 0) {
      errors.push('CSV/XLSX file is empty');
      return errors;
    }

    // Accept row if at least one required field is present and not a header
    const filteredData = data.filter(row => {
      const isHeader = row.flat_number && row.flat_number === "flat number";
      const hasFlatNumber = row.flat_number && row.flat_number!== "";
      const hasPhone = row.phone && row.phone !== "";
      // Accept row if at least one required field is present and not header
      return !isHeader && (hasFlatNumber || hasPhone);
    });

    // If still no valid rows, try to show the first few rows for debugging
    if (filteredData.length === 0) {
      errors.push('No valid member rows found in the file. Please check that your file has a "Flat Number" and "Phone" column and at least one data row.');
      return errors;
    }

    filteredData.forEach((row, index) => {
      if (!row.flat_number) {
        errors.push(`Row ${index + 1}: Missing flat number`);
      }
      if (!row.phone) {
        errors.push(`Row ${index + 1}: Missing phone number`);
      }
    });

    return errors;
  };

  const handlePreview = () => {
    if (parsedData.length > 0) {
      // Validate data before showing preview
      const errors = validateCsvData(parsedData);
      setImportErrors(errors);
      
      if (errors.length === 0) {
        setShowPreviewDialog(true);
      } else {
        toast.error(`Found ${errors.length} errors in the CSV file`);
      }
    } else {
      toast.error('No data to preview');
    }
  };

  const handleImport = async () => {
    if (!file || !selectedSocietyId) {
      toast.error('Please select both a society and a file to import');
      return;
    }
    
    try {
      setIsLoading(true);
      setSuccessCount(0);
      setErrorCount(0);
      
      // Get the branch ID for the society
      const { data: societyData, error: societyError } = await supabase
        .from('societies')
        .select('branch_id')
        .eq('id', selectedSocietyId)
        .single();
      
      if (societyError) throw societyError;
      const branchId = societyData.branch_id;
      
      // Validate data
      const errors = validateCsvData(parsedData);
      setImportErrors(errors);
      
      if (errors.length > 0) {
        toast.error(`Found ${errors.length} errors in the CSV file`);
        setIsLoading(false);
        return;
      }
      
      // First import the members
      const { data, success } = await importSocietyMembers(selectedSocietyId, parsedData);
      
      if (!success) {
        throw new Error('Failed to import members');
      }
      
      setSuccessCount(parsedData.length);
      
      // Then create auth users for members with emails
      setIsUploading(true);
      let createdCount = 0;
      let skippedCount = 0;
      
      // Process each member with an email to create auth users
      for (const member of parsedData) {
        if (member.email) {
          const memberName = member.flat_owner_name || 
                        member.tenant_name || 
                        `Member ${member.flat_number}`;
          
          // Register the member as a user
          const { error: userError } = await registerMemberAsUser({
            email: member.email,
            name: memberName,
            branch_id: branchId,
            society_id: selectedSocietyId,
            role: 'MEMBER'
          });
          
          if (userError) {
            console.warn(`Couldn't create user account for ${member.email}:`, userError);
            skippedCount++;
          } else {
            createdCount++;
          }
        }
      }
      
      toast.success(`Successfully imported ${parsedData.length} members!`);
      
      if (createdCount > 0) {
        toast.info(`Created ${createdCount} member login accounts with secure passwords`);
      }
      
      if (skippedCount > 0) {
        toast.warning(`Couldn't create ${skippedCount} member login accounts. See console for details.`);
      }
      
      setFile(null);
      setParsedData([]);
      setIsOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error importing members:', error);
      setErrorCount((parsedData.length || 0) - successCount);
      toast.error('Failed to import members');
    } finally {
      setIsLoading(false);
      setIsUploading(false);
      setShowPreviewDialog(false);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Import Society Members</DialogTitle>
            <DialogDescription>
              Upload a CSV file containing member details for the selected society.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Society selector */}
            {enableSocietySelection && (
              <div className="mb-4">
                <label htmlFor="society-selector" className="block text-sm font-medium mb-1">
                  Select Society
                </label>
                <Select 
                  value={selectedSocietyId} 
                  onValueChange={handleSocietyChange}
                  disabled={!!societyId || societies.length === 0}
                >
                  <SelectTrigger className="w-full" id="society-selector">
                    <SelectValue placeholder="Select a society" />
                  </SelectTrigger>
                  <SelectContent>
                    {societies
                      .filter((society) => society.id && society.id.trim() !== '')
                      .map((society) => (
                        <SelectItem key={society.id} value={society.id}>
                          {society.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            <div className="flex justify-between items-center">
              <p className="text-sm text-muted-foreground">
                Download the template to see the required format
              </p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={downloadTemplate}
                disabled={!selectedSocietyId}
              >
                <Download className="h-4 w-4 mr-2" />
                Download Template
              </Button>
            </div>
            
            <div className="border-2 border-dashed rounded-md p-6 text-center">
              <input
                type="file"
                accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFileChange}
                className="hidden"
                id="csv-upload"
              />
              {file ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(2)} KB - {parsedData.length} records
                  </p>
                  <div className="flex space-x-2 justify-center">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setFile(null)}
                    >
                      Change File
                    </Button>
                    {parsedData.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handlePreview}
                      >
                        Preview Data
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-sm font-medium">
                      Drag and drop your CSV or XLSX file, or click to browse
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Maximum file size: 5MB
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => document.getElementById('csv-upload')?.click()}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Select File
                  </Button>
                </div>
              )}
            </div>
            
            {importErrors.length > 0 && (
              <div className="bg-red-50 p-4 rounded border border-red-200">
                <div className="flex items-center mb-2">
                  <AlertCircle className="h-4 w-4 text-red-500 mr-2" />
                  <h4 className="text-sm font-medium text-red-800">
                    Found {importErrors.length} errors in the CSV file
                  </h4>
                </div>
                <ul className="list-disc pl-5 text-xs text-red-700 space-y-1 max-h-32 overflow-y-auto">
                  {importErrors.slice(0, 5).map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                  {importErrors.length > 5 && (
                    <li>...and {importErrors.length - 5} more errors</li>
                  )}
                </ul>
              </div>
            )}
            
            <div className="text-sm text-muted-foreground space-y-2">
              <p>Bulk import will:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Add all members from the CSV to this society</li>
                <li>For members with email addresses, create login accounts automatically with secure passwords</li>
                <li>Skip duplicates if they exist</li>
              </ul>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isLoading || isUploading}>
              Cancel
            </Button>
            <Button 
              onClick={handleImport} 
              disabled={!file || !selectedSocietyId || isLoading || isUploading || parsedData.length === 0 || importErrors.length > 0}
            >
              {isLoading 
                ? 'Importing...' 
                : isUploading 
                  ? 'Creating user accounts...' 
                  : 'Import Members'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Preview Dialog */}
      <AlertDialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <AlertDialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <AlertDialogHeader>
            <AlertDialogTitle>Preview Import Data</AlertDialogTitle>
            <AlertDialogDescription>
              Showing {parsedData.length} records that will be imported
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          <div className="overflow-auto flex-grow my-4">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-muted sticky top-0">
                <tr>
                  <th className="border px-2 py-1 text-left">Flat #</th>
                  <th className="border px-2 py-1 text-left">Wing</th>
                  <th className="border px-2 py-1 text-left">Owner Name</th>
                  <th className="border px-2 py-1 text-left">Phone</th>
                  <th className="border px-2 py-1 text-left">Email</th>
                  <th className="border px-2 py-1 text-left">Type</th>
                  <th className="border px-2 py-1 text-left">Tenant</th>
                </tr>
              </thead>
              <tbody>
                {parsedData.slice(0, 100).map((row, index) => (
                  <tr key={index} className={index % 2 === 0 ? 'bg-background' : 'bg-muted/30'}>
                    <td className="border px-2 py-1">{row.flat_number}</td>
                    <td className="border px-2 py-1">{row.wing_building_no}</td>
                    <td className="border px-2 py-1">{row.flat_owner_name}</td>
                    <td className="border px-2 py-1">{row.phone}</td>
                    <td className="border px-2 py-1">{row.email}</td>
                    <td className="border px-2 py-1">{row.member_type || 'owner'}</td>
                    <td className="border px-2 py-1">{row.tenant_name || '-'}</td>
                  </tr>
                ))}
                {parsedData.length > 100 && (
                  <tr>
                    <td colSpan={7} className="border px-2 py-1 text-center text-muted-foreground">
                      ...and {parsedData.length - 100} more records
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            <AlertDialogAction onClick={handleImport} disabled={isLoading || isUploading}>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Confirm Import
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default ImportMembersDialog;
