import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';

export default function ToolkitTabPlaceholder() {
  return (
    <ScreenShell>
      <Text style={styles.title}>Offline CBT Toolkit</Text>
      <Text style={styles.subtitle}>
        Quick calm & perspective resets whenever social nerves spike.
      </Text>

      <View style={styles.card}>
        <PipMascot
          mood="calm"
          size={112}
          speech="Coming in Step 7: 60-Second Calm Reset, Quick Thought Reframer, and 2-Minute Rumination Loop Closer."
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
});
