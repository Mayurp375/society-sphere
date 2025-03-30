
import { Phone } from 'lucide-react';
import PageLayout from '@/components/layout/PageLayout';

const EmergencyPage = () => {
  return (
    <PageLayout title="Emergency Contacts" icon={<Phone className="h-6 w-6" />}>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Access important emergency contact information.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-4">Society Security</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Name:</span>
                <span>Security Office</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Phone:</span>
                <span className="font-medium">+91 98765 43210</span>
              </div>
            </div>
          </div>
          
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-4">Fire Department</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Emergency:</span>
                <span className="font-medium">101</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Local Station:</span>
                <span className="font-medium">+91 98765 43211</span>
              </div>
            </div>
          </div>
          
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-4">Police</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Emergency:</span>
                <span className="font-medium">100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Local Station:</span>
                <span className="font-medium">+91 98765 43212</span>
              </div>
            </div>
          </div>
          
          <div className="bg-card rounded-lg border p-6">
            <h3 className="font-medium mb-4">Medical</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Ambulance:</span>
                <span className="font-medium">102</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Nearest Hospital:</span>
                <span className="font-medium">+91 98765 43213</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default EmergencyPage;
