import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Flame,
  PlusCircle,
  Shield,
  Sparkles,
  Store,
  Sun,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PipDenScene } from '@/components/PipDenScene';
import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import { getLevelInfo } from '@/domain/gamification';
import { useAppStore } from '@/store/useAppStore';
import {
  colors,
  getSudsColor,
  radius,
  shadows,
  spacing,
  typography,
} from '@/theme/tokens';
import { PipMood } from '@/types/models';

export default function HomeDenScreen() {
  const router = useRouter();
  const profile = useAppStore((s) => s.profile);
  const xp = useAppStore((s) => s.xp);
  const acorns = useAppStore((s) => s.acorns);
  const den = useAppStore((s) => s.den);
  const equippedOutfit = useAppStore((s) => s.equippedOutfit);
  const dailyGlow = useAppStore((s) => s.dailyGlow);
  const streak = useAppStore((s) => s.streak);
  const dailyQuests = useAppStore((s) => s.dailyQuests);
  const fearLadder = useAppStore((s) => s.fearLadder);
  const petPip = useAppStore((s) => s.petPip);

  const levelInfo = getLevelInfo(xp);

  const pipMood: PipMood =
    dailyGlow.value >= 75
      ? 'proud'
      : dailyGlow.value >= 40
        ? 'encouraging'
        : 'calm';

  // Pick a gentle suggested step from the user's Fear Ladder (preferring least-attempted easy/medium step)
  const suggestedStep =
    [...fearLadder].sort(
      (a, b) => a.attempts - b.attempts || a.targetSuds - b.targetSuds,
    )[0] ?? null;

  return (
    <ScreenShell>
      {/* Top Status Strip */}
      <View style={styles.statusRow}>
        <View style={styles.statPill}>
          <Flame size={16} color={colors.amber} />
          <Text style={styles.statText}>{streak.currentStreak}d</Text>
          <View style={styles.dividerDot} />
          <Shield size={14} color={colors.tealBlue} />
          <Text style={styles.statSubText}>{streak.shieldsAvailable}</Text>
        </View>

        <View style={styles.statPill}>
          <Sparkles size={15} color={colors.emerald} />
          <Text style={styles.statText}>Lv {levelInfo.level}</Text>
          <Text style={styles.statSubText}>· {xp} XP</Text>
        </View>

        <Pressable
          onPress={() => router.push('/shop')}
          style={[styles.statPill, styles.acornPill]}
          accessibilityRole="button"
          accessibilityLabel="Open Acorn Shop"
        >
          <Text style={styles.acornEmoji}>🌰</Text>
          <Text style={[styles.statText, { color: colors.amberLip }]}>
            {acorns}
          </Text>
        </Pressable>
      </View>

      {/* Greeting */}
      <View style={styles.greetingRow}>
        <View style={styles.greetingText}>
          <Text style={styles.greetingTitle}>
            Hi, {profile.displayName || 'Friend'}
          </Text>
          <Text style={styles.greetingSub}>
            Pip is a <Text style={styles.boldText}>{levelInfo.stageTitle}</Text> · Stage{' '}
            {levelInfo.pipStage}/4
          </Text>
        </View>
        <TactileButton
          label="Den Shop"
          variant="amber"
          size="sm"
          icon={<Store size={15} color="#FFFFFF" />}
          onPress={() => router.push('/shop')}
        />
      </View>

      {/* Pip's Interactive Cozy Den */}
      <PipDenScene
        den={den}
        mood={pipMood}
        stage={levelInfo.pipStage}
        outfit={equippedOutfit}
        onPetPip={() => {
          void petPip();
        }}
        petHint={
          dailyGlow.value >= 100
            ? 'Pip is glowing bright today! Tap Pip anytime to say hi.'
            : 'Tap Pip to pet (+10 Courage Glow) · Decorate the den in Shop'
        }
      />

      {/* Daily Courage Glow & Evolution Progress */}
      <View style={styles.card}>
        <View style={styles.glowHeader}>
          <View style={styles.glowLabelRow}>
            <Sun size={17} color={colors.gold} />
            <Text style={styles.cardTitle}>Pip’s Courage Glow</Text>
          </View>
          <Text style={styles.glowPercent}>{dailyGlow.value}%</Text>
        </View>
        <View style={styles.barBg}>
          <View
            style={[
              styles.barFill,
              {
                width: `${dailyGlow.value}%`,
                backgroundColor: colors.gold,
              },
            ]}
          />
        </View>
        <View style={styles.evoRow}>
          <Text style={styles.evoHint}>
            Next level: {levelInfo.xpIntoLevel}/{levelInfo.xpForNextLevel} XP
          </Text>
          <Text style={styles.evoHint}>Rest days are always guilt-free</Text>
        </View>
      </View>

      {/* Primary Action: Log a Brave Social Step */}
      <TactileButton
        label="Log a Brave Social Step"
        variant="emerald"
        size="lg"
        fullWidth
        icon={<PlusCircle size={20} color="#FFFFFF" />}
        onPress={() => router.push('/log-step')}
        style={styles.primaryCta}
      />

      {/* Today's Gentle Suggestion */}
      {suggestedStep ? (
        <View style={styles.card}>
          <View style={styles.suggestionHeader}>
            <Text style={styles.eyebrow}>GENTLE IDEA FOR TODAY</Text>
            <View
              style={[
                styles.sudsBadge,
                { backgroundColor: `${getSudsColor(suggestedStep.targetSuds)}20` },
              ]}
            >
              <Text
                style={[
                  styles.sudsBadgeText,
                  { color: getSudsColor(suggestedStep.targetSuds) },
                ]}
              >
                Comfort {suggestedStep.targetSuds}
              </Text>
            </View>
          </View>
          <Text style={styles.suggestionTitle}>{suggestedStep.title}</Text>
          <Text style={styles.suggestionDesc}>{suggestedStep.description}</Text>
          <View style={styles.suggestionActions}>
            <TactileButton
              label="Try or Log This Step"
              variant="teal"
              size="sm"
              onPress={() =>
                router.push({
                  pathname: '/log-step',
                  params: { ladderItemId: suggestedStep.id },
                })
              }
            />
            <TactileButton
              label="All Ideas"
              variant="outline"
              size="sm"
              onPress={() => router.push('/(tabs)/steps')}
            />
          </View>
        </View>
      ) : null}

      {/* Daily Quests */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Today’s Gentle Quests</Text>
        <View style={styles.questsList}>
          {dailyQuests.map((quest) => {
            const done = quest.progress >= quest.target;
            return (
              <View key={quest.id} style={styles.questRow}>
                <CheckCircle2
                  size={20}
                  color={done ? colors.emerald : colors.borderStrong}
                />
                <View style={styles.questInfo}>
                  <Text
                    style={[
                      styles.questTitle,
                      done && styles.questTitleDone,
                    ]}
                  >
                    {quest.title}
                  </Text>
                  <Text style={styles.questReward}>
                    +{quest.xpReward} XP · +10 🌰
                  </Text>
                </View>
                <Text style={styles.questProgress}>
                  {quest.progress}/{quest.target}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    ...shadows.card,
  },
  acornPill: {
    backgroundColor: colors.amberSoft,
    borderColor: '#F2CFAF',
  },
  acornEmoji: {
    fontSize: 14,
  },
  statText: {
    ...typography.caption,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  statSubText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  dividerDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.borderStrong,
    marginHorizontal: 2,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  greetingText: {
    flex: 1,
  },
  greetingTitle: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  greetingSub: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  boldText: {
    fontWeight: '700',
    color: colors.emerald,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    marginTop: spacing.md,
    ...shadows.card,
  },
  glowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  glowLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  glowPercent: {
    ...typography.h3,
    color: colors.goldLip,
  },
  barBg: {
    height: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.cardMuted,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  barFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  evoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  evoHint: {
    ...typography.caption,
    color: colors.textMuted,
  },
  primaryCta: {
    marginTop: spacing.lg,
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  eyebrow: {
    ...typography.label,
    color: colors.tealBlue,
  },
  sudsBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  sudsBadgeText: {
    ...typography.caption,
    fontWeight: '700',
  },
  suggestionTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  suggestionDesc: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  suggestionActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  questsList: {
    marginTop: spacing.md,
    gap: spacing.md,
  },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  questInfo: {
    flex: 1,
  },
  questTitle: {
    ...typography.body,
    color: colors.textPrimary,
  },
  questTitleDone: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  questReward: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  questProgress: {
    ...typography.caption,
    fontWeight: '800',
    color: colors.emerald,
  },
});
