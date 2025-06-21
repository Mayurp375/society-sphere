
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Society } from '@/lib/database.types';
import { SocietyBankAccount } from '@/lib/database-operations-bank';
import { Upload } from 'lucide-react';

const bankAccountSchema = z.object({
  bank_name: z.string().min(2, { message: "Bank name must be at least 2 characters" }),
  account_number: z.string().min(8, { message: "Account number must be at least 8 characters" }),
  account_holder_name: z.string().min(2, { message: "Account holder name is required" }),
  ifsc_code: z.string().min(11, { message: "IFSC code must be 11 characters" }).max(11),
  account_type: z.enum(['savings', 'current', 'fd'], { required_error: "Please select account type" }),
  branch_name: z.string().min(2, { message: "Branch name is required" }),
  barcode_image: z.string().optional(),
  upi_id: z.string().optional(),
  is_primary: z.boolean().optional(),
});

interface BankAccountDialogProps {
  isOpen: boolean;
  onClose: () => void;
  society: Society | null;
  onSave: (data: z.infer<typeof bankAccountSchema>) => Promise<void>;
  isLoading: boolean;
  existingAccount?: SocietyBankAccount | null;
  accountCount: number;
}

const BankAccountDialog: React.FC<BankAccountDialogProps> = ({
  isOpen,
  onClose,
  society,
  onSave,
  isLoading,
  existingAccount,
  accountCount
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>('');

  const form = useForm<z.infer<typeof bankAccountSchema>>({
    resolver: zodResolver(bankAccountSchema),
    defaultValues: {
      bank_name: '',
      account_number: '',
      account_holder_name: '',
      ifsc_code: '',
      account_type: 'current',
      branch_name: '',
      barcode_image: '',
      upi_id: '',
      is_primary: false,
    },
  });

  useEffect(() => {
    if (existingAccount) {
      form.reset({
        bank_name: existingAccount.bank_name,
        account_number: existingAccount.account_number,
        account_holder_name: existingAccount.account_holder_name,
        ifsc_code: existingAccount.ifsc_code,
        account_type: existingAccount.account_type,
        branch_name: existingAccount.branch_name,
        barcode_image: existingAccount.barcode_image || '',
        upi_id: existingAccount.upi_id || '',
        is_primary: existingAccount.is_primary || false,
      });
      
      if (existingAccount.barcode_image) {
        setFilePreview(existingAccount.barcode_image);
      }
    } else {
      form.reset({
        bank_name: '',
        account_number: '',
        account_holder_name: '',
        ifsc_code: '',
        account_type: 'current',
        branch_name: '',
        barcode_image: '',
        upi_id: '',
        is_primary: false,
      });
      setSelectedFile(null);
      setFilePreview('');
    }
  }, [existingAccount, form]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      
      // Create preview URL for the selected file
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setFilePreview(result);
        form.setValue('barcode_image', result);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (values: z.infer<typeof bankAccountSchema>) => {
    try {
      await onSave(values);
      form.reset();
      setSelectedFile(null);
      setFilePreview('');
      onClose();
    } catch (error) {
      console.error('Error saving bank account:', error);
    }
  };

  const canAddMore = !existingAccount && accountCount >= 4;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {existingAccount ? 'Edit' : 'Add'} Bank Account Details
          </DialogTitle>
          <DialogDescription>
            {society ? `Manage bank account for ${society.name}` : 'Manage bank account details'}
            {!existingAccount && (
              <span className="block mt-1 text-sm">
                ({accountCount}/4 accounts added)
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        {canAddMore ? (
          <div className="py-4 text-center">
            <p className="text-red-600">Maximum 4 bank accounts allowed per society</p>
            <Button variant="outline" onClick={onClose} className="mt-4">
              Close
            </Button>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="bank_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bank Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter bank name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="account_holder_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Holder Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter account holder name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="account_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Number</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter account number" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="ifsc_code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>IFSC Code</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter IFSC code" maxLength={11} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="account_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select account type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="current">Current</SelectItem>
                        <SelectItem value="savings">Savings</SelectItem>
                        <SelectItem value="fd">Fixed Deposit</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="branch_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Branch Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter branch name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="upi_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>UPI ID</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter UPI ID (e.g., user@paytm)" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="barcode_image"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Barcode/QR Code Image</FormLabel>
                    <FormControl>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Input
                            type="file"
                            accept="image/*"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) {
                                setSelectedFile(file);
                                
                                const reader = new FileReader();
                                reader.onload = (e) => {
                                  const result = e.target?.result as string;
                                  setFilePreview(result);
                                  form.setValue('barcode_image', result);
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            className="hidden"
                            id="barcode-file-input"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => document.getElementById('barcode-file-input')?.click()}
                            className="flex items-center gap-2"
                          >
                            <Upload className="h-4 w-4" />
                            Browse Image
                          </Button>
                          <span className="text-sm text-muted-foreground">
                            {selectedFile?.name || 'No file selected'}
                          </span>
                        </div>
                        
                        {filePreview && (
                          <div className="mt-2">
                            <img 
                              src={filePreview} 
                              alt="Barcode preview" 
                              className="max-w-32 max-h-32 object-contain border rounded"
                            />
                          </div>
                        )}
                        
                        <Input
                          {...field}
                          placeholder="Or enter image URL directly"
                          className="mt-2"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="is_primary"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        id="is_primary"
                      />
                    </FormControl>
                    <FormLabel htmlFor="is_primary" className="mb-0 cursor-pointer">
                      Set as Primary Account
                    </FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={onClose} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving...' : existingAccount ? 'Update Account' : 'Save Account'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default BankAccountDialog;
