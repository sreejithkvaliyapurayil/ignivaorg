import type { CapacitorConfig } from '@capacitor/cli';

export default {
  appId: 'com.ignivagroup.irex',
  appName: 'I-REX',
  webDir: 'dist',
  plugins: { FirebaseAuthentication: { skipNativeAuth: true, providers: ['google.com'] } },
  ios: { contentInset: 'never' },
} satisfies CapacitorConfig;
