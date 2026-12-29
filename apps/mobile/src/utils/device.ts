import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import * as SMS from "expo-sms";
import * as Speech from "expo-speech";
import { Platform, Share, Vibration } from "react-native";

// Native Android/iOS OS intent helpers.
// Safety rule: calls & SMS ALWAYS open the OS dialer/SMS app under explicit user control.
// Never sends silent SMS or places silent calls.

export async function openDialer(phoneNumber: string): Promise<boolean> {
  const clean = phoneNumber.replace(/[^\d+]/g, "");
  if (!clean) return false;
  const url = `tel:${clean}`;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function openSmsIntent(recipients: string[], body: string): Promise<boolean> {
  const valid = recipients.map((r) => r.replace(/[^\d+]/g, "")).filter(Boolean);
  if (valid.length === 0) return false;
  try {
    const available = await SMS.isAvailableAsync();
    if (available) {
      await SMS.sendSMSAsync(valid, body);
      return true;
    }
  } catch {
    // Fallback to OS sms: URI intent
  }
  const sep = Platform.OS === "ios" ? "&" : "?";
  const addr = valid.join(Platform.OS === "ios" ? "," : ";");
  const url = `sms:${addr}${sep}body=${encodeURIComponent(body)}`;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function openWhatsAppShare(text: string): Promise<boolean> {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return shareTextNative(text);
  }
}

export async function shareTextNative(text: string, title?: string): Promise<boolean> {
  try {
    await Share.share({ message: text, title });
    return true;
  } catch {
    return false;
  }
}

export async function openGoogleMapsDirections(lat: number, lng: number, label?: string): Promise<boolean> {
  const q = encodeURIComponent(label ? `${lat},${lng} (${label})` : `${lat},${lng}`);
  const url =
    Platform.OS === "android"
      ? `geo:${lat},${lng}?q=${q}`
      : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`)
      .then(() => true)
      .catch(() => false);
  }
}

export async function openExternalUrlManually(url: string): Promise<boolean> {
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function copyToClipboard(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
}

export function vibratePulse(pattern: number | number[] = 200): void {
  try {
    if (typeof pattern === "number") {
      Vibration.vibrate(pattern);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } else {
      Vibration.vibrate(pattern);
    }
  } catch {
    // Ignore on devices/simulators without vibrator
  }
}

export function stopVibration(): void {
  try {
    Vibration.cancel();
  } catch {
    // Ignore
  }
}

export function speakAloud(text: string, lang: "hi" | "en" = "hi", onDone?: () => void): void {
  try {
    Speech.stop();
    Speech.speak(text, {
      language: lang === "hi" ? "hi-IN" : "en-IN",
      rate: 0.94,
      onDone,
      onStopped: onDone,
      onError: onDone,
    });
  } catch {
    onDone?.();
  }
}

export function stopSpeaking(): void {
  try {
    Speech.stop();
  } catch {
    // Ignore
  }
}
