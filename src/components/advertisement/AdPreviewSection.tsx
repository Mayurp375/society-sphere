
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Edit,
  Trash2,
  MoreVertical,
  Eye,
  EyeOff,
  Calendar,
  MapPin,
  Upload
} from 'lucide-react';

interface Advertisement {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  targetAudience: 'all' | 'members' | 'managers' | 'committee';
  status: 'active' | 'inactive';
  startDate: string;
  endDate: string;
  location?: string;
  createdAt: string;
}

interface AdPreviewSectionProps {
  advertisements: Advertisement[];
  onEdit: (ad: Advertisement) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onUploadImage: (id: string) => void;
}

const AdPreviewSection: React.FC<AdPreviewSectionProps> = ({
  advertisements,
  onEdit,
  onDelete,
  onToggleStatus,
  onUploadImage
}) => {
  const activeAds = advertisements.filter(ad => ad.status === 'active').slice(0, 5);

  const getTargetAudienceBadge = (audience: string) => {
    const colors = {
      all: 'bg-blue-100 text-blue-800',
      members: 'bg-green-100 text-green-800',
      managers: 'bg-purple-100 text-purple-800',
      committee: 'bg-orange-100 text-orange-800'
    };
    return colors[audience as keyof typeof colors] || colors.all;
  };

  const isExpired = (endDate: string) => {
    return new Date(endDate) < new Date();
  };

  if (activeAds.length === 0) {
    return (
      <Card className="p-8 text-center">
        <h3 className="text-lg font-semibold mb-2">No Active Advertisements</h3>
        <p className="text-muted-foreground">Create your first advertisement to see it here</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Active Advertisements ({activeAds.length}/5)</h2>
        <Badge variant="outline">Preview Section</Badge>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeAds.map((ad) => (
          <Card key={ad.id} className="overflow-hidden relative">
            {/* Image Section */}
            {ad.imageUrl ? (
              <div className="h-32 overflow-hidden">
                <img 
                  src={ad.imageUrl} 
                  alt={ad.title}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="h-32 bg-gray-100 flex items-center justify-center">
                <Upload className="w-8 h-8 text-gray-400" />
              </div>
            )}

            {/* 3-Dot Menu */}
            <div className="absolute top-2 right-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" size="sm" className="h-8 w-8 p-0">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onEdit(ad)}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onUploadImage(ad.id)}>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Image
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onToggleStatus(ad.id)}>
                    {ad.status === 'active' ? (
                      <>
                        <EyeOff className="w-4 h-4 mr-2" />
                        Deactivate
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4 mr-2" />
                        Activate
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => onDelete(ad.id)}
                    className="text-red-600"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <CardContent className="p-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <h3 className="font-semibold text-sm line-clamp-1">{ad.title}</h3>
                  {isExpired(ad.endDate) && (
                    <Badge variant="destructive" className="text-xs">Expired</Badge>
                  )}
                </div>
                
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {ad.description}
                </p>
                
                <div className="flex flex-wrap gap-1">
                  <Badge className={getTargetAudienceBadge(ad.targetAudience)} variant="secondary">
                    {ad.targetAudience.charAt(0).toUpperCase() + ad.targetAudience.slice(1)}
                  </Badge>
                </div>
                
                <div className="flex items-center text-xs text-muted-foreground space-x-2">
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
    </div>
  );
};

export default AdPreviewSection;
