
import React from 'react';
import { Pencil, Trash2, CreditCard, QrCode, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SocietyBankAccount } from '@/lib/database-operations-bank';

interface BankAccountListProps {
  accounts: SocietyBankAccount[];
  onEdit: (account: SocietyBankAccount) => void;
  onDelete: (accountId: string) => void;
  isLoading?: boolean;
}

const BankAccountList: React.FC<BankAccountListProps> = ({
  accounts,
  onEdit,
  onDelete,
  isLoading = false
}) => {
  const getAccountTypeColor = (type: string) => {
    switch (type) {
      case 'savings': return 'bg-green-100 text-green-800';
      case 'current': return 'bg-blue-100 text-blue-800';
      case 'fd': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getAccountTypeName = (type: string) => {
    switch (type) {
      case 'savings': return 'Savings';
      case 'current': return 'Current';
      case 'fd': return 'Fixed Deposit';
      default: return type;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(2)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <Card className="text-center py-8">
        <CardContent>
          <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No bank accounts added yet</p>
          <p className="text-sm text-gray-400 mt-2">Add up to 4 bank accounts for this society</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {accounts.map((account) => (
        <Card key={account.id} className="border-l-4 border-l-blue-500">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold">
                {account.bank_name}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge className={getAccountTypeColor(account.account_type)}>
                  {getAccountTypeName(account.account_type)}
                </Badge>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(account)}
                    className="h-8 w-8 p-0"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(account.id)}
                    className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Account Holder</p>
                <p className="font-medium">{account.account_holder_name}</p>
              </div>
              <div>
                <p className="text-gray-600">Account Number</p>
                <p className="font-medium font-mono">
                  ****{account.account_number.slice(-4)}
                </p>
              </div>
              <div>
                <p className="text-gray-600">IFSC Code</p>
                <p className="font-medium font-mono">{account.ifsc_code}</p>
              </div>
              <div>
                <p className="text-gray-600">Branch</p>
                <p className="font-medium">{account.branch_name}</p>
              </div>
              
              {account.upi_id && (
                <div>
                  <p className="text-gray-600 flex items-center gap-1">
                    <Smartphone className="h-3 w-3" />
                    UPI ID
                  </p>
                  <p className="font-medium font-mono">{account.upi_id}</p>
                </div>
              )}
              
              {account.barcode_image && (
                <div>
                  <p className="text-gray-600 flex items-center gap-1">
                    <QrCode className="h-3 w-3" />
                    QR Code
                  </p>
                  <div className="mt-2">
                    <img 
                      src={account.barcode_image} 
                      alt="QR Code" 
                      className="w-20 h-20 object-contain border rounded"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
      
      {accounts.length < 10 && (
        <div className="text-center text-sm text-gray-500 py-2">
          You can add {10 - accounts.length} more bank account{accounts.length !== 3 ? 's' : ''} for this society
        </div>
      )}
    </div>
  );
};

export default BankAccountList;
