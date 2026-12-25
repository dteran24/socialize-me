import { useRouter } from 'expo-router';
import {
  Award,
  Bell,
  ChevronRight,
  Flame,
  Lock,
  RotateCcw,
  Shield,
  ShieldCheck,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { FearVsRealityChart } from '@/components/FearVsRealityChart';
import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import { BADGE_CATALOG } from '@/data/curriculum';
import { getLevelInfo } from '@/domain/gamification';
import { getMiniSpinTrend, interpretMiniSpin } from '@/domain/scoring';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';
import { MiniSpinAnswer } from '@/types/models';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import {
  cancelAllReminders,
  formatReminderTime,
  scheduleDailyReminder,
} from '@/utils/notifications';

const MINI_SPIN_ITEMS = [
  'Fear of embarrassment causes me to avoid doing things or speaking to people.',
  'I avoid activities in which I am the center of attention.',
  'Being embarrassed or looking stupid are among my worst fears.',
];

const REMINDER_PRESETS = [
  { label: '9:00 AM', hour: 9, minute: 0 },
  { label: '12:30 PM', hour: 12, minute: 30 },
  { label: '6:00 PM', hour: 18, minute: 0 },
  { label: '8:30 PM', hour: 20, minute: 30 },
];

export default function ProgressScreen() {
  const router = useRouter();
  const xp = useAppStore((s) => s.xp);
  const acorns = useAppStore((s) => s.acorns);
  const equippedOutfit = useAppStore((s) => s.equippedOutfit);
  const streak = useAppStore((s) => s.streak);
  const missionLogs = useAppStore((s) => s.missionLogs);
  const miniSpinHistory = useAppStore((s) => s.miniSpinHistory);
  const earnedBadges = useAppStore((s) => s.earnedBadges);
  const reminders = useAppStore((s) => s.reminders);

  const addMiniSpinEntry = useAppStore((s) => s.addMiniSpinEntry);
  const updateReminders = useAppStore((s) => s.updateReminders);
  const resetAllProgress = useAppStore((s) => s.resetAllProgress);

  const [retakingSpin, setRetakingSpin] = useState(false);
  const [spinAnswers, setSpinAnswers] = useState<
    [MiniSpinAnswer, MiniSpinAnswer, MiniSpinAnswer]
  >([2, 2, 2]);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const levelInfo = getLevelInfo(xp);
  const latestSpin =
    miniSpinHistory.length > 0
      ? miniSpinHistory[miniSpinHistory.length - 1]
      : null;
  const spinInfo = latestSpin ? interpretMiniSpin(latestSpin.total) : null;
  const spinTrend = getMiniSpinTrend(miniSpinHistory);
  const earnedIds = new Set(earnedBadges.map((b) => b.id));

  const setSpinAnswer = (idx: 0 | 1 | 2, val: MiniSpinAnswer) => {
    void triggerSelectionHaptic();
    setSpinAnswers((prev) => {
      const next = [...prev] as [MiniSpinAnswer, MiniSpinAnswer, MiniSpinAnswer];
      next[idx] = val;
      return next;
    });
  };

  const handleSaveSpin = async () => {
    await addMiniSpinEntry(spinAnswers[0], spinAnswers[1], spinAnswers[2]);
    void triggerSuccessHaptic();
    setRetakingSpin(false);
  };

  const handleToggleReminder = async (enabled: boolean) => {
    setReminderStatus(null);
    if (!enabled) {
      await cancelAllReminders();
      await updateReminders({ ...reminders, enabled: false });
      return;
    }
    const res = await scheduleDailyReminder(reminders.hour, reminders.minute);
    if (res.scheduled) {
      await updateReminders({ ...reminders, enabled: true });
      setReminderStatus(
        `Scheduled daily at ${formatReminderTime(reminders.hour, reminders.minute)}.`,
      );
    } else {
      await updateReminders({ ...reminders, enabled: false });
      setReminderStatus(res.reason ?? 'Could not enable reminders.');
    }
  };

  const handleSelectPreset = async (hour: number, minute: number) => {
    void triggerSelectionHaptic();
    if (reminders.enabled && Platform.OS !== 'web') {
      const res = await scheduleDailyReminder(hour, minute);
      await updateReminders({ ...reminders, enabled: res.scheduled, hour, minute });
      setReminderStatus(
        res.scheduled
          ? `Updated to ${formatReminderTime(hour, minute)}.`
          : (res.reason ?? null),
      );
    } else {
      await updateReminders({ ...reminders, hour, minute });
    }
  };

  const handleConfirmReset = async () => {
    await cancelAllReminders();
    await resetAllProgress();
    setConfirmReset(false);
    router.replace('/onboarding');
  };

  return (
    <ScreenShell>
      <Text style={styles.title}>Your Progress</Text>
      <Text style={styles.subtitle}>
        Every small step rewires fear and helps Pip evolve
      </Text>

      {/* Pip Evolution & Stats Summary */}
      <View style={styles.card}>
        <View style={styles.evoHeader}>
          <PipMascot
            mood="proud"
            stage={levelInfo.pipStage}
            outfit={equippedOutfit}
            size={84}
          />
          <View style={styles.evoMeta}>
            <Text style={styles.evoTitle}>
              Lv {levelInfo.level} · {levelInfo.stageTitle}
            </Text>
            <Text style={styles.evoSub}>
              Pip Stage {levelInfo.pipStage}/4 · {xp} Total XP · {acorns} 🌰
            </Text>
            <View style={styles.miniBarBg}>
              <View
                style={[
                  styles.miniBarFill,
                  { width: `${Math.round(levelInfo.progress * 100)}%` },
                ]}
              />
            </View>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{missionLogs.length}</Text>
            <Text style={styles.statLbl}>Brave Steps</Text>
          </View>
          <View style={styles.statBox}>
            <View style={styles.inlineIcon}>
              <Flame size={16} color={colors.amber} />
              <Text style={styles.statVal}>{streak.currentStreak}d</Text>
            </View>
            <Text style={styles.statLbl}>Streak</Text>
          </View>
          <View style={styles.statBox}>
            <View style={styles.inlineIcon}>
              <Shield size={15} color={colors.tealBlue} />
              <Text style={styles.statVal}>{streak.shieldsAvailable}</Text>
            </View>
            <Text style={styles.statLbl}>Shields</Text>
          </View>
        </View>
      </View>

      {/* Fear vs Reality Chart */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Fear vs. Reality</Text>
        <Text style={styles.cardSub}>
          Expected tension before a step compared to what actually happened
        </Text>
        <FearVsRealityChart logs={missionLogs} />
      </View>

      {/* Mini-SPIN Confidence Check-In */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>Confidence Check-In</Text>
          {latestSpin ? (
            <View style={styles.spinPill}>
              <Text style={styles.spinPillText}>{latestSpin.total}/12</Text>
            </View>
          ) : null}
        </View>

        {spinInfo ? (
          <>
            <Text style={styles.spinBand}>{spinInfo.title}</Text>
            <Text style={styles.cardSub}>{spinInfo.summary}</Text>
            {spinTrend ? (
              <Text style={styles.trendText}>
                Baseline {spinTrend.baseline}/12 → Latest {spinTrend.latest}/12 (
                {spinTrend.delta <= 0 ? spinTrend.delta : `+${spinTrend.delta}`}{' '}
                points)
              </Text>
            ) : null}
          </>
        ) : (
          <Text style={styles.cardSub}>
            Take a quick 3-item check-in to track your social confidence over
            time (non-diagnostic).
          </Text>
        )}

        {!retakingSpin ? (
          <TactileButton
            label={latestSpin ? 'Retake Check-In' : 'Take Check-In'}
            variant="teal"
            size="sm"
            onPress={() => setRetakingSpin(true)}
            style={{ marginTop: spacing.sm }}
          />
        ) : (
          <View style={styles.retakeBox}>
            {MINI_SPIN_ITEMS.map((q, idx) => {
              const qi = idx as 0 | 1 | 2;
              return (
                <View key={idx} style={styles.qBlock}>
                  <Text style={styles.qText}>
                    {idx + 1}. {q}
                  </Text>
                  <View style={styles.numRow}>
                    {([0, 1, 2, 3, 4] as MiniSpinAnswer[]).map((val) => {
                      const active = spinAnswers[qi] === val;
                      return (
                        <Pressable
                          key={val}
                          onPress={() => setSpinAnswer(qi, val)}
                          style={[
                            styles.numChip,
                            active && styles.numChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.numChipText,
                              active && { color: '#FFFFFF' },
                            ]}
                          >
                            {val}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
            <View style={styles.retakeActions}>
              <TactileButton
                label="Save Check-In"
                variant="emerald"
                size="sm"
                onPress={handleSaveSpin}
                style={styles.flexOne}
              />
              <TactileButton
                label="Cancel"
                variant="outline"
                size="sm"
                onPress={() => setRetakingSpin(false)}
              />
            </View>
          </View>
        )}
      </View>

      {/* Courage Badges */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Courage Badges ({earnedBadges.length}/{BADGE_CATALOG.length})
        </Text>
        <View style={styles.badgeGrid}>
          {BADGE_CATALOG.map((badge) => {
            const unlocked = earnedIds.has(badge.id);
            return (
              <View
                key={badge.id}
                style={[
                  styles.badgeTile,
                  unlocked && styles.badgeTileUnlocked,
                ]}
              >
                {unlocked ? (
                  <Award size={20} color={colors.goldLip} />
                ) : (
                  <Lock size={16} color={colors.textMuted} />
                )}
                <Text
                  style={[
                    styles.badgeTitle,
                    !unlocked && { color: colors.textMuted },
                  ]}
                >
                  {badge.title}
                </Text>
                <Text style={styles.badgeDesc}>{badge.description}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Gentle Daily Reminders */}
      <View style={styles.card}>
        <View style={styles.reminderHeader}>
          <View style={styles.inlineIcon}>
            <Bell size={18} color={colors.emerald} />
            <Text style={styles.cardTitle}>Daily Reminder</Text>
          </View>
          <Switch
            value={reminders.enabled}
            onValueChange={(v) => void handleToggleReminder(v)}
            disabled={Platform.OS === 'web'}
            trackColor={{ false: colors.border, true: colors.emerald }}
          />
        </View>
        <Text style={styles.cardSub}>
          {Platform.OS === 'web'
            ? 'Local reminders are supported on iOS & Android (Expo Go).'
            : `Preferred time: ${formatReminderTime(reminders.hour, reminders.minute)}`}
        </Text>
        {Platform.OS !== 'web' ? (
          <View style={styles.presetRow}>
            {REMINDER_PRESETS.map((p) => {
              const active =
                reminders.hour === p.hour && reminders.minute === p.minute;
              return (
                <Pressable
                  key={p.label}
                  onPress={() => void handleSelectPreset(p.hour, p.minute)}
                  style={[
                    styles.timeChip,
                    active && styles.timeChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.timeText,
                      active && { color: '#FFFFFF', fontWeight: '700' },
                    ]}
                  >
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {reminderStatus ? (
          <Text style={styles.reminderStatus}>{reminderStatus}</Text>
        ) : null}
      </View>

      {/* Safety & Crisis Resources Link */}
      <Pressable
        onPress={() => router.push('/safety')}
        style={styles.safetyRow}
      >
        <View style={styles.safetyIcon}>
          <ShieldCheck size={20} color={colors.tealBlue} />
        </View>
        <View style={styles.flexOne}>
          <Text style={styles.safetyTitle}>Safety & Crisis Resources</Text>
          <Text style={styles.safetySub}>
            988, Crisis Text Line (741741), international helplines & ADAA
          </Text>
        </View>
        <ChevronRight size={20} color={colors.textMuted} />
      </Pressable>

      {/* Guarded Reset Option */}
      <View style={styles.resetWrap}>
        {!confirmReset ? (
          <TactileButton
            label="Reset All Local Progress"
            variant="ghost"
            size="sm"
            icon={<RotateCcw size={14} color={colors.textMuted} />}
            onPress={() => setConfirmReset(true)}
          />
        ) : (
          <View style={styles.confirmBox}>
            <Text style={styles.confirmText}>
              Reset Pip, Acorns, Den upgrades, and all logs? This cannot be
              undone.
            </Text>
            <View style={styles.retakeActions}>
              <TactileButton
                label="Yes, Reset"
                variant="amber"
                size="sm"
                onPress={handleConfirmReset}
              />
              <TactileButton
                label="Keep Progress"
                variant="outline"
                size="sm"
                onPress={() => setConfirmReset(false)}
              />
            </View>
          </View>
        )}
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
    marginBottom: spacing.md,
  },
  flexOne: { flex: 1 },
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
  },
  cardSub: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  evoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  evoMeta: {
    flex: 1,
  },
  evoTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  evoSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  miniBarBg: {
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.cardMuted,
    overflow: 'hidden',
  },
  miniBarFill: {
    height: '100%',
    backgroundColor: colors.emerald,
    borderRadius: radius.pill,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.canvas,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  inlineIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statVal: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  statLbl: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  spinPill: {
    backgroundColor: colors.tealBlueSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  spinPillText: {
    ...typography.caption,
    fontWeight: '800',
    color: colors.tealBlueLip,
  },
  spinBand: {
    ...typography.h3,
    color: colors.emeraldLip,
    marginTop: spacing.xs,
  },
  trendText: {
    ...typography.caption,
    color: colors.tealBlueLip,
    marginBottom: spacing.xs,
  },
  retakeBox: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.md,
  },
  qBlock: {
    gap: spacing.xs,
  },
  qText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  numRow: {
    flexDirection: 'row',
    gap: 6,
  },
  numChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.canvas,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  numChipActive: {
    backgroundColor: colors.emerald,
    borderColor: colors.emeraldLip,
  },
  numChipText: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  retakeActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  badgeTile: {
    width: '48%',
    backgroundColor: colors.canvas,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  badgeTileUnlocked: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
  },
  badgeTitle: {
    ...typography.caption,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  badgeDesc: {
    fontSize: 11,
    lineHeight: 15,
    color: colors.textSecondary,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  timeChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.canvas,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  timeChipActive: {
    backgroundColor: colors.emerald,
    borderColor: colors.emeraldLip,
  },
  timeText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  reminderStatus: {
    ...typography.caption,
    color: colors.emeraldLip,
    marginTop: spacing.sm,
  },
  safetyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.tealBlueSoft,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: '#C6DFEC',
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  safetyIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safetyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  safetySub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  resetWrap: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  confirmBox: {
    width: '100%',
    backgroundColor: colors.terracottaSoft,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: '#EAC0B6',
    padding: spacing.lg,
    gap: spacing.md,
  },
  confirmText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
  },
});
