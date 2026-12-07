/* eslint-disable react-hooks/exhaustive-deps */
import { getUser, registerDeviceToken } from "@/api/authThunks";
import { flushRecordingQueue } from "@/api/recordingQueueThunk";
import { getMyBadges } from "@/api/badgesThunk";
import BadgeUnlockWatcher from "@/components/match/BadgeUnlockWatcher";
import { Role } from "@/components/typings/apiResponse";
import "@/globals.css";
import { useColorScheme } from "@/hooks/useColorScheme";
import store, { persistor, useAppSelector } from "@/redux/store";
import { setupAxiosInterceptors } from "@/utils/SetUpAxiosInterceptors";
import {
  setPendingSession,
  consumePendingSession,
  consumeReturnRoute,
} from "@/utils/pendingDeepLink";
import { SignInPromptProvider } from "@/components/guest/SignInPrompt";
import {
  extractNotificationTarget,
  extractSessionIdFromMessage,
  notificationType,
  getPushToken,
} from "@/utils/pushNotifications";
import toastConfig from "@/utils/toast";
import Feather from "@expo/vector-icons/Feather";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import {
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  type RemoteMessage,
} from "@react-native-firebase/messaging";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Poppins_400Regular } from "@expo-google-fonts/poppins/400Regular";
import { Poppins_500Medium } from "@expo-google-fonts/poppins/500Medium";
import { Poppins_600SemiBold } from "@expo-google-fonts/poppins/600SemiBold";
import { Poppins_700Bold } from "@expo-google-fonts/poppins/700Bold";
import { useFonts } from "expo-font";
import * as Linking from "expo-linking";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as SplashScreen from "expo-splash-screen";
import "react-native-reanimated";
import Toast from "react-native-toast-message";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import ToastManager from "toastify-react-native";

setupAxiosInterceptors();
SplashScreen.preventAutoHideAsync();

/** Extract a session ID from a deep-link URL, or return null. */
function extractSessionId(url: string | null): string | null {
  if (!url) return null;
  const match = url.match(/\/sessions\/([^/?#]+)/);
  return match ? match[1] : null;
}

function AppNavigator() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const { isAuthenticated, isRegistered, isVerified } = useAppSelector(
    (state) => state.auth,
  );
  const splashHidden = useRef(false);
  // Referee taps saved on the phone but not yet sent (bad network, app
  // closed mid-match): send them on launch and whenever the app comes back.
  // Also check the login is still valid: an expired one gets the guest view
  // from read routes instead of a 401, so ask /user/profile, whose 401 signs
  // the user out and opens sign-in (see SetUpAxiosInterceptors).
  useEffect(() => {
    if (!isAuthenticated) return;
    store.dispatch(flushRecordingQueue());
    store.dispatch(getUser());
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      store.dispatch(flushRecordingQueue());
      store.dispatch(getUser());
    });
    return () => sub.remove();
  }, [isAuthenticated]);

  // True after the first auth effect has run its router.replace().
  // Before this point it is not safe to call router.push() from a Linking event.
  const navigatorReady = useRef(false);
  // Mount timestamp — used to filter Android cold-start duplicate events.
  const mountTime = useRef(Date.now());
  // URL captured by getInitialURL — used to deduplicate Android's duplicate events.
  const initialUrl = useRef<string | null>(null);

  const hideSplash = () => {
    if (splashHidden.current) return;
    splashHidden.current = true;
    SplashScreen.hideAsync().catch(() => {});
  };

  /**
   * Handle custom-scheme deep links only (i-one://sessions/{id}).
   * Universal https links are handled by app/sessions/[sessionId].tsx
   * via Expo Router's file-based routing — no manual handling needed here.
   */
  const handleDeepLink = (url: string | null) => {
    if (!url || !url.startsWith("i-one://")) return;

    const sessionId = extractSessionId(url);
    if (!sessionId) return;

    openSession(sessionId);
  };

  /**
   * Open a session now, or hold it until the navigator is ready. Guests
   * get the read-only session view; joining asks them to sign in.
   */
  const openSession = (sessionId: string) => {
    if (navigatorReady.current) {
      router.push({ pathname: "/joinsession", params: { sessionId } });
    } else {
      setPendingSession(sessionId);
    }
  };

  // Cold-start via custom scheme only (i-one://sessions/{id}).
  useEffect(() => {
    Linking.getInitialURL()
      .then((url) => {
        if (!url || !url.startsWith("i-one://")) return;
        initialUrl.current = url;
        const sessionId = extractSessionId(url);
        if (sessionId) setPendingSession(sessionId);
      })
      .catch(() => {});
  }, []);

  // Warm-start listener — custom scheme only.
  // Deduplicates Android's cold-start duplicate events using mount time.
  useEffect(() => {
    const sub = Linking.addEventListener("url", ({ url }) => {
      const isEarlyDuplicate =
        url === initialUrl.current && Date.now() - mountTime.current < 2000;
      if (isEarlyDuplicate) return;
      handleDeepLink(url);
    });
    return () => sub.remove();
  }, []);

  // Some notification types open their own screen (e.g. a referee invite);
  // everything else opens the session. Until the app is signed in and ready,
  // fall back to the session so the pending-session flow still works.
  const openNotification = (message: RemoteMessage | null | undefined) => {
    // A new badge: fetch badges and the watcher shows the pop-up.
    if (notificationType(message) === "BADGE_UNLOCKED") {
      if (store.getState().auth.isAuthenticated) store.dispatch(getMyBadges());
      return;
    }
    const target = extractNotificationTarget(message);
    if (
      target &&
      navigatorReady.current &&
      store.getState().auth.isAuthenticated
    ) {
      router.push(target);
      return;
    }
    const sessionId = extractSessionIdFromMessage(message);
    if (sessionId) openSession(sessionId);
  };

  // Push notifications: token refresh, foreground messages, and taps.
  useEffect(() => {
    const messaging = getMessaging();

    // App was killed and launched by tapping a notification.
    getInitialNotification(messaging)
      .then(openNotification)
      .catch(() => {});

    // App was in the background and a notification was tapped.
    const unsubscribeOpened = onNotificationOpenedApp(
      messaging,
      openNotification,
    );

    // FCM doesn't display notifications while the app is in the foreground.
    const unsubscribeMessage = onMessage(messaging, async (message) => {
      // Badge pop-up instead of a toast.
      if (notificationType(message) === "BADGE_UNLOCKED") {
        store.dispatch(getMyBadges());
        return;
      }
      const sessionId = extractSessionIdFromMessage(message);
      Toast.show({
        type: "success",
        props: {
          title: message.notification?.title,
          message: message.notification?.body ?? "",
          icon: <Feather name="bell" size={24} color="#065F46" />,
        },
        onPress:
          sessionId || extractNotificationTarget(message)
            ? () => {
                Toast.hide();
                openNotification(message);
              }
            : undefined,
      });
    });

    const unsubscribeRefresh = onTokenRefresh(messaging, (token) => {
      if (store.getState().auth.isAuthenticated) {
        store.dispatch(registerDeviceToken(token));
      }
    });

    return () => {
      unsubscribeOpened();
      unsubscribeMessage();
      unsubscribeRefresh();
    };
  }, []);

  // Auth-driven navigation — the single source of truth for routing.
  // Deferred via setTimeout(0) so the Stack is fully mounted before
  // any router.replace() fires.
  const firstAuthCheck = useRef(true);
  useEffect(() => {
    const isFirstCheck = firstAuthCheck.current;
    firstAuthCheck.current = false;

    const navigate = () => {
      if (!isAuthenticated) {
        // Signed out at launch: show onboarding (or sign-in for returning
        // users). Both have "Guest mode", which is what
        // App Store 5.1.1(v) needs. A shared session link opens straight
        // to that session as a guest instead. Later sign-outs navigate
        // themselves (logout → sign-in, account deleted → onboarding).
        if (isFirstCheck) {
          const pending = consumePendingSession();
          if (pending) {
            router.replace("/(tabs)");
            setTimeout(() => {
              router.push({
                pathname: "/joinsession",
                params: { sessionId: pending },
              });
            }, 300);
          } else {
            router.replace(
              isRegistered ? "/(onboarding)/signin" : "/(onboarding)",
            );
          }
        }
        hideSplash();
        navigatorReady.current = true;
        return;
      }

      const navigateByRole = (role?: string) => {
        if (role === Role.ADMIN) {
          router.replace("/admin/(tabs)");
        } else if (role === Role.USER) {
          router.replace("/(tabs)");
        } else if (isRegistered && !isVerified) {
          router.replace("/(onboarding)/verify");
        } else {
          router.replace("/(onboarding)/signin");
        }
      };

      const storedRole = store.getState().auth.user?.role;
      navigateByRole(storedRole);
      hideSplash();
      navigatorReady.current = true;

      // Register this device for push on login and on every launch while
      // signed in. Idempotent on the backend, never blocks navigation.
      getPushToken()
        .then((token) => {
          if (token) store.dispatch(registerDeviceToken(token));
          //   console.log("FCM token registration succeeded", token);
        })
        .catch((err) => console.log("FCM token registration failed", err));

      // Consume any pending deep-link session stored before login, or go
      // back to the screen a guest was on when asked to sign in.
      const pending = consumePendingSession();
      const returnTo = consumeReturnRoute();
      if (pending) {
        setTimeout(() => {
          router.push({
            pathname: "/joinsession",
            params: { sessionId: pending },
          });
        }, 300);
      } else if (
        returnTo &&
        storedRole === Role.USER &&
        returnTo.pathname !== "/"
      ) {
        setTimeout(() => {
          router.navigate({
            pathname: returnTo.pathname as any,
            params: returnTo.params,
          });
        }, 300);
      }
    };

    setTimeout(navigate, 0);
  }, [isAuthenticated]);

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: isDark ? "#000" : "#fff" },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen
          name="owner/tournament-booking/[bookingId]"
          options={{
            presentation: "transparentModal",
            animation: "fade",
            contentStyle: { backgroundColor: "transparent" },
          }}
        />
        {/* <Stack.Screen name="admin" />
      <Stack.Screen name="joinsession" />
      <Stack.Screen name="sessions" />
      <Stack.Screen name="captainjoinsession" />
      <Stack.Screen name="assigned" />
      <Stack.Screen name="reschedule-session" />
      <Stack.Screen name="payment-screens" />
      <Stack.Screen name="screens" />
      <Stack.Screen name="stats" />
      <Stack.Screen name="allfixtures" />
      <Stack.Screen name="fixtureDetails" />
      <Stack.Screen name="tournamentdetail" />
      <Stack.Screen name="tournamentteam" />
      <Stack.Screen name="teamboxes" />
      <Stack.Screen name="view-assigned-set" /> */}
      </Stack>
      {/* New-badge pop-up (e.g. 007), over whatever screen is open */}
      <BadgeUnlockWatcher />
    </>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  if (!loaded) {
    return null;
  }

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <GestureHandlerRootView
          style={{
            flex: 1,
            backgroundColor: colorScheme === "dark" ? "#000" : "#fff",
          }}
        >
          <BottomSheetModalProvider>
            <ThemeProvider
              value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
            >
              <SignInPromptProvider>
                <AppNavigator />
              </SignInPromptProvider>
              <StatusBar style="auto" />
              <Toast
                config={toastConfig}
                position="top"
                topOffset={50}
                visibilityTime={4000}
                autoHide
              />
            </ThemeProvider>
            <ToastManager />
          </BottomSheetModalProvider>
        </GestureHandlerRootView>
      </PersistGate>
    </Provider>
  );
}
