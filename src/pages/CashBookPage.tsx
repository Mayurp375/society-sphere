import React from 'react';
import { DollarSign } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const CashBookPage: React.FC = () => {
  return (
    <PageLayout title="Cash Book" icon={<DollarSign />}>
      <Card>
        <CardHeader>
          <CardTitle>Cash Book</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Cash book functionality will be implemented here.
          </p>
        </CardContent>
      </Card>
    </PageLayout>
  );
};

export default CashBookPage;
