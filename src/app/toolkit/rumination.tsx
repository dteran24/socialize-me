import { useRouter } from 'expo-router';
import { CheckCircle2, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import { getLevelInfo } from '@/domain/gamification';
import { ActivityRewardSummary, useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';
import { triggerSuccessHaptic } from '@/utils/haptics';

export default function RuminationBreakerScreen() {
  const router = useRouter();
  const xp = useAppStore((s) => s.xp);
  const equippedOutfit = useAppStore((s) => s.equippedOutfit);
  const saveRuminationRelease = useAppStore((s) => s.saveRuminationRelease);

  const [eventSummary, setEventSummary] = useState('');
  const [criticStory, setCriticStory] = useState('');
  const [friendPerspective, setFriendPerspective] = useState('');
  const [nextSmallKindness, setNextSmallKindness] = useState('');
  const [reward, setReward] = useState<ActivityRewardSummary | null>(null);

  const levelInfo = getLevelInfo(xp);

  const canClose =
    eventSummary.trim().length > 0 && friendPerspective.trim().length > 0;

  const handleCloseLoop = async () => {
    if (!canClose) return;
    const res = await saveRuminationRelease({
      eventSummary: eventSummary.trim(),
      criticStory: criticStory.trim() || 'Replaying a small moment harshly',
      friendPerspective: friendPerspective.trim(),
      nextSmallKindness:
        nextSmallKindness.trim() || 'Step away and do something comforting',
    });
    void triggerSuccessHaptic();
    setReward(res);
  };

  if (reward) {
    return (
      <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.doneWrap}>
          <PipMascot
            mood="calm"
            stage={levelInfo.pipStage}
            outfit={equippedOutfit}
            size={150}
            speech="Courtroom closed! You showed up, you’re human, and you’re allowed to let today rest."
          />
          <View style={styles.closedBadge}>
            <CheckCircle2 size={18} color={colors.emerald} />
            <Text style={styles.closedBadgeText}>Replay Loop Closed</Text>
          </View>
          <Text style={styles.doneTitle}>Letting It Go</Text>
          <Text style={styles.doneSub}>
            +{reward.xpEarned + reward.bonusXp} XP · +{reward.acornsEarned} 🌰 ·
            +20% Courage Glow
          </Text>
          {nextSmallKindness.trim() ? (
            <View style={styles.kindnessCard}>
              <Text style={styles.eyebrow}>NEXT SMALL KINDNESS</Text>
              <Text style={styles.kindnessText}>
                {nextSmallKindness.trim()}
              </Text>
            </View>
          ) : null}
          <TactileButton
            label="Return to Pip’s Den"
            variant="emerald"
            size="lg"
            fullWidth
            onPress={() => router.replace('/(tabs)/home')}
          />
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.headerRow}>
        <View style={styles.flexOne}>
          <Text style={styles.title}>Close the Replay Loop</Text>
          <Text style={styles.subtitle}>
            2-minute post-event rumination breaker (Clark & Wells CBT)
          </Text>
        </View>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <X size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>1. What moment is replaying in your head?</Text>
        <TextInput
          value={eventSummary}
          onChangeText={setEventSummary}
          placeholder="e.g., A slightly awkward goodbye after lunch"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />

        <Text style={[styles.cardTitle, { marginTop: spacing.md }]}>
          2. What is the harsh inner critic claiming? (Optional)
        </Text>
        <TextInput
          value={criticStory}
          onChangeText={setCriticStory}
          placeholder="e.g., They definitely noticed I stumbled over my words"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.multiline]}
          multiline
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          3. If a close friend told you this, what would you say?
        </Text>
        <TextInput
          value={friendPerspective}
          onChangeText={setFriendPerspective}
          placeholder="e.g., Nobody is grading you — they’re already thinking about dinner!"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.multiline]}
          multiline
        />

        <Text style={[styles.cardTitle, { marginTop: spacing.md }]}>
          4. One small kindness to shift your attention now
        </Text>
        <TextInput
          value={nextSmallKindness}
          onChangeText={setNextSmallKindness}
          placeholder="e.g., Make tea, put on a favorite song, or stretch for 1 minute"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
      </View>

      <TactileButton
        label="Close the Loop & Release (+12 🌰)"
        variant="amber"
        size="lg"
        fullWidth
        disabled={!canClose}
        onPress={handleCloseLoop}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  flexOne: { flex: 1 },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.canvas,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    ...typography.body,
    color: colors.textPrimary,
  },
  multiline: {
    minHeight: 82,
    textAlignVertical: 'top',
  },
  doneWrap: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  closedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.emeraldSoft,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  closedBadgeText: {
    ...typography.caption,
    color: colors.emeraldLip,
    fontWeight: '800',
  },
  doneTitle: {
    ...typography.hero,
    color: colors.textPrimary,
  },
  doneSub: {
    ...typography.h3,
    color: colors.emeraldLip,
    textAlign: 'center',
  },
  kindnessCard: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadows.card,
  },
  eyebrow: {
    ...typography.label,
    color: colors.amber,
    marginBottom: spacing.xs,
  },
  kindnessText: {
    ...typography.body,
    color: colors.textPrimary,
    textAlign: 'center',
  },
});
