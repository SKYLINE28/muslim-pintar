// Plain typed configuration object (zero build-time dependency on @capacitor/cli).
// License: GPL-3.0
const config = {
  appId: 'org.muslimpintar.app',
  appName: 'Muslim Pintar',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_prayer',
      sound: 'adhan_default.wav',
    },
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 600,
    },
  },
  android: {
    allowMixedContent: false,
  },
  ios: {
    contentInset: 'automatic',
  },
} as const;

export default config;
