
import { useEffect, useState } from 'react';

// Hook to detect if the app is running in Capacitor
export const useCapacitor = () => {
  const [isCapacitor, setIsCapacitor] = useState(false);
  
  useEffect(() => {
    // Check if window.Capacitor exists
    const checkCapacitor = () => {
      return !!(window as any).Capacitor;
    };
    
    setIsCapacitor(checkCapacitor());
  }, []);
  
  return { isCapacitor };
};

// Hook to detect if the app is running on a specific platform
export const usePlatform = () => {
  const [platform, setPlatform] = useState<'web' | 'android' | 'ios'>('web');
  const { isCapacitor } = useCapacitor();
  
  useEffect(() => {
    if (!isCapacitor) {
      setPlatform('web');
      return;
    }
    
    // Check platform
    const capacitor = (window as any).Capacitor;
    if (capacitor && capacitor.getPlatform) {
      const platformName = capacitor.getPlatform();
      if (platformName === 'android' || platformName === 'ios') {
        setPlatform(platformName);
      }
    }
  }, [isCapacitor]);
  
  return { platform, isNative: platform !== 'web' };
};
