import {
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
  withGradleProperties,
  withProjectBuildGradle,
  withStringsXml,
} from "@expo/config-plugins";
import type { ExpoConfig, ConfigContext } from "expo/config";
import fs from "node:fs";
import path from "node:path";

const APP_VERSION_NAME = process.env.APP_VERSION_NAME || "1.0.0-beta.3";
const APP_VERSION_CODE = Number(process.env.APP_VERSION_CODE || "10003");

export const RELEASE_ARCHITECTURES = "armeabi-v7a,arm64-v8a";
export const RELEASE_GRADLE_PROPERTIES: Record<string, string> = {
  reactNativeArchitectures: RELEASE_ARCHITECTURES,
  "android.enableMinifyInReleaseBuilds": "true",
  "android.enableShrinkResourcesInReleaseBuilds": "true",
  "expo.gif.enabled": "false",
  "expo.useLegacyPackaging": "false",
};

// Persistently restricts Expo prebuild output to ARMv7/ARM64 (excluding x86/x86_64 emulator ABIs),
// enables R8 minification & resource shrinking, disables unused Fresco GIF decoding, and preserves
// 16KB-page-aligned JNI packaging.
function withReleaseOptimizations(config: ExpoConfig): ExpoConfig {
  return withGradleProperties(config, (cfg) => {
    const keys = new Set(Object.keys(RELEASE_GRADLE_PROPERTIES));
    cfg.modResults = cfg.modResults.filter(
      (item) => !(item.type === "property" && keys.has(item.key)),
    );
    for (const [key, value] of Object.entries(RELEASE_GRADLE_PROPERTIES)) {
      cfg.modResults.push({ type: "property", key, value });
    }
    return cfg;
  });
}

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

// Preserves expo.modules.haptics.arguments.** enum entries and fields under R8.
// Upstream expo-haptics@58.0.8 enums do not implement Enumerable, so ExpoModulesV2 logs a benign
// non-blocking startup notice without fragile node_modules patching.
function withR8KeepRules(config: ExpoConfig): ExpoConfig {
  return withDangerousMod(config, [
    "android",
    async (cfg) => {
      const proguardPath = path.join(cfg.modRequest.platformProjectRoot, "app", "proguard-rules.pro");
      const marker = "# Suraksha Setu R8 keep rules";
      const rules = [
        "",
        marker,
        "-keep enum expo.modules.haptics.arguments.** { *; }",
        "-keepclassmembers enum expo.modules.haptics.arguments.** {",
        "    public static **[] values();",
        "    public static ** valueOf(java.lang.String);",
        "}",
        "",
      ].join("\n");

      const existing = fs.existsSync(proguardPath) ? fs.readFileSync(proguardPath, "utf8") : "";
      if (!existing.includes(marker)) {
        fs.writeFileSync(proguardPath, `${existing.trimEnd()}\n${rules}`, "utf8");
      }
      return cfg;
    },
  ]);
}

const SHORTCUT_STRINGS_EN: Record<string, string> = {
  shortcut_sos_short: "SOS",
  shortcut_sos_long: "Open SOS confirmation",
  shortcut_fake_call_short: "Fake Call",
  shortcut_fake_call_long: "Start simulated call setup",
  shortcut_cyber_short: "Cyber Check",
  shortcut_cyber_long: "Check suspicious link or QR",
  shortcut_emergency_short: "Helplines",
  shortcut_emergency_long: "Emergency numbers directory",
};

const SHORTCUT_STRINGS_HI: Record<string, string> = {
  shortcut_sos_short: "SOS",
  shortcut_sos_long: "SOS पुष्टि स्क्रीन खोलें",
  shortcut_fake_call_short: "फ़ेक कॉल",
  shortcut_fake_call_long: "सिम्युलेटेड कॉल सेटअप खोलें",
  shortcut_cyber_short: "साइबर जाँच",
  shortcut_cyber_long: "संदिग्ध लिंक या QR जाँचें",
  shortcut_emergency_short: "हेल्पलाइन",
  shortcut_emergency_long: "आपातकालीन नंबर निर्देशिका",
};

const SHORTCUT_ICONS: Record<string, string> = {
  ic_shortcut_sos: `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#C62828" android:pathData="M12,2C6.48,2 2,6.48 2,12s4.48,10 10,10 10,-4.48 10,-10S17.52,2 12,2z"/>
  <path android:fillColor="#FFFFFF" android:pathData="M11,7h2v6h-2zM11,15h2v2h-2z"/>
</vector>`,
  ic_shortcut_fake_call: `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#003366" android:pathData="M6.62,10.79a15.05,15.05 0 0,0 6.59,6.59l2.2,-2.2a1,1 0 0,1 1.02,-0.24 11.36,11.36 0 0,0 3.57,0.57 1,1 0 0,1 1,1V20a1,1 0 0,1 -1,1A17,17 0 0,1 3,4a1,1 0 0,1 1,-1h3.5a1,1 0 0,1 1,1 11.36,11.36 0 0,0 0.57,3.57 1,1 0 0,1 -0.25,1.02l-2.2,2.2z"/>
</vector>`,
  ic_shortcut_cyber: `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#0B6E0B" android:pathData="M12,2L4,5v6.09c0,5.05 3.41,9.76 8,10.91 4.59,-1.15 8,-5.86 8,-10.91V5l-8,-3z"/>
  <path android:fillColor="#FFFFFF" android:pathData="M10.5,14.5l-2.5,-2.5 -1.4,1.4 3.9,3.9 7,-7 -1.4,-1.4z"/>
</vector>`,
  ic_shortcut_emergency: `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#003366" android:pathData="M19,3H5C3.9,3 3,3.9 3,5v14c0,1.1 0.9,2 2,2h14c1.1,0 2,-0.9 2,-2V5c0,-1.1 -0.9,-2 -2,-2z"/>
  <path android:fillColor="#FFFFFF" android:pathData="M18,13.5h-4.5V18h-3v-4.5H6v-3h4.5V6h3v4.5H18v3z"/>
</vector>`,
};

// Static Android launcher long-press shortcuts opening deep links strictly into confirmation screens.
// The SOS shortcut opens /sos (idle confirmation / guest screen) and NEVER triggers an alert automatically.
export const SHORTCUT_DEFINITIONS = [
  {
    id: "shortcut_sos",
    icon: "ic_shortcut_sos",
    shortLabel: "shortcut_sos_short",
    longLabel: "shortcut_sos_long",
    data: "surakshasetu://sos",
  },
  {
    id: "shortcut_fake_call",
    icon: "ic_shortcut_fake_call",
    shortLabel: "shortcut_fake_call_short",
    longLabel: "shortcut_fake_call_long",
    data: "surakshasetu://fake-call",
  },
  {
    id: "shortcut_cyber",
    icon: "ic_shortcut_cyber",
    shortLabel: "shortcut_cyber_short",
    longLabel: "shortcut_cyber_long",
    data: "surakshasetu://cyber",
  },
  {
    id: "shortcut_emergency",
    icon: "ic_shortcut_emergency",
    shortLabel: "shortcut_emergency_short",
    longLabel: "shortcut_emergency_long",
    data: "surakshasetu://emergency",
  },
] as const;

function withAndroidShortcuts(config: ExpoConfig): ExpoConfig {
  let next = withStringsXml(config, (cfg) => {
    const existing = cfg.modResults.resources.string ?? [];
    const filtered = existing.filter((item) => !item.$.name.startsWith("shortcut_"));
    for (const [name, value] of Object.entries(SHORTCUT_STRINGS_EN)) {
      filtered.push({ $: { name }, _: value });
    }
    cfg.modResults.resources.string = filtered;
    return cfg;
  });

  next = withDangerousMod(next, [
    "android",
    async (cfg) => {
      const resDir = path.join(cfg.modRequest.platformProjectRoot, "app", "src", "main", "res");
      const xmlDir = path.join(resDir, "xml");
      const drawableDir = path.join(resDir, "drawable");
      const valuesHiDir = path.join(resDir, "values-hi");
      fs.mkdirSync(xmlDir, { recursive: true });
      fs.mkdirSync(drawableDir, { recursive: true });
      fs.mkdirSync(valuesHiDir, { recursive: true });

      const hiStringsXml = [
        '<?xml version="1.0" encoding="utf-8"?>',
        "<resources>",
        ...Object.entries(SHORTCUT_STRINGS_HI).map(
          ([k, v]) => `    <string name="${k}">${v}</string>`,
        ),
        "</resources>",
        "",
      ].join("\n");
      fs.writeFileSync(path.join(valuesHiDir, "strings.xml"), hiStringsXml, "utf8");

      for (const [name, xml] of Object.entries(SHORTCUT_ICONS)) {
        fs.writeFileSync(path.join(drawableDir, `${name}.xml`), xml, "utf8");
      }

      const shortcutEntries = SHORTCUT_DEFINITIONS.map(
        (s) => `    <shortcut
        android:shortcutId="${s.id}"
        android:enabled="true"
        android:icon="@drawable/${s.icon}"
        android:shortcutShortLabel="@string/${s.shortLabel}"
        android:shortcutLongLabel="@string/${s.longLabel}">
        <intent
            android:action="android.intent.action.VIEW"
            android:targetPackage="com.surakshasetu.app"
            android:targetClass="com.surakshasetu.app.MainActivity"
            android:data="${s.data}" />
    </shortcut>`,
      ).join("\n");

      const shortcutsXml = [
        '<?xml version="1.0" encoding="utf-8"?>',
        '<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">',
        shortcutEntries,
        "</shortcuts>",
        "",
      ].join("\n");
      fs.writeFileSync(path.join(xmlDir, "shortcuts.xml"), shortcutsXml, "utf8");
      return cfg;
    },
  ]);

  next = withAndroidManifest(next, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    const mainActivity = app?.activity?.find(
      (act) =>
        act.$["android:name"] === ".MainActivity" ||
        act.$["android:name"] === "com.surakshasetu.app.MainActivity",
    );
    if (mainActivity) {
      const activityRecord = mainActivity as unknown as {
        "meta-data"?: Array<{ $: { "android:name": string; "android:resource"?: string } }>;
      };
      const metaList = activityRecord["meta-data"] ?? [];
      if (!metaList.some((m) => m.$["android:name"] === "android.app.shortcuts")) {
        metaList.push({
          $: {
            "android:name": "android.app.shortcuts",
            "android:resource": "@xml/shortcuts",
          },
        });
      }
      activityRecord["meta-data"] = metaList;
    }
    return cfg;
  });

  return next;
}

export default ({ config }: ConfigContext): ExpoConfig =>
  withReleaseOptimizations(
    withAndroidShortcuts(
      withR8KeepRules(
        withReleaseSigning(
          withPinnedAndroidSdk({
          ...config,
          name: "Suraksha Setu",
          slug: "suraksha-setu",
          version: APP_VERSION_NAME,
          orientation: "portrait",
          scheme: "surakshasetu",
          userInterfaceStyle: "automatic",
          icon: "./assets/icon.png",
          android: {
            package: "com.surakshasetu.app",
            versionCode: APP_VERSION_CODE,
            adaptiveIcon: {
              foregroundImage: "./assets/android-icon-foreground.png",
              backgroundColor: "#003366",
            },
            // Minimal runtime permissions — requested only on user action with Hindi/English rationale.
            // Never requests SEND_SMS, CALL_PHONE, or REQUEST_INSTALL_PACKAGES so calls/SMS/APK installs
            // always remain strictly under explicit OS user control.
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
              "android.permission.REQUEST_INSTALL_PACKAGES",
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
      ),
    ),
  ),
  );
