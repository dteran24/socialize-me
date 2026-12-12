import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { SudsSlider } from '@/components/SudsSlider';
import { TactileButton } from '@/components/TactileButton';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';
import { PipGrowthStage, PipMood } from '@/types/models';

const MOODS: PipMood[] = [
  'encouraging',
  'curious',
  'calm',
  'shy',
  'proud',
  'celebrating',
];

const MOOD_SPEECH: Record<PipMood, string> = {
  encouraging: 'Hi! I’m Pip. Ready to build social confidence one small step at a time?',
  curious: 'What if we treat awkwardness as an experiment instead of a test?',
  calm: 'Slow breath in… slow breath out. Notice 3 things in the room.',
  shy: 'Feeling nervous is totally human — we always start gentle.',
  proud: 'You showed up even with butterflies. That’s real courage!',
  celebrating: 'Woohoo! Reality was way kinder than fear predicted!',
};

export default function ComponentPreviewScreen() {
  const [moodIndex, setMoodIndex] = useState(0);
  const [stage, setStage] = useState<PipGrowthStage>(1);
  const [suds, setSuds] = useState(35);

  const mood = MOODS[moodIndex];

  const cycleMood = () => setMoodIndex((i) => (i + 1) % MOODS.length);
  const cycleStage = () =>
    setStage((s) => ((s % 4) + 1) as PipGrowthStage);

  return (
    <ScreenShell>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>SOCIALIZE ME · STEP 4 PREVIEW</Text>
        <Text style={styles.title}>Meet Pip the Fox</Text>
      </View>

      <View style={styles.card}>
        <PipMascot
          mood={mood}
          stage={stage}
          size={148}
          speech={MOOD_SPEECH[mood]}
        />
        <Text style={styles.metaText}>
          Mood: {mood} · Growth Stage {stage}/4
        </Text>
        <View style={styles.buttonRow}>
          <TactileButton
            label="Next Mood"
            variant="emerald"
            size="sm"
            onPress={cycleMood}
            style={styles.flexBtn}
          />
          <TactileButton
            label="Next Stage"
            variant="amber"
            size="sm"
            onPress={cycleStage}
            style={styles.flexBtn}
          />
        </View>
      </View>

      <View style={styles.card}>
        <SudsSlider
          value={suds}
          onChange={setSuds}
          label="How nervous does this feel?"
        />
      </View>

      <Text style={styles.footerNote}>
        Step 5 replaces this preview with 4-step Onboarding, Bottom Tabs, and the Winding Path Map.
      </Text>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  eyebrow: {
    ...typography.label,
    color: colors.emerald,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.hero,
    color: colors.textPrimary,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flexBtn: {
    flex: 1,
  },
  footerNote: {
    ...typography.bodySmall,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
