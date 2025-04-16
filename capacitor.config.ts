
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.societysphere.app',
  appName: 'society-sphere',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    url: "https://91271359-83b5-4370-84de-2cc1f90368f3.lovableproject.com?forceHideBadge=true",
    cleartext: true
  },
};

export default config;
