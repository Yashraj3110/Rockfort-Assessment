import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  router,
  useRootNavigationState,
  useSegments,
} from "expo-router";
import { ActivityIndicator, View, useColorScheme } from "react-native";
import { useEffect, useState } from "react";
import { getStoredToken, subscribeAuth } from "@/services/session";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const segments = useSegments();
  const navigationState = useRootNavigationState();

  const [authLoaded, setAuthLoaded] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getStoredToken()
      .then((stored) => {
        if (active) {
          setToken(stored);
          setAuthLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setToken(null);
          setAuthLoaded(true);
        }
      });

    const unsubscribe = subscribeAuth((nextToken) => {
      setToken(nextToken);
      setAuthLoaded(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authLoaded || !navigationState?.key) return;

    const inLoginScreen = segments[0] === "login";

    if (!token && !inLoginScreen) {
      router.replace("/login");
    } else if (token && inLoginScreen) {
      router.replace("/(tabs)");
    }
  }, [authLoaded, token, segments, navigationState?.key]);

  if (!authLoaded) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F7F9FA",
        }}
      >
        <ActivityIndicator size="large" color="#087F75" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="services" />
        <Stack.Screen name="service/[id]" />
        <Stack.Screen name="booking" />
        <Stack.Screen name="booking/[id]" />
        <Stack.Screen name="addresses" />
      </Stack>
    </ThemeProvider>
  );
}
