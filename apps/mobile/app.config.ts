import type { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Suraksha Setu",
  slug: "suraksha-setu",
  version: "1.0.0",
  orientation: "portrait",
  scheme: "surakshasetu",
  userInterfaceStyle: "light",
  icon: "./assets/icon.png",
  android: {
    package: "com.surakshasetu.app",
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundColor: "#003366",
    },
    // Minimal runtime permissions — requested only on user action with Hindi/English rationale.
    // Never requests SEND_SMS or CALL_PHONE so all calls/SMS stay under explicit OS user control.
    permissions: [
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.CAMERA",
      "android.permission.VIBRATE",
      "android.permission.INTERNET",
      "android.permission.ACCESS_NETWORK_STATE",
    ],
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.surakshasetu.app",
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "Suraksha Setu uses your location to share emergency SOS coordinates, pin civic complaints, and find nearby emergency services.",
      NSCameraUsageDescription:
        "Suraksha Setu uses your camera to take civic complaint photos and decode QR codes safely in Cyber Suraksha Centre.",
      NSPhotoLibraryUsageDescription:
        "Suraksha Setu accesses your gallery when you choose a photo for a civic complaint.",
    },
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        image: "./assets/splash-icon.png",
        resizeMode: "contain",
        backgroundColor: "#003366",
      },
    ],
    "expo-sharing",
    "expo-secure-store",
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Suraksha Setu uses your location for SOS alerts, civic complaints, and nearby emergency services.",
      },
    ],
    [
      "expo-camera",
      {
        cameraPermission:
          "Suraksha Setu uses your camera for complaint photos and safe QR code decoding.",
        recordAudioAndroid: false,
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission:
          "Suraksha Setu lets you attach a photo from your phone to a civic complaint.",
        cameraPermission:
          "Suraksha Setu uses your camera to take a civic complaint photo.",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
});
