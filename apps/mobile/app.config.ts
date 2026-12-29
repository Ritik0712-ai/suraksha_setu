import { withAppBuildGradle, withProjectBuildGradle } from "@expo/config-plugins";
import type { ExpoConfig, ConfigContext } from "expo/config";

const APP_VERSION_NAME = process.env.APP_VERSION_NAME || "1.0.0-beta.1";
const APP_VERSION_CODE = Number(process.env.APP_VERSION_CODE || "10001");

// Pins Android NDK 28.2.13676358 (installed locally) alongside Expo SDK 58's SDK 37 / Build Tools 37.0.0.
function withPinnedAndroidSdk(config: ExpoConfig): ExpoConfig {
  return withProjectBuildGradle(config, (cfg) => {
    const snippet = [
      "ext {",
      '  buildToolsVersion = "37.0.0"',
      "  compileSdkVersion = 37",
      "  targetSdkVersion = 36",
      '  ndkVersion = "28.2.13676358"',
      "}",
      "",
    ].join("\n");
    if (!cfg.modResults.contents.includes('ndkVersion = "28.2.13676358"')) {
      cfg.modResults.contents = cfg.modResults.contents.replace(
        'apply plugin: "expo-root-project"',
        `${snippet}apply plugin: "expo-root-project"`,
      );
    }
    return cfg;
  });
}

// Reads release signing credentials strictly from user-local Gradle properties or env vars.
// Never embeds keystore paths/passwords in git and refuses to fall back to debug.keystore for release builds.
function withReleaseSigning(config: ExpoConfig): ExpoConfig {
  return withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;

    const releaseSigningBlock = `
        release {
            def storeFilePath = project.findProperty("SURAKSHA_UPLOAD_STORE_FILE") ?: System.getenv("SURAKSHA_UPLOAD_STORE_FILE")
            def storePass = project.findProperty("SURAKSHA_UPLOAD_STORE_PASSWORD") ?: System.getenv("SURAKSHA_UPLOAD_STORE_PASSWORD")
            def keyAliasVal = project.findProperty("SURAKSHA_UPLOAD_KEY_ALIAS") ?: System.getenv("SURAKSHA_UPLOAD_KEY_ALIAS")
            def keyPass = project.findProperty("SURAKSHA_UPLOAD_KEY_PASSWORD") ?: System.getenv("SURAKSHA_UPLOAD_KEY_PASSWORD")
            if (storeFilePath && storePass && keyAliasVal && keyPass) {
                storeFile file(storeFilePath)
                storePassword storePass
                keyAlias keyAliasVal
                keyPassword keyPass
            }
        }`;

    if (!contents.includes("SURAKSHA_UPLOAD_STORE_FILE")) {
      contents = contents.replace(
        /signingConfigs\s*\{\s*\n(\s*debug\s*\{[^}]*\})/,
        `signingConfigs {\n$1${releaseSigningBlock}`,
      );
    }

    // Point buildTypes.release at signingConfigs.release and fail loudly if credentials are missing on release tasks.
    const releaseSigningAssign = `signingConfig signingConfigs.release
            gradle.startParameter.taskNames.each { t ->
                if (t.toLowerCase().contains("release") && !signingConfigs.release.storeFile) {
                    throw new GradleException("Missing release signing credentials (SURAKSHA_UPLOAD_*). Refusing to fall back to debug.keystore.")
                }
            }`;

    contents = contents.replace(
      /(buildTypes\s*\{[\s\S]*?^\s{8}release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/m,
      `$1${releaseSigningAssign}`,
    );

    cfg.modResults.contents = contents;
    return cfg;
  });
}

export default ({ config }: ConfigContext): ExpoConfig =>
  withReleaseSigning(
    withPinnedAndroidSdk({
      ...config,
      name: "Suraksha Setu",
      slug: "suraksha-setu",
      version: APP_VERSION_NAME,
      orientation: "portrait",
      scheme: "surakshasetu",
      userInterfaceStyle: "light",
      icon: "./assets/icon.png",
      android: {
        package: "com.surakshasetu.app",
        versionCode: APP_VERSION_CODE,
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
        blockedPermissions: [
          "android.permission.RECORD_AUDIO",
          "android.permission.SYSTEM_ALERT_WINDOW",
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
    }),
  );
