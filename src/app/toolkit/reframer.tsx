import { useRouter } from 'expo-router';
import { Sparkles, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import { COGNITIVE_TRAPS } from '@/data/curriculum';
import { getLevelInfo } from '@/domain/gamification';
import { ActivityRewardSummary, useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';
import { CognitiveTrapId } from '@/types/models';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';

export default function ThoughtReframerScreen() {
  const router = useRouter();
  const xp = useAppStore((s) => s.xp);
  const equippedOutfit = useAppStore((s) => s.equippedOutfit);
  const reframeEntries = useAppStore((s) => s.reframeEntries);
  const saveThoughtReframe = useAppStore((s) => s.saveThoughtReframe);

  const [situation, setSituation] = useState('');
  const [automaticThought, setAutomaticThought] = useState('');
  const [selectedTraps, setSelectedTraps] = useState<CognitiveTrapId[]>([]);
  const [balancedThought, setBalancedThought] = useState('');
  const [reward, setReward] = useState<ActivityRewardSummary | null>(null);

  const levelInfo = getLevelInfo(xp);

  const toggleTrap = (id: CognitiveTrapId) => {
    void triggerSelectionHaptic();
    setSelectedTraps((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    );
  };

  const activePrompts = COGNITIVE_TRAPS.filter((t) =>
    selectedTraps.includes(t.id),
  );

  const canSave =
    automaticThought.trim().length > 0 && balancedThought.trim().length > 0;

  const handleSave = async () => {
    if (!canSave) return;
    const res = await saveThoughtReframe({
      situation: situation.trim() || 'Upcoming social moment',
      automaticThought: automaticThought.trim(),
      cognitiveTraps: selectedTraps,
      balancedThought: balancedThought.trim(),
    });
    void triggerSuccessHaptic();
    setReward(res);
  };

  if (reward) {
    return (
      <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.doneWrap}>
          <PipMascot
            mood="proud"
            stage={levelInfo.pipStage}
            outfit={equippedOutfit}
            size={146}
            speech="You just caught a thought trap and wrote a kinder, truer perspective!"
          />
          <Text style={styles.doneTitle}>Reframe Saved!</Text>
          <Text style={styles.doneSub}>
            +{reward.xpEarned + reward.bonusXp} XP · +{reward.acornsEarned} 🌰 ·
            +20% Courage Glow
          </Text>
          <View style={styles.savedQuoteCard}>
            <Text style={styles.eyebrow}>YOUR BALANCED THOUGHT</Text>
            <Text style={styles.savedQuote}>“{balancedThought.trim()}”</Text>
          </View>
          <TactileButton
            label="Back to Toolkit"
            variant="emerald"
            size="lg"
            fullWidth
            onPress={() => router.back()}
          />
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.headerRow}>
        <View style={styles.flexOne}>
          <Text style={styles.title}>Quick Thought Reframer</Text>
          <Text style={styles.subtitle}>
            Spot the anxious guess and build a grounded alternative
          </Text>
        </View>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <X size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>1. What is the situation? (Optional)</Text>
        <TextInput
          value={situation}
          onChangeText={setSituation}
          placeholder="e.g., Walking into a team lunch or texting a friend"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />

        <Text style={[styles.cardTitle, { marginTop: spacing.md }]}>
          2. What anxious thought popped up?
        </Text>
        <TextInput
          value={automaticThought}
          onChangeText={setAutomaticThought}
          placeholder="e.g., They’ll think I’m awkward if I don’t say something clever"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.multiline]}
          multiline
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>3. Spot any Thought Traps?</Text>
        <View style={styles.trapsWrap}>
          {COGNITIVE_TRAPS.map((trap) => {
            const active = selectedTraps.includes(trap.id);
            return (
              <Pressable
                key={trap.id}
                onPress={() => toggleTrap(trap.id)}
                style={[styles.trapChip, active && styles.trapChipActive]}
              >
                <Text
                  style={[styles.trapLabel, active && styles.trapLabelActive]}
                >
                  {trap.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activePrompts.length > 0 ? (
          <View style={styles.promptBox}>
            <View style={styles.promptHeader}>
              <Sparkles size={14} color={colors.lavender} />
              <Text style={styles.promptEyebrow}>GENTLE REALITY CHECK</Text>
            </View>
            {activePrompts.map((p) => (
              <Text key={p.id} style={styles.promptText}>
                • {p.reframePrompt}
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>4. Write a more balanced thought</Text>
        <TextInput
          value={balancedThought}
          onChangeText={setBalancedThought}
          placeholder="e.g., Most people appreciate warmth over perfection — I can just listen and be kind."
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.multiline]}
          multiline
        />
      </View>

      <TactileButton
        label="Save Balanced Thought (+12 🌰)"
        variant="lavender"
        size="lg"
        fullWidth
        disabled={!canSave}
        onPress={handleSave}
      />

      {reframeEntries.length > 0 ? (
        <View style={styles.historySection}>
          <Text style={styles.historyHeader}>Recent Reframes</Text>
          {reframeEntries.slice(0, 3).map((entry) => (
            <View key={entry.id} style={styles.historyCard}>
              <Text style={styles.historyOld}>Thought: “{entry.automaticThought}”</Text>
              <Text style={styles.historyNew}>Reframe: “{entry.balancedThought}”</Text>
            </View>
          ))}
        </View>
      ) : null}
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
  trapsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  trapChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.canvas,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  trapChipActive: {
    backgroundColor: colors.lavenderSoft,
    borderColor: colors.lavender,
  },
  trapLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  trapLabelActive: {
    color: colors.lavenderLip,
    fontWeight: '700',
  },
  promptBox: {
    marginTop: spacing.md,
    backgroundColor: colors.lavenderSoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
  promptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  promptEyebrow: {
    ...typography.label,
    color: colors.lavenderLip,
  },
  promptText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
  },
  historySection: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  historyHeader: {
    ...typography.h3,
    color: colors.textSecondary,
  },
  historyCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  historyOld: {
    ...typography.caption,
    color: colors.textMuted,
  },
  historyNew: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  doneWrap: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    gap: spacing.md,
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
  savedQuoteCard: {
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
    color: colors.lavender,
    marginBottom: spacing.xs,
  },
  savedQuote: {
    ...typography.body,
    color: colors.textPrimary,
    textAlign: 'center',
  },
});
