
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
  Upload,
  ExternalLink
} from 'lucide-react';

interface Advertisement {
  id: string;
  title: string;
  description: string;
  image_url?: string;
  website_url?: string;
  target_audience: 'all' | 'members' | 'managers' | 'committee';
  status: 'active' | 'inactive';
  start_date: string;
  end_date: string;
  location?: string;
  society_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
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

  const handleImageClick = (ad: Advertisement) => {
    if (ad.website_url) {
      window.open(ad.website_url, '_blank');
    }
  };

  // Show all advertisement slots (5 total)
  const allSlots = Array.from({ length: 5 }, (_, index) => {
    const ad = activeAds[index];
    return { ad, index };
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {allSlots.map(({ ad, index }) => (
          <Card key={ad?.id || `empty-${index}`} className="overflow-hidden relative min-h-[280px]">
            {ad ? (
              <>
                {/* Image Section */}
                {ad.image_url ? (
                  <div 
                    className={`h-32 overflow-hidden relative ${ad.website_url ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
                    onClick={() => handleImageClick(ad)}
                  >
                    <img 
                      src={ad.image_url} 
                      alt={ad.title}
                      className="w-full h-full object-cover"
                    />
                    {ad.website_url && (
                      <div className="absolute top-1 left-1 bg-black bg-opacity-50 rounded-full p-1">
                        <ExternalLink className="w-3 h-3 text-white" />
                      </div>
                    )}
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
                      {isExpired(ad.end_date) && (
                        <Badge variant="destructive" className="text-xs">Expired</Badge>
                      )}
                    </div>
                    
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {ad.description}
                    </p>
                    
                    <div className="flex flex-wrap gap-1">
                      <Badge className={getTargetAudienceBadge(ad.target_audience)} variant="secondary">
                        {ad.target_audience.charAt(0).toUpperCase() + ad.target_audience.slice(1)}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center text-xs text-muted-foreground space-x-2">
                      <div className="flex items-center">
                        <Calendar className="w-3 h-3 mr-1" />
                        {new Date(ad.end_date).toLocaleDateString()}
                      </div>
                      {ad.location && (
                        <div className="flex items-center">
                          <MapPin className="w-3 h-3 mr-1" />
                          {ad.location}
                        </div>
                      )}
                    </div>

                    {ad.website_url && (
                      <div className="flex items-center text-xs text-blue-600 hover:text-blue-800">
                        <ExternalLink className="w-3 h-3 mr-1" />
                        <span className="truncate">Website available</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </>
            ) : (
              /* Empty Slot */
              <div className="h-full flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 bg-gray-50">
                <div className="text-center">
                  <div className="w-12 h-12 mx-auto mb-3 bg-gray-200 rounded-full flex items-center justify-center">
                    <span className="text-lg font-bold text-gray-400">{index + 1}</span>
                  </div>
                  <p className="text-sm text-gray-500">Advertisement Slot</p>
                  <p className="text-xs text-gray-400 mt-1">Available for new ad</p>
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
      
      <div className="text-center text-sm text-muted-foreground">
        {activeAds.length} of 5 advertisement slots filled
      </div>
    </div>
  );
};

export default AdPreviewSection;
