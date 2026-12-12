import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';

export default function StepsTabPlaceholder() {
  const router = useRouter();
  const fearLadder = useAppStore((s) => s.fearLadder);
  const missionLogs = useAppStore((s) => s.missionLogs);

  return (
    <ScreenShell>
      <Text style={styles.title}>Steps & Fear Ladder</Text>
      <Text style={styles.subtitle}>
        {fearLadder.length} personalized ideas ready · {missionLogs.length}{' '}
        brave steps logged
      </Text>

      <View style={styles.card}>
        <PipMascot
          mood="curious"
          size={112}
          speech="Step 6 & Step 7 unlock the full Brave Step Logger, custom Fear Ladder items, and your step timeline!"
        />
        <TactileButton
          label="Open Step Logger Preview"
          variant="emerald"
          fullWidth
          onPress={() => router.push('/log-step')}
          style={styles.btn}
        />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    ...shadows.card,
  },
  btn: {
    marginTop: spacing.lg,
  },
});
