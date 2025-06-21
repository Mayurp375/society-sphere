
import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

interface SocietyChargesTableProps {
  charges: Record<string, number>;
  chargePatterns: Record<string, boolean>;
}

const SocietyChargesTable = ({ charges, chargePatterns }: SocietyChargesTableProps) => {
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
    const isPerSqft = chargePatterns[key];
    const hasSquareFeetOption = ['maintenance_charge', 'sinking_charge', 'repairing_charge'].includes(key);
    
    if (!hasSquareFeetOption) {
      return null;
    }
    
    return (
      <Badge variant={isPerSqft ? "default" : "secondary"}>
        {isPerSqft ? "Per Sq.Ft" : "Fixed Amount"}
      </Badge>
    );
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Charge Type</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Calculation Method</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Object.entries(charges).map(([key, value]) => (
          <TableRow key={key}>
            <TableCell className="font-medium">
              {formatLabel(key)}
            </TableCell>
            <TableCell>
              {getChargeDisplayValue(key, value)}
            </TableCell>
            <TableCell>
              {getCalculationBadge(key) || <span className="text-muted-foreground">Fixed</span>}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default SocietyChargesTable;
