
import React, { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Check, X, Edit } from 'lucide-react';

interface SocietyChargesTableProps {
  charges: Record<string, number>;
  chargePatterns: Record<string, boolean>;
  onSave: (charges: Record<string, number>, patterns: Record<string, boolean>) => Promise<void>;
  isLoading: boolean;
}

const SocietyChargesTable = ({ charges, chargePatterns, onSave, isLoading }: SocietyChargesTableProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedCharges, setEditedCharges] = useState<Record<string, number>>(charges);
  const [editedPatterns, setEditedPatterns] = useState<Record<string, boolean>>(chargePatterns);

  useEffect(() => {
    setEditedCharges(charges);
    setEditedPatterns(chargePatterns);
  }, [charges, chargePatterns]);

  const formatLabel = (key: string) => {
    if (key === 'interest_rate') {
      return 'Interest Rate';
    }
    return key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const getChargeDisplayValue = (key: string, value: number) => {
    if (key === 'interest_rate') {
      return `${value}%`;
    }
    const isPerSqft = chargePatterns[key];
    if (isPerSqft) {
      return `₹${value}/sq.ft`;
    }
    return `₹${value}`;
  };

  const getCalculationBadge = (key: string) => {
    if (key === 'interest_rate') {
      return <span className="text-muted-foreground">Fixed</span>;
    }
    
    const isPerSqft = chargePatterns[key];
    return (
      <Badge variant={isPerSqft ? "default" : "secondary"}>
        {isPerSqft ? "Per Sq.Ft" : "Fixed Amount"}
      </Badge>
    );
  };

  const hasCalculationMethodOption = (key: string) => {
    return key !== 'interest_rate';
  };

  const handleChargeChange = (key: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    setEditedCharges(prev => ({
      ...prev,
      [key]: numValue
    }));
  };

  const handlePatternChange = (key: string, value: string) => {
    const isPerSqft = value === 'sqft';
    setEditedPatterns(prev => ({
      ...prev,
      [key]: isPerSqft
    }));
    
    // Reset the amount to 0 when changing calculation method
    setEditedCharges(prev => ({
      ...prev,
      [key]: 0
    }));
  };

  const handleSave = async () => {
    await onSave(editedCharges, editedPatterns);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedCharges(charges);
    setEditedPatterns(chargePatterns);
    setIsEditing(false);
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  // Filter out outstanding_charge, sqft_rate, and maintenance_charge from the charges
  const filteredCharges = Object.entries(editedCharges).filter(([key]) => 
    key !== 'outstanding_charge' && key !== 'sqft_rate' && key !== 'maintenance_charge'
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div></div>
        {!isEditing ? (
          <Button onClick={handleEdit} variant="outline">
            <Edit className="h-4 w-4 mr-2" />
            Edit Charges
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={isLoading}>
              <Check className="h-4 w-4 mr-2" />
              Save
            </Button>
            <Button onClick={handleCancel} variant="outline">
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          </div>
        )}
      </div>
      
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Charge Type</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Calculation Method</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredCharges.map(([key, value]) => (
            <TableRow key={key}>
              <TableCell className="font-medium">
                {formatLabel(key)}
              </TableCell>
              <TableCell>
                {isEditing ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={value}
                      onChange={(e) => handleChargeChange(key, e.target.value)}
                      className="w-32"
                    />
                    <span className="text-sm text-muted-foreground">
                      {key === 'interest_rate' ? '%' : (editedPatterns[key] ? '/sq.ft' : '₹')}
                    </span>
                  </div>
                ) : (
                  getChargeDisplayValue(key, value)
                )}
              </TableCell>
              <TableCell>
                {isEditing && hasCalculationMethodOption(key) ? (
                  <Select
                    value={editedPatterns[key] ? 'sqft' : 'fixed'}
                    onValueChange={(value) => handlePatternChange(key, value)}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed">Fixed Amount</SelectItem>
                      <SelectItem value="sqft">Sq.ft wise</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  getCalculationBadge(key)
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default SocietyChargesTable;
