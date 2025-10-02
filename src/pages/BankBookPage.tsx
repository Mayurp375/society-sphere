import React from 'react';
import { Landmark } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const BankBookPage: React.FC = () => {
  return (
    <PageLayout title="Bank Book" icon={<Landmark />}>
      <Card>
        <CardHeader>
          <CardTitle>Bank Book</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Bank book functionality will be implemented here.
          </p>
        </CardContent>
      </Card>
    </PageLayout>
  );
};

export default BankBookPage;
