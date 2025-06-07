
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Calendar } from 'lucide-react';

interface Advertisement {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  targetAudience: 'all' | 'members' | 'managers' | 'committee';
  status: 'active' | 'inactive' | 'expired';
  startDate: string;
  endDate: string;
  location?: string;
  expiresAt: string;
}

interface AdPreviewSectionProps {
  ads: Advertisement[];
}

export const AdPreviewSection: React.FC<AdPreviewSectionProps> = ({ ads }) => {
  const getTargetAudienceBadge = (audience: string) => {
    const colors = {
      all: 'bg-blue-100 text-blue-800',
      members: 'bg-green-100 text-green-800',
      managers: 'bg-purple-100 text-purple-800',
      committee: 'bg-orange-100 text-orange-800'
    };
    return colors[audience as keyof typeof colors] || colors.all;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Live Advertisement Preview</CardTitle>
        <p className="text-sm text-muted-foreground">
          Preview of active advertisements (Maximum 5 ads displayed)
        </p>
      </CardHeader>
      <CardContent>
        {ads.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No active advertisements to display
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ads.map((ad) => (
              <Card key={ad.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                {ad.imageUrl && (
                  <div className="h-32 w-full overflow-hidden">
                    <img 
                      src={ad.imageUrl} 
                      alt={ad.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <h3 className="font-semibold text-sm line-clamp-1">{ad.title}</h3>
                      <Badge className={getTargetAudienceBadge(ad.targetAudience)} size="sm">
                        {ad.targetAudience}
                      </Badge>
                    </div>
                    
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {ad.description}
                    </p>
                    
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <div className="flex items-center">
                        <Calendar className="w-3 h-3 mr-1" />
                        {new Date(ad.endDate).toLocaleDateString()}
                      </div>
                      {ad.location && (
                        <div className="flex items-center">
                          <MapPin className="w-3 h-3 mr-1" />
                          {ad.location}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        
        {ads.length > 0 && (
          <div className="mt-4 text-xs text-muted-foreground text-center">
            Showing {ads.length} of 5 maximum active advertisements
          </div>
        )}
      </CardContent>
    </Card>
  );
};
