import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'shop.scorptec.app',
  appName: 'Scorptec',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // The shop runs on Vercel API routes, so the app loads the live site.
    // The bundled dist folder stays in the APK as an offline fallback shell.
    url: 'https://www.scorptec.shop',
    allowNavigation: ['www.scorptec.shop', 'scorptec.shop'],
  },
};

export default config;
