import NetInfo from "@react-native-community/netinfo";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { normalizeApiError, refreshNativeSession } from "@/api/client";
import { complaintsApi, usersApi } from "@/api/endpoints";
import { connectRealtime, disconnectRealtime } from "@/api/socket";
import { env } from "@/config/env";
import "@/i18n";
import i18n from "@/i18n";
import { loadNativeCredentials } from "@/security/secureStorage";
import { useNetwork } from "@/stores/network";
import { useOfflineQueue } from "@/stores/offlineQueue";
import { usePreferences } from "@/stores/preferences";
import { useSafetyGuides } from "@/stores/safetyGuides";
import { useSession } from "@/stores/session";
import { showToast, useToast } from "@/stores/toast";
import { useUpdateCentre } from "@/stores/updateCentre";
import { radii, spacing, useThemeColors } from "@/theme/tokens";

SplashScreen.preventAutoHideAsync().catch(() => {});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function ToastHost() {
  const current = useToast((s) => s.current);
  const c = useThemeColors();
  if (!current) return null;
  const bg = {
    info: c.isDark ? "#1E3A5F" : c.navy900,
    success: c.isDark ? "#166534" : c.green700,
    warning: c.isDark ? "#92400E" : c.amber700,
    error: c.sos,
  }[current.kind];
  return (
    <View pointerEvents="none" style={styles.toastContainer}>
      <View accessibilityRole="alert" style={[styles.toastBox, { backgroundColor: bg }]}>
        <Text style={[styles.toastText, { color: c.white }]}>{current.text}</Text>
      </View>
    </View>
  );
}

function AppBootstrap() {
  const router = useRouter();
  const segments = useSegments();

  const hydrated = usePreferences((s) => s.hydrated);
  const hasChosenLanguage = usePreferences((s) => s.hasChosenLanguage);
  const hydratePrefs = usePreferences((s) => s.hydrate);
  const hydrateBookmarks = useSafetyGuides((s) => s.hydrate);
  const hydrateUpdates = useUpdateCentre((s) => s.hydrate);
  const checkUpdateIfDue = useUpdateCentre((s) => s.checkIfDue);

  const sessionStatus = useSession((s) => s.status);
  const user = useSession((s) => s.user);
  const accessToken = useSession((s) => s.accessToken);
  const sessionEpoch = useSession((s) => s.epoch);
  const loadKnownAccounts = useSession((s) => s.loadKnownAccounts);
  const loadOfflineFallback = useSession((s) => s.loadOfflineFallback);
  const setOfflineFallback = useSession((s) => s.setOfflineFallback);
  const setGuest = useSession((s) => s.setGuest);
  const cacheContacts = useSession((s) => s.cacheContacts);

  const isConnected = useNetwork((s) => s.isConnected);
  const setConnected = useNetwork((s) => s.setConnected);

  const drafts = useOfflineQueue((s) => s.drafts);
  const hydrateForUser = useOfflineQueue((s) => s.hydrateForUser);
  const updateDraftUploadId = useOfflineQueue((s) => s.updateDraftUploadId);
  const removeDraft = useOfflineQueue((s) => s.removeDraft);
  const markDraftError = useOfflineQueue((s) => s.markDraftError);
  const setSyncing = useOfflineQueue((s) => s.setSyncing);

  // 1. Hydrate UI preferences + bookmarks + update cache + session + NetInfo listener once at startup
  useEffect(() => {
    let active = true;
    const unsubNet = NetInfo.addEventListener((state) => {
      setConnected(Boolean(state.isConnected));
    });

    (async () => {
      await Promise.all([hydratePrefs(), hydrateBookmarks(), hydrateUpdates()]);
      await loadKnownAccounts();

      if (env.useMocks) {
        if (active) await setGuest();
      } else if (env.flags.nativeAuth) {
        const creds = await loadNativeCredentials();
        if (creds?.refreshToken) {
          try {
            await refreshNativeSession();
          } catch (error) {
            const e = normalizeApiError(error);
            const fb = await loadOfflineFallback();
            if (fb.profile && active && (e.network || e.status >= 500)) {
              setOfflineFallback(fb.profile, fb.contacts);
            } else if (active) {
              await setGuest();
            }
          }
        } else if (active) {
          await setGuest();
        }
      } else {
        const fb = await loadOfflineFallback();
        if (fb.profile && !useNetwork.getState().isConnected && active) {
          setOfflineFallback(fb.profile, fb.contacts);
        } else if (active) {
          await setGuest();
        }
      }

      if (active) SplashScreen.hideAsync().catch(() => {});
    })();

    return () => {
      active = false;
      unsubNet();
    };
  }, []);

  // 1b. Bounded background GitHub update check (runs at most once per 24h when online; never installs silently)
  useEffect(() => {
    if (!hydrated || !isConnected || env.useMocks) return;
    checkUpdateIfDue().catch(() => {});
  }, [hydrated, isConnected, checkUpdateIfDue]);

  // 2. Language gate on very first launch
  useEffect(() => {
    if (!hydrated) return;
    const inWelcome = segments[0] === "welcome" || segments[0] === "tour";
    if (!hasChosenLanguage && !inWelcome) {
      router.replace("/welcome");
    }
  }, [hydrated, hasChosenLanguage, segments, router]);

  // Clear account-scoped query results immediately on an explicit session change.
  useEffect(() => {
    queryClient.clear();
    disconnectRealtime();
  }, [sessionEpoch]);

  // 3. Hydrate account-bound offline drafts + refresh cached SOS contacts + connect Socket.IO
  useEffect(() => {
    if (sessionStatus === "authed" && user && accessToken) {
      hydrateForUser(user.id);
      if (user.role === "citizen") {
        usersApi
          .contacts()
          .then((list) => {
            if (useSession.getState().user?.id === user.id) return cacheContacts(list);
          })
          .catch(() => {});
      }
      const sock = connectRealtime();
      if (sock) {
        const invalidateSos = () => {
          queryClient.invalidateQueries({ queryKey: ["sos"] });
          queryClient.invalidateQueries({ queryKey: ["portal"] });
        };
        const invalidateComplaints = () => {
          queryClient.invalidateQueries({ queryKey: ["complaints"] });
          queryClient.invalidateQueries({ queryKey: ["portal"] });
        };
        const invalidateNotifications = () => {
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
        };
        const refetchScoped = () => {
          invalidateSos();
          invalidateComplaints();
          invalidateNotifications();
        };
        sock.on("connect", refetchScoped);
        sock.on("sos:new", invalidateSos);
        sock.on("sos:location", invalidateSos);
        sock.on("sos:updated", invalidateSos);
        sock.on("sos:acknowledged", invalidateSos);
        sock.on("complaint:new", invalidateComplaints);
        sock.on("complaint:updated", invalidateComplaints);
        sock.on("notification:new", invalidateNotifications);
        return () => {
          sock.off("connect", refetchScoped);
          sock.off("sos:new", invalidateSos);
          sock.off("sos:location", invalidateSos);
          sock.off("sos:updated", invalidateSos);
          sock.off("sos:acknowledged", invalidateSos);
          sock.off("complaint:new", invalidateComplaints);
          sock.off("complaint:updated", invalidateComplaints);
          sock.off("notification:new", invalidateNotifications);
        };
      }
    } else if (sessionStatus === "guest" || sessionStatus === "expired") {
      disconnectRealtime();
      queryClient.clear();
    }
  }, [sessionStatus, user?.id, accessToken]);

  // 4. Automatic offline complaint queue sync when connectivity & auth return
  useEffect(() => {
    if (!isConnected || sessionStatus !== "authed" || !user || user.role !== "citizen") return;
    if (drafts.length === 0 || useOfflineQueue.getState().syncing) return;

    let cancelled = false;
    const epoch = useSession.getState().epoch;
    const ownsDraft = (id: string) =>
      useSession.getState().epoch === epoch && useSession.getState().user?.id === id;
    (async () => {
      setSyncing(true);
      try {
        for (const draft of drafts) {
          if (cancelled || !ownsDraft(draft.userId)) break;
          try {
            let uploadId = draft.uploadId;
            if (!uploadId && draft.photoUri) {
              const classified = await complaintsApi.classify(draft.photoUri);
              if (!ownsDraft(draft.userId)) break;
              uploadId = classified.uploadId;
              await updateDraftUploadId(draft.localId, uploadId);
            }
            if (!ownsDraft(draft.userId)) break;
            await complaintsApi.create(
              {
                uploadId,
                category: draft.category,
                description: draft.description,
                landmark: draft.landmark,
                location: draft.location,
                onBehalfOf: draft.onBehalfOf ?? undefined,
              },
              draft.idempotencyKey,
            );
            if (!ownsDraft(draft.userId)) break;
            await removeDraft(draft.localId);
            queryClient.invalidateQueries({ queryKey: ["complaints"] });
            showToast(i18n.t("offlineQueue.synced", { ns: "mobile" }), "success");
          } catch (err) {
            if (!ownsDraft(draft.userId)) break;
            await markDraftError(draft.localId, String(err));
          }
        }
      } finally {
        setSyncing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isConnected, sessionStatus, user?.id, drafts.length]);

  return null;
}

function RootNavigator() {
  const c = useThemeColors();
  return (
    <>
      <StatusBar style={c.isDark ? "light" : "light"} />
      <AppBootstrap />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          presentation: "card",
          contentStyle: { backgroundColor: c.canvas },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="welcome" options={{ animation: "fade" }} />
        <Stack.Screen name="tour" options={{ animation: "fade" }} />
        <Stack.Screen name="sos/index" options={{ presentation: "fullScreenModal" }} />
        <Stack.Screen name="sos/[id]" options={{ presentation: "fullScreenModal" }} />
        <Stack.Screen name="sos/done" />
        <Stack.Screen name="sos/practice" />
        <Stack.Screen name="fake-call" options={{ presentation: "fullScreenModal" }} />
        <Stack.Screen name="updates" />
        <Stack.Screen name="safety-guides" />
      </Stack>
      <ToastHost />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  toastContainer: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: 84,
    alignItems: "center",
    zIndex: 9999,
  },
  toastBox: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    maxWidth: 420,
    elevation: 4,
  },
  toastText: {
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
  },
});
