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
      console.log('Fetching advertisements...');
      // Get all active advertisements with image URLs from the database
      const { data: advertisements, error: adsError } = await supabase
        .from('advertisements')
        .select('id, image_url, website_url, title')
        .eq('status', 'active')
        .not('image_url', 'is', null)
        .neq('image_url', ''); // Also exclude empty strings

      if (adsError) {
        console.error('Error fetching advertisements:', adsError);
        setImages([]);
        return;
      }

      console.log('Fetched advertisements:', advertisements);

      if (!advertisements || advertisements.length === 0) {
        console.log('No advertisements found');
        setImages([]);
        return;
      }

      // Use a Map to track unique URLs and keep only the first occurrence
      const uniqueImagesMap = new Map<string, AdvertisementImage>();

      advertisements.forEach(ad => {
        if (ad.image_url && ad.image_url.trim() !== '') {
          // Normalize URL for comparison (remove trailing spaces, convert to lowercase)
          const normalizedUrl = ad.image_url.trim().toLowerCase();
          
          // Only add if this URL hasn't been seen before
          if (!uniqueImagesMap.has(normalizedUrl)) {
            uniqueImagesMap.set(normalizedUrl, {
              name: ad.title || 'Advertisement',
              publicUrl: ad.image_url.trim(), // Use original URL (not normalized)
              websiteUrl: ad.website_url || undefined,
              title: ad.title || undefined
            });
          }
        }
      });

      // Convert Map values to array
      const uniqueImages = Array.from(uniqueImagesMap.values());
      console.log('Unique images processed:', uniqueImages);
      setImages(uniqueImages);
    } catch (error) {
      console.error('Error processing advertisement images:', error);
      setImages([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageClick = (image: AdvertisementImage) => {
    console.log('Image clicked:', image);
    if (image.websiteUrl && image.websiteUrl.trim() !== '') {
      // Ensure the URL has a protocol, if not add https://
      let url = image.websiteUrl.trim();
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
      }
      
      console.log('Opening URL:', url);
      // Open the URL directly in a new tab
      try {
        window.open(url, '_blank', 'noopener,noreferrer');
      } catch (error) {
        console.error('Error opening URL:', error);
      }
    } else {
      console.log('No website URL available for this advertisement');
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
    console.log('No images to display');
    return null; // Don't show anything if no images
  }

  console.log('Rendering carousel with', images.length, 'images');

  return (
    <div className={className}>
      <Carousel className="w-full" setApi={setApi}>
        <CarouselContent>
          {images.map((image, index) => (
            <CarouselItem key={`${image.publicUrl}-${index}`}>
              <Card className="border-0 shadow-none">
                <CardContent className="p-0">
                  <div 
                    className={`relative overflow-hidden rounded-lg bg-muted ${image.websiteUrl ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
                    style={{ 
                      width: '100%', 
                      height: '300px',
                      aspectRatio: '16/9'
                    }}
                    onClick={() => handleImageClick(image)}
                  >
                    <img
                      src={image.publicUrl}
                      alt={image.title || `Advertisement ${index + 1}`}
                      className="w-full h-full object-contain transition-transform duration-300 hover:scale-105"
                      style={{ objectPosition: 'center' }}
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
