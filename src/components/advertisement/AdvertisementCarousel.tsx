
import React, { useState, useEffect } from 'react';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
// The original import path for supabase client caused a resolution error.
// We will now initialize supabase directly within this component.
import { Card, CardContent } from '@/components/ui/card';
import type { CarouselApi } from '@/components/ui/carousel';
import { ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';



// Define the interface for an advertisement image, including optional metadata.
interface AdvertisementImage {
  name: string;
  publicUrl: string;
  websiteUrl?: string; // Optional URL the ad links to
  title?: string; // Optional title for the ad
}

interface AdvertisementCarouselProps {
  className?: string; // Optional class for styling the carousel container
}

const AdvertisementCarousel: React.FC<AdvertisementCarouselProps> = ({ className }) => {
  const [images, setImages] = useState<AdvertisementImage[]>([]); // State to hold the list of advertisement images
  const [currentIndex, setCurrentIndex] = useState(0); // State to track the currently displayed carousel item index
  const [isLoading, setIsLoading] = useState(true); // State to indicate if data is being loaded
  const [api, setApi] = useState<CarouselApi>(); // State to hold the carousel API instance

  // Effect hook to fetch advertisement images when the component mounts.
  useEffect(() => {
    fetchAdvertisementImages();
  }, []);

  // Effect hook to set up carousel API listeners.
  // This updates the currentIndex state whenever the carousel's selected item changes.
  useEffect(() => {
    if (!api) {
      return; // If API is not yet available, do nothing.
    }

    api.on("select", () => {
      setCurrentIndex(api.selectedScrollSnap()); // Update the current index based on carousel selection.
    });

    // Cleanup function: remove the event listener if the component unmounts or api changes.
    return () => {
      // api.off("select");
    };
  }, [api]);

  // Effect hook to implement auto-sliding for the carousel.
  // It advances to the next image every 5 seconds if there's more than one image.
  useEffect(() => {
    if (images.length > 1 && api) {
      const interval = setInterval(() => {
        const nextIndex = (currentIndex + 1) % images.length; // Calculate the next index, looping back to the start.
        api.scrollTo(nextIndex); // Scroll the carousel to the next item.
      }, 5000); // 5000 milliseconds = 5 seconds

      // Cleanup function: clear the interval if the component unmounts or dependencies change.
      return () => clearInterval(interval);
    }
  }, [images.length, currentIndex, api]); // Dependencies for this effect.

  // Function to fetch advertisement images from Supabase.
  const fetchAdvertisementImages = async () => {
    setIsLoading(true); // Set loading state to true.
    try {
      // Use a Map to store unique images by their public URL, prioritizing data from the 'advertisements' table.
      const allImagesMap = new Map<string, AdvertisementImage>();

      // 1. Fetch advertisements from the 'advertisements' table (primary source for metadata).
      const { data: advertisements, error: adsError } = await supabase
        .from('advertisements')
        .select('image_url, website_url, title')
        .eq('status', 'active') // Only fetch active advertisements.
        .not('image_url', 'is', null); // Ensure there is an image URL.

      if (adsError) {
        console.error('Error fetching advertisements:', adsError);
      }

      // If advertisements are found, populate the map with their data.
      if (advertisements) {
        advertisements.forEach(ad => {
          if (ad.image_url) {
            allImagesMap.set(ad.image_url, {
              name: ad.title || 'Advertisement', // Use title if available, otherwise a generic name.
              publicUrl: ad.image_url,
              websiteUrl: ad.website_url || undefined, // Set websiteUrl if present.
              title: ad.title || undefined // Set title if present.
            });
          }
        });
      }

      // 2. Fetch images from the 'advertisement-images' storage bucket for backward compatibility.
      //    These will only be added if their public URL is not already covered by an 'advertisement' table entry.
      const { data: storageFiles, error: storageError } = await supabase.storage
        .from('advertisement-images')
        .list('', {
          limit: 100, // Limit to 100 files.
          sortBy: { column: 'created_at', order: 'desc' } // Sort by creation date.
        });

      if (storageError) {
        console.error('Error fetching storage images:', storageError);
      }

      // If storage files are found, process them.
      if (storageFiles) {
        for (const file of storageFiles) {
          // Check if the file is a common image type.
          if (file.name.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
            const { data: urlData } = supabase.storage
              .from('advertisement-images')
              .getPublicUrl(file.name);

            // If the public URL from storage is NOT already in our map, add it.
            // This ensures that if an image exists in both sources, the 'advertisements' table data is prioritized.
            if (!allImagesMap.has(urlData.publicUrl)) {
              allImagesMap.set(urlData.publicUrl, {
                name: file.name, // Use the file name as the image name.
                publicUrl: urlData.publicUrl,
                // websiteUrl and title remain undefined for images sourced purely from storage.
              });
            }
          }
        }
      }

      // Convert the map values (unique AdvertisementImage objects) into an array and update the state.
      setImages(Array.from(allImagesMap.values()));
    } catch (error) {
      console.error('Error processing advertisement images:', error);
    } finally {
      setIsLoading(false); // Set loading state to false after fetching is complete.
    }
  };

  // Handler for image clicks. If a websiteUrl is present, it opens it in a new tab.
  const handleImageClick = (image: AdvertisementImage) => {
    if (image.websiteUrl) {
      window.open(image.websiteUrl, '_blank');
    }
  };

  // Render a loading spinner while images are being fetched.
  if (isLoading) {
    return (
      <div className={`flex items-center justify-center h-32 ${className}`}>
        <div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  // If no images are found after loading, render nothing.
  if (images.length === 0) {
    return null;
  }

  // Render the advertisement carousel.
  return (
    <div className={className}>
      <Carousel className="w-full" setApi={setApi}>
        <CarouselContent>
          {/* Map through the images and render each as a CarouselItem. */}
          {images.map((image, index) => (
            <CarouselItem key={image.name}>
              <Card className="border-0 shadow-none">
                <CardContent className="p-0">
                  <div
                    className={`relative overflow-hidden rounded-lg bg-muted ${image.websiteUrl ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
                    style={{
                      width: '100%',
                      height: '300px', // Fixed height for carousel items
                      aspectRatio: '16/9' // Maintain aspect ratio for consistent sizing
                    }}
                    onClick={() => handleImageClick(image)} // Handle clicks to open websiteUrl
                  >
                    <img
                      src={image.publicUrl}
                      alt={image.title || `Advertisement ${index + 1}`}
                      className="w-full h-full object-contain transition-transform duration-300 hover:scale-105"
                      style={{ objectPosition: 'center' }}
                      onError={(e) => {
                        console.error('Error loading image:', image.publicUrl);
                        e.currentTarget.style.display = 'none'; // Hide broken images
                      }}
                    />
                    {/* Display an external link icon if websiteUrl is present. */}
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
        {/* Render navigation buttons only if there's more than one image. */}
        {images.length > 1 && (
          <>
            <CarouselPrevious />
            <CarouselNext />
          </>
        )}
      </Carousel>

      {/* Dots indicator for carousel navigation. */}
      {images.length > 1 && (
        <div className="flex justify-center mt-4 space-x-2">
          {images.map((_, index) => (
            <button
              key={index}
              className={`w-2 h-2 rounded-full transition-colors ${
                index === currentIndex ? 'bg-primary' : 'bg-muted-foreground/30'
              }`}
              onClick={() => api?.scrollTo(index)} // Scroll to the clicked dot's index
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AdvertisementCarousel;
