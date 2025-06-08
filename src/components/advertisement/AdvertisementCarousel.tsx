
import React, { useState, useEffect } from 'react';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import type { CarouselApi } from '@/components/ui/carousel';
import { ExternalLink } from 'lucide-react';

interface AdvertisementCarouselProps {
  className?: string;
}

interface AdvertisementImage {
  name: string;
  publicUrl: string;
  websiteUrl?: string;
  title?: string;
}

const AdvertisementCarousel: React.FC<AdvertisementCarouselProps> = ({ className }) => {
  const [images, setImages] = useState<AdvertisementImage[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [api, setApi] = useState<CarouselApi>();

  useEffect(() => {
    fetchAdvertisementImages();
  }, []);

  // Set up carousel API
  useEffect(() => {
    if (!api) {
      return;
    }

    // Update currentIndex when carousel selection changes
    api.on("select", () => {
      setCurrentIndex(api.selectedScrollSnap());
    });
  }, [api]);

  // Auto-slide every 5 seconds
  useEffect(() => {
    if (images.length > 1 && api) {
      const interval = setInterval(() => {
        const nextIndex = (currentIndex + 1) % images.length;
        api.scrollTo(nextIndex);
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [images.length, currentIndex, api]);

  const fetchAdvertisementImages = async () => {
    try {
      // First get all active advertisements with their metadata
      const { data: advertisements, error: adsError } = await supabase
        .from('advertisements')
        .select('image_url, website_url, title')
        .eq('status', 'active')
        .not('image_url', 'is', null);

      if (adsError) {
        console.error('Error fetching advertisements:', adsError);
      }

      // Also get images from storage for backward compatibility
      const { data: storageFiles, error: storageError } = await supabase.storage
        .from('advertisement-images')
        .list('', {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' }
        });

      if (storageError) {
        console.error('Error fetching storage images:', storageError);
      }

      const imageUrls: AdvertisementImage[] = [];

      // Add images from advertisements table
      if (advertisements && advertisements.length > 0) {
        advertisements.forEach(ad => {
          if (ad.image_url) {
            imageUrls.push({
              name: ad.title || 'Advertisement',
              publicUrl: ad.image_url,
              websiteUrl: ad.website_url || undefined,
              title: ad.title || undefined
            });
          }
        });
      }

      // Add images from storage (for backward compatibility)
      if (storageFiles && storageFiles.length > 0) {
        const storageImageUrls = storageFiles
          .filter(file => file.name.match(/\.(jpg|jpeg|png|gif|webp)$/i))
          .map(file => {
            const { data: urlData } = supabase.storage
              .from('advertisement-images')
              .getPublicUrl(file.name);
            
            return {
              name: file.name,
              publicUrl: urlData.publicUrl
            };
          });
        
        imageUrls.push(...storageImageUrls);
      }

      setImages(imageUrls);
    } catch (error) {
      console.error('Error processing advertisement images:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageClick = (image: AdvertisementImage) => {
    if (image.websiteUrl) {
      window.open(image.websiteUrl, '_blank');
    }
  };

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center h-32 ${className}`}>
        <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (images.length === 0) {
    return null; // Don't show anything if no images
  }

  return (
    <div className={className}>
      <Carousel className="w-full" setApi={setApi}>
        <CarouselContent>
          {images.map((image, index) => (
            <CarouselItem key={image.name}>
              <Card className="border-0 shadow-none">
                <CardContent className="p-0">
                  <div 
                    className={`relative overflow-hidden rounded-lg ${image.websiteUrl ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
                    style={{ 
                      width: '100%', 
                      height: '375px', // Approximately 8x15cm converted to pixels (increased from 240px)
                      minHeight: '300px', // Increased from 180px
                      maxHeight: '450px'  // Increased from 300px
                    }}
                    onClick={() => handleImageClick(image)}
                  >
                    <img
                      src={image.publicUrl}
                      alt={image.title || `Advertisement ${index + 1}`}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      onError={(e) => {
                        console.error('Error loading image:', image.publicUrl);
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    {image.websiteUrl && (
                      <div className="absolute top-2 left-2 bg-black bg-opacity-50 rounded-full p-2">
                        <ExternalLink className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        {images.length > 1 && (
          <>
            <CarouselPrevious />
            <CarouselNext />
          </>
        )}
      </Carousel>
      
      {/* Dots indicator */}
      {images.length > 1 && (
        <div className="flex justify-center mt-4 space-x-2">
          {images.map((_, index) => (
            <button
              key={index}
              className={`w-2 h-2 rounded-full transition-colors ${
                index === currentIndex ? 'bg-primary' : 'bg-muted-foreground/30'
              }`}
              onClick={() => api?.scrollTo(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AdvertisementCarousel;
