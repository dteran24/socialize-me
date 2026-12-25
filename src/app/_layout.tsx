import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '@/services/locationTasks';
import { replenishHomeNudgesIfNeeded } from '@/services/locationTasks';
import { useAppStore } from '@/store/useAppStore';
import { colors } from '@/theme/tokens';
import { configureNotificationHandler } from '@/utils/notifications';

export default function RootLayout() {
  const router = useRouter();
  const hydrate = useAppStore((s) => s.hydrate);
  const handledNotificationIdRef = useRef<string | null>(null);

  const handleNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const id = response.notification.request.identifier;
      if (handledNotificationIdRef.current === id) return;
      handledNotificationIdRef.current = id;

      const data = response.notification.request.content.data as
        | { route?: unknown; ladderItemId?: unknown }
        | undefined;
      if (!data || typeof data.route !== 'string') return;

      if (data.route === '/log-step') {
        const ladderItemId =
          typeof data.ladderItemId === 'string' ? data.ladderItemId : undefined;
        router.push({
          pathname: '/log-step',
          params: ladderItemId ? { ladderItemId } : undefined,
        });
      } else if (data.route === '/(tabs)/home') {
        router.push('/(tabs)/home');
      }
    },
    [router],
  );

  useEffect(() => {
    configureNotificationHandler();
    void (async () => {
      await replenishHomeNudgesIfNeeded();
      await hydrate();
    })();
  }, [hydrate]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void (async () => {
          await replenishHomeNudgesIfNeeded();
          await hydrate();
        })();
      }
    });
    return () => sub.remove();
  }, [hydrate]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void Notifications.getLastNotificationResponseAsync()
      .then((last) => handleNotificationResponse(last))
      .catch(() => {});

    const sub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        handleNotificationResponse(response);
      },
    );
    return () => sub.remove();
  }, [handleNotificationResponse]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="shop"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="log-step"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="toolkit/reset"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="toolkit/reframer"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="toolkit/rumination"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="safety"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
