import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  replenishHomeNudgesIfNeeded,
  sampleForegroundNightLocationIfLearning,
} from '@/services/locationTasks';
import { useAppStore } from '@/store/useAppStore';
import { colors } from '@/theme/tokens';
import { configureNotificationHandler } from '@/utils/notifications';

interface PendingNotificationRoute {
  id: string;
  route: '/log-step' | '/(tabs)/home';
  ladderItemId?: string;
}

export default function RootLayout() {
  const router = useRouter();
  const hydrate = useAppStore((s) => s.hydrate);
  const hydrated = useAppStore((s) => s.hydrated);
  const onboardingCompleted = useAppStore((s) => s.profile.onboardingCompleted);
  const handledNotificationIdRef = useRef<string | null>(null);
  const [pendingRoute, setPendingRoute] =
    useState<PendingNotificationRoute | null>(null);

  const enqueueNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const id = response.notification.request.identifier;
      if (handledNotificationIdRef.current === id) return;
      handledNotificationIdRef.current = id;

      const data = response.notification.request.content.data as
        | { route?: unknown; ladderItemId?: unknown }
        | undefined;
      if (!data || typeof data.route !== 'string') return;

      if (data.route === '/log-step' || data.route === '/(tabs)/home') {
        const ladderItemId =
          typeof data.ladderItemId === 'string' ? data.ladderItemId : undefined;
        setPendingRoute({ id, route: data.route, ladderItemId });
      }
    },
    [],
  );

  useEffect(() => {
    if (!hydrated || !onboardingCompleted || !pendingRoute) return;
    const target = pendingRoute;
    setPendingRoute(null);
    if (target.route === '/log-step') {
      router.push({
        pathname: '/log-step',
        params: target.ladderItemId
          ? { ladderItemId: target.ladderItemId }
          : undefined,
      });
    } else {
      router.push('/(tabs)/home');
    }
    if (Platform.OS !== 'web') {
      try {
        Notifications.clearLastNotificationResponse();
      } catch {
        // Ignore if unavailable
      }
    }
  }, [hydrated, onboardingCompleted, pendingRoute, router]);

  useEffect(() => {
    configureNotificationHandler();
    void (async () => {
      await sampleForegroundNightLocationIfLearning();
      await replenishHomeNudgesIfNeeded();
      await hydrate();
    })();
  }, [hydrate]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void (async () => {
          await sampleForegroundNightLocationIfLearning();
          await replenishHomeNudgesIfNeeded();
          await hydrate();
        })();
      }
    });
    return () => sub.remove();
  }, [hydrate]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    try {
      const last = Notifications.getLastNotificationResponse();
      enqueueNotificationResponse(last);
    } catch {
      // Ignore if unavailable
    }

    const sub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        enqueueNotificationResponse(response);
      },
    );
    return () => sub.remove();
  }, [enqueueNotificationResponse]);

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
