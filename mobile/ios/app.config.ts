import type { ConfigContext, ExpoConfig } from 'expo/config'

export default ({ config }: ConfigContext): ExpoConfig => {
  const googleServicesFile = process.env.TOBIX_GOOGLE_SERVICES_FILE;
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  const usbLocal = process.env.EXPO_PUBLIC_UNIBIX_USB_LOCAL === '1';
  const universalLinksEnabled = process.env.UNIBIX_IOS_UNIVERSAL_LINKS === '1';
  if (usbLocal && config.android?.package !== 'com.tobixtech.unibix.test') throw new Error('USB beta requires the private Android package');
  return {
    ...config,
    name: config.name ?? "TobixFuoye",
    slug: config.slug ?? "tobixfuoye-mobile",
    ...(usbLocal ? {plugins:[...(config.plugins ?? []), "./plugins/with-usb-loopback.js"]} : {}),
    ...(googleServicesFile ? { android: { ...config.android, googleServicesFile } } : {}),
    ...(universalLinksEnabled ? { ios: { ...config.ios, associatedDomains: ['applinks:app.tobixfuoye.com.ng'] } } : {}),
    ...(projectId ? { extra: { ...config.extra, eas: { projectId } } } : {}),
  };
};
