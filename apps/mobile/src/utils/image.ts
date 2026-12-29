import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";
import i18n from "@/i18n";

export interface PreparedPhoto {
  uri: string;
  width: number;
  height: number;
  mimeType: "image/jpeg";
}

// Compresses & resizes complaint photos to ≤ 1280px wide JPEG (re-encoding strips EXIF metadata)
// matching apps/api constraints (≤ 5 MB, JPEG/PNG/WebP magic bytes).
export async function compressComplaintPhoto(uri: string): Promise<PreparedPhoto> {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: 1280 } }],
    { compress: 0.78, format: ImageManipulator.SaveFormat.JPEG },
  );
  return {
    uri: result.uri,
    width: result.width,
    height: result.height,
    mimeType: "image/jpeg",
  };
}

export async function pickPhotoFromCamera(): Promise<PreparedPhoto | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      i18n.t("permissions.cameraTitle", { ns: "mobile" }),
      i18n.t("permissions.cameraBody", { ns: "mobile" }),
    );
    return null;
  }
  const picked = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    quality: 0.85,
    allowsEditing: false,
  });
  if (picked.canceled || !picked.assets?.[0]?.uri) return null;
  return compressComplaintPhoto(picked.assets[0].uri);
}

export async function pickPhotoFromGallery(): Promise<PreparedPhoto | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      i18n.t("permissions.galleryTitle", { ns: "mobile" }),
      i18n.t("permissions.galleryBody", { ns: "mobile" }),
    );
    return null;
  }
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 0.85,
    allowsEditing: false,
  });
  if (picked.canceled || !picked.assets?.[0]?.uri) return null;
  return compressComplaintPhoto(picked.assets[0].uri);
}
