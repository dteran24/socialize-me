import { useRouter } from 'expo-router';
import {
  Award,
  Bell,
  ChevronRight,
  Flame,
  Lock,
  MapPin,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { FearVsRealityChart } from '@/components/FearVsRealityChart';
import { LocationDisclosureModal } from '@/components/LocationDisclosureModal';
import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import { BADGE_CATALOG } from '@/data/curriculum';
import { getLevelInfo } from '@/domain/gamification';
import {
  countLearnedNights,
  REQUIRED_LEARNING_NIGHTS,
} from '@/domain/homeLearning';
import { getMiniSpinTrend, interpretMiniSpin } from '@/domain/scoring';
import { computeHomeNudgeScheduleDates } from '@/domain/smartNotifications';
import {
  captureCurrentLocationAsHome,
  getSmartLocationPermissionStatus,
  requestSmartLocationPermissions,
  startHomeGeofencing,
  startHomeLearning,
  stopAllLocationTasks,
} from '@/services/locationTasks';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';
import {
  createDefaultSmartReminderState,
  MiniSpinAnswer,
  ReminderMode,
} from '@/types/models';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import {
  cancelAllReminders,
  cancelScheduledNotifications,
  formatReminderTime,
  requestNotificationPermission,
  scheduleDailyReminder,
  scheduleSmartHomeNudgeBatch,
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
  const [showLocationDisclosure, setShowLocationDisclosure] = useState(false);
  const [disclosureIntent, setDisclosureIntent] = useState<
    'smart' | 'set_home_now'
  >('smart');
  const [needsLocationSettings, setNeedsLocationSettings] = useState(false);
  const [busySmartAction, setBusySmartAction] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const levelInfo = getLevelInfo(xp);
  const latestSpin =
    miniSpinHistory.length > 0
      ? miniSpinHistory[miniSpinHistory.length - 1]
      : null;
  const spinInfo = latestSpin ? interpretMiniSpin(latestSpin.total) : null;
  const spinTrend = getMiniSpinTrend(miniSpinHistory);
  const earnedIds = new Set(earnedBadges.map((b) => b.id));
  const learnedNights = countLearnedNights(reminders.smart.learningSamples);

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

  const activateSmartReminders = async () => {
    setBusySmartAction(true);
    setReminderStatus(null);
    setNeedsLocationSettings(false);
    try {
      const notifGranted = await requestNotificationPermission();
      if (!notifGranted) {
        setReminderStatus('Notification permission was not granted.');
        return;
      }

      const locRes = await requestSmartLocationPermissions();
      if (!locRes.granted) {
        setNeedsLocationSettings(true);
        setReminderStatus(
          locRes.reason ??
            'Allow "Always" location in Settings for Smart Reminders.',
        );
        return;
      }

      await cancelAllReminders();

      const existingHome = reminders.smart.homeLocation;
      if (existingHome) {
        const geoRes = await startHomeGeofencing(existingHome);
        if (!geoRes.ok) {
          setReminderStatus(
            geoRes.reason ?? 'Could not start home geofencing.',
          );
          return;
        }
        await updateReminders({
          ...reminders,
          enabled: true,
          mode: 'smart',
          smart: {
            ...reminders.smart,
            homeStatus: 'ready',
            presence: 'unknown',
            pendingOutsideNudgeId: null,
            pendingHomeNudgeIds: [],
          },
        });
        setReminderStatus('Smart Reminders active using your saved Home.');
      } else {
        const learnRes = await startHomeLearning();
        if (!learnRes.ok) {
          setReminderStatus(
            learnRes.reason ?? 'Could not start home learning.',
          );
          return;
        }
        await updateReminders({
          ...reminders,
          enabled: true,
          mode: 'smart',
          smart: {
            ...reminders.smart,
            homeStatus: 'learning',
            pendingOutsideNudgeId: null,
            pendingHomeNudgeIds: [],
          },
        });
        setReminderStatus(
          'Smart Reminders active — learning your home automatically over 2 nights.',
        );
      }
    } finally {
      setBusySmartAction(false);
    }
  };

  const handleToggleReminder = async (enabled: boolean) => {
    setReminderStatus(null);
    setNeedsLocationSettings(false);
    if (!enabled) {
      await stopAllLocationTasks();
      await cancelAllReminders();
      await updateReminders({
        ...reminders,
        enabled: false,
        smart: {
          ...reminders.smart,
          pendingOutsideNudgeId: null,
          pendingHomeNudgeIds: [],
        },
      });
      return;
    }

    if (reminders.mode === 'smart') {
      const perm = await getSmartLocationPermissionStatus();
      if (!perm.granted) {
        setDisclosureIntent('smart');
        setShowLocationDisclosure(true);
        return;
      }
      await activateSmartReminders();
      return;
    }

    const res = await scheduleDailyReminder(reminders.hour, reminders.minute);
    if (res.scheduled) {
      await updateReminders({ ...reminders, enabled: true, mode: 'daily' });
      setReminderStatus(
        `Scheduled daily at ${formatReminderTime(reminders.hour, reminders.minute)}.`,
      );
    } else {
      await updateReminders({ ...reminders, enabled: false });
      setReminderStatus(res.reason ?? 'Could not enable reminders.');
    }
  };

  const handleSelectMode = async (
    mode: ReminderMode,
    forceEnableDaily: boolean = false,
  ) => {
    if (mode === reminders.mode && !forceEnableDaily) return;
    void triggerSelectionHaptic();
    setReminderStatus(null);
    setNeedsLocationSettings(false);

    if (mode === 'daily') {
      await stopAllLocationTasks();
      await cancelScheduledNotifications([
        ...(reminders.smart.pendingOutsideNudgeId
          ? [reminders.smart.pendingOutsideNudgeId]
          : []),
        ...reminders.smart.pendingHomeNudgeIds,
      ]);
      if ((reminders.enabled || forceEnableDaily) && Platform.OS !== 'web') {
        const res = await scheduleDailyReminder(
          reminders.hour,
          reminders.minute,
        );
        await updateReminders({
          ...reminders,
          mode: 'daily',
          enabled: res.scheduled,
          smart: {
            ...reminders.smart,
            pendingOutsideNudgeId: null,
            pendingHomeNudgeIds: [],
          },
        });
        setReminderStatus(
          res.scheduled
            ? `Switched to daily reminder at ${formatReminderTime(reminders.hour, reminders.minute)}.`
            : (res.reason ?? null),
        );
      } else {
        await updateReminders({
          ...reminders,
          mode: 'daily',
          smart: {
            ...reminders.smart,
            pendingOutsideNudgeId: null,
            pendingHomeNudgeIds: [],
          },
        });
      }
      return;
    }

    const perm = await getSmartLocationPermissionStatus();
    if (!perm.granted) {
      setDisclosureIntent('smart');
      setShowLocationDisclosure(true);
      return;
    }
    await activateSmartReminders();
  };

  const handleSetHomeNow = async (requestPermissions: boolean = false) => {
    setBusySmartAction(true);
    setReminderStatus(null);
    setNeedsLocationSettings(false);
    try {
      const notifGranted = await requestNotificationPermission();
      if (!notifGranted) {
        setReminderStatus('Notification permission was not granted.');
        return;
      }

      const perm = requestPermissions
        ? await requestSmartLocationPermissions()
        : await getSmartLocationPermissionStatus();
      if (!perm.granted) {
        if (requestPermissions) {
          setNeedsLocationSettings(true);
          setReminderStatus(
            perm.reason ??
              'Allow "Always" location in Settings for Smart Reminders.',
          );
        } else {
          setDisclosureIntent('set_home_now');
          setShowLocationDisclosure(true);
        }
        return;
      }

      await cancelAllReminders();

      const res = await captureCurrentLocationAsHome();
      if (!res.ok || !res.home) {
        setReminderStatus(res.reason ?? 'Could not save current location.');
        return;
      }

      const now = new Date();
      const homeIds = await scheduleSmartHomeNudgeBatch(
        computeHomeNudgeScheduleDates(now),
      );
      await updateReminders({
        ...reminders,
        enabled: true,
        mode: 'smart',
        smart: {
          ...reminders.smart,
          homeStatus: 'ready',
          homeLocation: res.home,
          learningSamples: [],
          presence: 'home',
          lastEnteredHomeAt: now.toISOString(),
          lastHomeNudgeBatchAt: now.toISOString(),
          pendingOutsideNudgeId: null,
          pendingHomeNudgeIds: homeIds,
        },
      });
      void triggerSuccessHaptic();
      setReminderStatus(
        'Home saved! Reminders will stay quiet here and nudge you when you head out.',
      );
    } finally {
      setBusySmartAction(false);
    }
  };

  const handleRelearnHome = async () => {
    setBusySmartAction(true);
    setReminderStatus(null);
    setNeedsLocationSettings(false);
    try {
      const perm = await getSmartLocationPermissionStatus();
      if (!perm.granted) {
        setNeedsLocationSettings(true);
        setReminderStatus(
          'Allow "Always" location in Settings before re-learning Home.',
        );
        return;
      }

      await stopAllLocationTasks();
      await cancelScheduledNotifications([
        ...(reminders.smart.pendingOutsideNudgeId
          ? [reminders.smart.pendingOutsideNudgeId]
          : []),
        ...reminders.smart.pendingHomeNudgeIds,
      ]);
      const learnRes = await startHomeLearning();
      await updateReminders({
        ...reminders,
        enabled: learnRes.ok,
        mode: 'smart',
        smart: {
          ...createDefaultSmartReminderState(),
          homeStatus: learnRes.ok ? 'learning' : 'unconfigured',
        },
      });
      setReminderStatus(
        learnRes.ok
          ? 'Home reset — learning your new home over the next 2 nights.'
          : (learnRes.reason ?? 'Could not restart home learning.'),
      );
    } finally {
      setBusySmartAction(false);
    }
  };

  const handleSelectPreset = async (hour: number, minute: number) => {
    void triggerSelectionHaptic();
    if (
      reminders.enabled &&
      reminders.mode === 'daily' &&
      Platform.OS !== 'web'
    ) {
      const res = await scheduleDailyReminder(hour, minute);
      await updateReminders({
        ...reminders,
        enabled: res.scheduled,
        hour,
        minute,
      });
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
    await stopAllLocationTasks();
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

      {/* Smart & Daily Reminders */}
      <View style={styles.card}>
        <View style={styles.reminderHeader}>
          <View style={styles.inlineIcon}>
            <Bell size={18} color={colors.emerald} />
            <Text style={styles.cardTitle}>Smart Reminders</Text>
          </View>
          <Switch
            value={reminders.enabled}
            onValueChange={(v) => void handleToggleReminder(v)}
            disabled={Platform.OS === 'web' || busySmartAction}
            trackColor={{ false: colors.border, true: colors.emerald }}
          />
        </View>

        {Platform.OS === 'web' ? (
          <Text style={styles.cardSub}>
            Smart location and local reminders are supported on iOS & Android.
          </Text>
        ) : (
          <>
            <View style={styles.modeRow}>
              <Pressable
                onPress={() => void handleSelectMode('smart')}
                style={[
                  styles.modeChip,
                  reminders.mode === 'smart' && styles.modeChipActive,
                ]}
              >
                <MapPin
                  size={14}
                  color={
                    reminders.mode === 'smart'
                      ? '#FFFFFF'
                      : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.modeChipText,
                    reminders.mode === 'smart' && styles.modeChipTextActive,
                  ]}
                >
                  Smart (Location)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleSelectMode('daily')}
                style={[
                  styles.modeChip,
                  reminders.mode === 'daily' && styles.modeChipActive,
                ]}
              >
                <Bell
                  size={14}
                  color={
                    reminders.mode === 'daily'
                      ? '#FFFFFF'
                      : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.modeChipText,
                    reminders.mode === 'daily' && styles.modeChipTextActive,
                  ]}
                >
                  Daily Time
                </Text>
              </Pressable>
            </View>

            {reminders.mode === 'smart' ? (
              <View style={styles.smartBox}>
                <Text style={styles.smartRulesText}>
                  Quiet at home · Check-in every 5 days inside · Step idea when
                  you head out.
                </Text>

                <View style={styles.smartStatusPill}>
                  <MapPin size={14} color={colors.emerald} />
                  <Text style={styles.smartStatusText}>
                    {reminders.smart.homeStatus === 'ready'
                      ? 'Home detected · Quiet while at home'
                      : reminders.smart.homeStatus === 'learning'
                        ? `Learning your home (${learnedNights}/${REQUIRED_LEARNING_NIGHTS} nights)`
                        : 'Home not set yet — turn on to auto-learn'}
                  </Text>
                </View>

                <View style={styles.smartActionsRow}>
                  <TactileButton
                    label="I'm home right now"
                    variant="emerald"
                    size="sm"
                    disabled={busySmartAction}
                    icon={<MapPin size={14} color="#FFFFFF" />}
                    onPress={() => void handleSetHomeNow()}
                  />
                  {reminders.smart.homeStatus === 'ready' ? (
                    <TactileButton
                      label="Re-learn Home"
                      variant="outline"
                      size="sm"
                      disabled={busySmartAction}
                      icon={<RefreshCw size={14} color={colors.textPrimary} />}
                      onPress={() => void handleRelearnHome()}
                    />
                  ) : null}
                </View>

                {needsLocationSettings ? (
                  <TactileButton
                    label="Open Settings"
                    variant="teal"
                    size="sm"
                    onPress={() => void Linking.openSettings()}
                  />
                ) : null}
              </View>
            ) : (
              <>
                <Text style={styles.cardSub}>
                  Preferred time:{' '}
                  {formatReminderTime(reminders.hour, reminders.minute)}
                </Text>
                <View style={styles.presetRow}>
                  {REMINDER_PRESETS.map((p) => {
                    const active =
                      reminders.hour === p.hour &&
                      reminders.minute === p.minute;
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
              </>
            )}
          </>
        )}

        {reminderStatus ? (
          <Text style={styles.reminderStatus}>{reminderStatus}</Text>
        ) : null}
      </View>

      <LocationDisclosureModal
        visible={showLocationDisclosure}
        onAccept={() => {
          setShowLocationDisclosure(false);
          if (disclosureIntent === 'set_home_now') {
            void handleSetHomeNow(true);
          } else {
            void activateSmartReminders();
          }
        }}
        onDecline={() => {
          setShowLocationDisclosure(false);
          void handleSelectMode('daily', true);
        }}
        onDismiss={() => setShowLocationDisclosure(false)}
      />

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
  modeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  modeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.canvas,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  modeChipActive: {
    backgroundColor: colors.emerald,
    borderColor: colors.emeraldLip,
  },
  modeChipText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  modeChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  smartBox: {
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  smartRulesText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  smartStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.emeraldSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
  },
  smartStatusText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  smartActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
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
