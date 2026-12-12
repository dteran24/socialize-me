import { Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { useAppStore } from '@/store/useAppStore';
import { colors, spacing } from '@/theme/tokens';

export default function IndexGate() {
  const hydrated = useAppStore((s) => s.hydrated);
  const onboardingCompleted = useAppStore((s) => s.profile.onboardingCompleted);

  if (!hydrated) {
    return (
      <View style={styles.loading}>
        <PipMascot mood="calm" size={110} />
        <ActivityIndicator
          size="small"
          color={colors.emerald}
          style={styles.spinner}
        />
      </View>
    );
  }

  if (!onboardingCompleted) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)/home" />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    marginTop: spacing.lg,
  },
});
