import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.irontrench.tactics',
  appName: 'Iron Trench Tactics',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
