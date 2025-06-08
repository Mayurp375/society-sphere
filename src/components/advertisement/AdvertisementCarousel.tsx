
import React, { useState, useEffect } from 'react';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';

interface AdvertisementCarouselProps {
  className?: string;
}

interface AdvertisementImage {
  name: string;
  publicUrl: string;
}

const AdvertisementCarousel: React.FC<AdvertisementCarouselProps> = ({ className }) => {
  const [images, setImages] = useState<AdvertisementImage[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAdvertisementImages();
  }, []);

  // Auto-slide every 5 seconds
  useEffect(() => {
    if (images.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prevIndex) => 
          prevIndex === images.length - 1 ? 0 : prevIndex + 1
        );
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [images.length]);

  const fetchAdvertisementImages = async () => {
    try {
      const { data, error } = await supabase.storage
        .from('advertisement-images')
        .list('', {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' }
        });

      if (error) {
        console.error('Error fetching advertisement images:', error);
        return;
      }

      if (data && data.length > 0) {
        const imageUrls = data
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

        setImages(imageUrls);
      }
    } catch (error) {
      console.error('Error processing advertisement images:', error);
    } finally {
      setIsLoading(false);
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
      <Carousel className="w-full">
        <CarouselContent>
          {images.map((image, index) => (
            <CarouselItem key={image.name}>
              <Card className="border-0 shadow-none">
                <CardContent className="p-0">
                  <div 
                    className="relative overflow-hidden rounded-lg"
                    style={{ 
                      width: '100%', 
                      height: '240px', // Approximately 6-10cm converted to pixels
                      minHeight: '180px',
                      maxHeight: '300px'
                    }}
                  >
                    <img
                      src={image.publicUrl}
                      alt={`Advertisement ${index + 1}`}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      onError={(e) => {
                        console.error('Error loading image:', image.publicUrl);
                        e.currentTarget.style.display = 'none';
                      }}
                    />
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
              onClick={() => setCurrentIndex(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AdvertisementCarousel;
