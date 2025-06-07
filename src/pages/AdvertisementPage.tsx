
import React, { useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Image, 
  Eye, 
  EyeOff,
  Calendar,
  MapPin
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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

const AdvertisementPage: React.FC = () => {
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([
    {
      id: '1',
      title: 'Community Garden Initiative',
      description: 'Join us in creating a beautiful community garden for all residents to enjoy.',
      imageUrl: 'https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=400',
      targetAudience: 'all',
      status: 'active',
      startDate: '2024-06-01',
      endDate: '2024-12-31',
      location: 'Community Center',
      createdAt: '2024-06-01T10:00:00Z'
    },
    {
      id: '2',
      title: 'Annual Society Meeting',
      description: 'Important annual meeting to discuss society matters and budget planning.',
      targetAudience: 'members',
      status: 'active',
      startDate: '2024-06-15',
      endDate: '2024-06-15',
      location: 'Main Hall',
      createdAt: '2024-06-01T10:00:00Z'
    }
  ]);

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [formData, setFormData] = useState<{
    title: string;
    description: string;
    imageUrl: string;
    targetAudience: 'all' | 'members' | 'managers' | 'committee';
    status: 'active' | 'inactive';
    startDate: string;
    endDate: string;
    location: string;
  }>({
    title: '',
    description: '',
    imageUrl: '',
    targetAudience: 'all',
    status: 'active',
    startDate: '',
    endDate: '',
    location: ''
  });

  const handleCreateAd = () => {
    const newAd: Advertisement = {
      id: Date.now().toString(),
      ...formData,
      createdAt: new Date().toISOString()
    };
    setAdvertisements([newAd, ...advertisements]);
    setFormData({
      title: '',
      description: '',
      imageUrl: '',
      targetAudience: 'all',
      status: 'active',
      startDate: '',
      endDate: '',
      location: ''
    });
    setIsCreateDialogOpen(false);
  };

  const handleDeleteAd = (id: string) => {
    setAdvertisements(advertisements.filter(ad => ad.id !== id));
  };

  const toggleAdStatus = (id: string) => {
    setAdvertisements(advertisements.map(ad => 
      ad.id === id 
        ? { ...ad, status: ad.status === 'active' ? 'inactive' : 'active' }
        : ad
    ));
  };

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
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Advertisement Management</h1>
            <p className="text-muted-foreground">
              Create and manage advertisements for society members
            </p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create Advertisement
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Advertisement</DialogTitle>
                <DialogDescription>
                  Add a new advertisement for society members
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Advertisement title"
                  />
                </div>
                
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Advertisement description"
                    rows={3}
                  />
                </div>
                
                <div>
                  <Label htmlFor="imageUrl">Image URL (Optional)</Label>
                  <Input
                    id="imageUrl"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
                
                <div>
                  <Label htmlFor="targetAudience">Target Audience</Label>
                  <Select 
                    value={formData.targetAudience} 
                    onValueChange={(value: 'all' | 'members' | 'managers' | 'committee') => 
                      setFormData({ ...formData, targetAudience: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Users</SelectItem>
                      <SelectItem value="members">Members Only</SelectItem>
                      <SelectItem value="managers">Managers Only</SelectItem>
                      <SelectItem value="committee">Committee Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="endDate">End Date</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="location">Location (Optional)</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Event location"
                  />
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateAd}>Create Advertisement</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-6">
          {advertisements.map((ad) => (
            <Card key={ad.id} className="overflow-hidden">
              <div className="flex">
                {ad.imageUrl && (
                  <div className="w-48 h-32 flex-shrink-0">
                    <img 
                      src={ad.imageUrl} 
                      alt={ad.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="flex-1 p-6">
                  <CardHeader className="p-0 pb-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-xl">{ad.title}</CardTitle>
                        <div className="flex items-center space-x-2 mt-2">
                          <Badge className={getTargetAudienceBadge(ad.targetAudience)}>
                            {ad.targetAudience.charAt(0).toUpperCase() + ad.targetAudience.slice(1)}
                          </Badge>
                          <Badge variant={ad.status === 'active' ? 'default' : 'secondary'}>
                            {ad.status === 'active' ? (
                              <>
                                <Eye className="w-3 h-3 mr-1" />
                                Active
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3 h-3 mr-1" />
                                Inactive
                              </>
                            )}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button size="sm" variant="outline">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => toggleAdStatus(ad.id)}
                        >
                          {ad.status === 'active' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleDeleteAd(ad.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <p className="text-muted-foreground mb-3">{ad.description}</p>
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        {new Date(ad.startDate).toLocaleDateString()} - {new Date(ad.endDate).toLocaleDateString()}
                      </div>
                      {ad.location && (
                        <div className="flex items-center">
                          <MapPin className="w-4 h-4 mr-1" />
                          {ad.location}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {advertisements.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <Image className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No Advertisements</h3>
              <p className="text-muted-foreground mb-4">
                Create your first advertisement to get started
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Advertisement
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default AdvertisementPage;
