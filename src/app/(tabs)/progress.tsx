import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { getLevelInfo } from '@/domain/gamification';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';

export default function ProgressTabPlaceholder() {
  const xp = useAppStore((s) => s.xp);
  const acorns = useAppStore((s) => s.acorns);
  const levelInfo = getLevelInfo(xp);

  return (
    <ScreenShell>
      <Text style={styles.title}>Your Progress</Text>
      <Text style={styles.subtitle}>
        Level {levelInfo.level} ({levelInfo.stageTitle}) · {xp} XP · {acorns} 🌰
      </Text>

      <View style={styles.card}>
        <PipMascot
          mood="proud"
          stage={levelInfo.pipStage}
          size={112}
          speech="Coming in Step 8: Fear vs. Reality chart, Mini-SPIN check-ins, Courage Badges, Reminders & Safety resources."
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
