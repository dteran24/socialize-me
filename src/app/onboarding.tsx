import { useRouter } from 'expo-router';
import { Bell, Check, ChevronLeft, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { LocationDisclosureModal } from '@/components/LocationDisclosureModal';
import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import {
  requestSmartLocationPermissions,
  startHomeLearning,
} from '@/services/locationTasks';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';
import {
  FOCUS_AREAS,
  FocusArea,
  MiniSpinAnswer,
  normalizeReminderSettings,
} from '@/types/models';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import {
  requestNotificationPermission,
  scheduleDailyReminder,
} from '@/utils/notifications';

const MINI_SPIN_ITEMS = [
  'Fear of embarrassment causes me to avoid doing things or speaking to people.',
  'I avoid activities in which I am the center of attention.',
  'Being embarrassed or looking stupid are among my worst fears.',
];

const MINI_SPIN_SCALE: { value: MiniSpinAnswer; label: string }[] = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'A little' },
  { value: 2, label: 'Somewhat' },
  { value: 3, label: 'Very much' },
  { value: 4, label: 'Extremely' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState('');
  const [answers, setAnswers] = useState<
    [MiniSpinAnswer, MiniSpinAnswer, MiniSpinAnswer]
  >([2, 2, 2]);
  const [selectedAreas, setSelectedAreas] = useState<FocusArea[]>([
    'everyday_public',
    'small_talk',
  ]);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [showLocationDisclosure, setShowLocationDisclosure] = useState(false);
  const [acceptedDisclaimer, setAcceptedDisclaimer] = useState(true);
  const [saving, setSaving] = useState(false);

  const toggleArea = (area: FocusArea) => {
    void triggerSelectionHaptic();
    setSelectedAreas((prev) => {
      if (prev.includes(area)) {
        return prev.length > 1 ? prev.filter((a) => a !== area) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), area];
      }
      return [...prev, area];
    });
  };

  const setAnswer = (index: 0 | 1 | 2, value: MiniSpinAnswer) => {
    void triggerSelectionHaptic();
    setAnswers((prev) => {
      const next = [...prev] as [MiniSpinAnswer, MiniSpinAnswer, MiniSpinAnswer];
      next[index] = value;
      return next;
    });
  };

  const finishOnboardingWithReminders = async (
    preference: 'none' | 'smart' | 'daily',
  ) => {
    if (!acceptedDisclaimer || saving) return;
    setSaving(true);
    try {
      let reminders = normalizeReminderSettings({
        enabled: false,
        mode: 'daily',
        hour: 18,
        minute: 0,
      });

      if (preference === 'smart' && Platform.OS !== 'web') {
        const notifGranted = await requestNotificationPermission();
        if (notifGranted) {
          const locRes = await requestSmartLocationPermissions();
          if (locRes.granted) {
            const learnRes = await startHomeLearning();
            if (learnRes.ok) {
              reminders = normalizeReminderSettings({
                enabled: true,
                mode: 'smart',
                hour: 18,
                minute: 0,
                smart: {
                  ...reminders.smart,
                  homeStatus: 'learning',
                },
              });
            } else {
              const fallback = await scheduleDailyReminder(18, 0);
              reminders = normalizeReminderSettings({
                enabled: fallback.scheduled,
                mode: 'daily',
                hour: 18,
                minute: 0,
              });
            }
          } else {
            const fallback = await scheduleDailyReminder(18, 0);
            reminders = normalizeReminderSettings({
              enabled: fallback.scheduled,
              mode: 'daily',
              hour: 18,
              minute: 0,
            });
          }
        }
      } else if (preference === 'daily' && Platform.OS !== 'web') {
        const res = await scheduleDailyReminder(18, 0);
        reminders = normalizeReminderSettings({
          enabled: res.scheduled,
          mode: 'daily',
          hour: 18,
          minute: 0,
        });
      }

      await completeOnboarding({
        displayName,
        focusAreas: selectedAreas,
        miniSpin: {
          q1: answers[0],
          q2: answers[1],
          q3: answers[2],
        },
        reminders,
      });

      void triggerSuccessHaptic();
      router.replace('/(tabs)/home');
    } finally {
      setSaving(false);
    }
  };

  const handleFinish = async () => {
    if (!acceptedDisclaimer || saving) return;
    if (reminderEnabled && Platform.OS !== 'web') {
      setShowLocationDisclosure(true);
      return;
    }
    await finishOnboardingWithReminders('none');
  };

  return (
    <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
      {/* Progress Dots Header */}
      <View style={styles.topRow}>
        {step > 0 ? (
          <Pressable
            onPress={() => setStep((s) => s - 1)}
            style={styles.backBtn}
            accessibilityLabel="Back"
          >
            <ChevronLeft size={22} color={colors.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.backPlaceholder} />
        )}

        <View style={styles.dotsRow}>
          {[0, 1, 2, 3].map((idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                idx === step && styles.dotActive,
                idx < step && styles.dotDone,
              ]}
            />
          ))}
        </View>
        <View style={styles.backPlaceholder} />
      </View>

      {/* STEP 1: MEET PIP */}
      {step === 0 ? (
        <View style={styles.stepWrap}>
          <PipMascot
            mood="encouraging"
            stage={1}
            size={150}
            speech="Hi! I’m Pip. Every tiny brave social step you log helps me grow and makes our den cozier!"
          />
          <Text style={styles.title}>Welcome to Socialize Me</Text>
          <Text style={styles.subtitle}>
            A warm, science-backed companion for building real-world social
            confidence at your own pace — zero guilt, zero pressure.
          </Text>

          <View style={styles.card}>
            <Text style={styles.fieldLabel}>What should Pip call you? (Optional)</Text>
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Your first name or nickname"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              maxLength={28}
              returnKeyType="done"
            />
          </View>

          <TactileButton
            label="Nice to meet you, Pip!"
            variant="emerald"
            size="lg"
            fullWidth
            onPress={() => setStep(1)}
          />
        </View>
      ) : null}

      {/* STEP 2: 3-ITEM MINI-SPIN CONFIDENCE CHECK-IN */}
      {step === 1 ? (
        <View style={styles.stepWrap}>
          <PipMascot mood="curious" size={96} />
          <Text style={styles.title}>Quick Confidence Check-In</Text>
          <Text style={styles.subtitle}>
            3 quick questions (past week) so you can watch your confidence grow
            over time. This is for self-tracking, not a diagnosis.
          </Text>

          {MINI_SPIN_ITEMS.map((question, idx) => {
            const qIndex = idx as 0 | 1 | 2;
            return (
              <View key={idx} style={styles.card}>
                <Text style={styles.questionText}>
                  {idx + 1}. {question}
                </Text>
                <View style={styles.scaleRow}>
                  {MINI_SPIN_SCALE.map((opt) => {
                    const active = answers[qIndex] === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => setAnswer(qIndex, opt.value)}
                        style={[
                          styles.scalePill,
                          active && styles.scalePillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.scaleNumber,
                            active && styles.scaleTextActive,
                          ]}
                        >
                          {opt.value}
                        </Text>
                        <Text
                          style={[
                            styles.scaleLabel,
                            active && styles.scaleTextActive,
                          ]}
                          numberOfLines={1}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}

          <TactileButton
            label="Continue"
            variant="emerald"
            size="lg"
            fullWidth
            onPress={() => setStep(2)}
          />
        </View>
      ) : null}

      {/* STEP 3: PICK 2-3 FOCUS AREAS */}
      {step === 2 ? (
        <View style={styles.stepWrap}>
          <PipMascot mood="encouraging" size={96} />
          <Text style={styles.title}>Pick 2–3 Focus Areas</Text>
          <Text style={styles.subtitle}>
            We’ll pre-fill your personal Fear Ladder with gentle ideas that
            match real moments in your life.
          </Text>

          <View style={styles.areasList}>
            {FOCUS_AREAS.map((area) => {
              const selected = selectedAreas.includes(area.id);
              return (
                <Pressable
                  key={area.id}
                  onPress={() => toggleArea(area.id)}
                  style={[styles.areaCard, selected && styles.areaCardSelected]}
                >
                  <View style={styles.areaTextWrap}>
                    <Text style={styles.areaTitle}>{area.label}</Text>
                    <Text style={styles.areaDesc}>{area.description}</Text>
                  </View>
                  <View
                    style={[
                      styles.checkCircle,
                      selected && styles.checkCircleSelected,
                    ]}
                  >
                    {selected ? <Check size={16} color="#FFFFFF" /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <TactileButton
            label={`Continue (${selectedAreas.length} selected)`}
            variant="emerald"
            size="lg"
            fullWidth
            onPress={() => setStep(3)}
          />
        </View>
      ) : null}

      {/* STEP 4: REMINDER & CLINICAL SAFETY DISCLAIMER */}
      {step === 3 ? (
        <View style={styles.stepWrap}>
          <PipMascot
            mood="proud"
            size={112}
            speech="You also get 25 starter Acorns to decorate my den right away!"
          />
          <Text style={styles.title}>Almost Ready!</Text>
          <Text style={styles.subtitle}>
            Set an optional gentle check-in nudge and review our self-help note.
          </Text>

          <View style={styles.card}>
            <View style={styles.reminderRow}>
              <View style={styles.reminderIcon}>
                <Bell size={20} color={colors.emerald} />
              </View>
              <View style={styles.reminderText}>
                <Text style={styles.areaTitle}>Smart Reminders</Text>
                <Text style={styles.areaDesc}>
                  {Platform.OS === 'web'
                    ? 'Available on iOS & Android.'
                    : 'Quiet at home · gentle step ideas when you head out (or 6 PM daily).'}
                </Text>
              </View>
              <Switch
                value={reminderEnabled}
                onValueChange={setReminderEnabled}
                disabled={Platform.OS === 'web'}
                trackColor={{ false: colors.border, true: colors.emerald }}
              />
            </View>
          </View>

          <LocationDisclosureModal
            visible={showLocationDisclosure}
            onAccept={() => {
              setShowLocationDisclosure(false);
              void finishOnboardingWithReminders('smart');
            }}
            onDecline={() => {
              setShowLocationDisclosure(false);
              void finishOnboardingWithReminders('daily');
            }}
            onDismiss={() => setShowLocationDisclosure(false)}
          />

          <Pressable
            onPress={() => {
              void triggerSelectionHaptic();
              setAcceptedDisclaimer((v) => !v);
            }}
            style={styles.disclaimerCard}
          >
            <View style={styles.disclaimerHeader}>
              <ShieldCheck size={20} color={colors.tealBlue} />
              <Text style={styles.disclaimerTitle}>
                Educational Self-Help Companion
              </Text>
            </View>
            <Text style={styles.disclaimerBody}>
              Socialize Me uses evidence-based CBT exercises for self-guided
              confidence building. It is not medical advice, therapy, or a
              diagnosis. If you are ever in distress, free crisis support (988,
              text HOME to 741741) is always available in Progress → Safety.
            </Text>
            <View style={styles.agreeRow}>
              <View
                style={[
                  styles.agreeBox,
                  acceptedDisclaimer && styles.agreeBoxChecked,
                ]}
              >
                {acceptedDisclaimer ? <Check size={14} color="#FFFFFF" /> : null}
              </View>
              <Text style={styles.agreeLabel}>
                I understand and am ready to start gently
              </Text>
            </View>
          </Pressable>

          <TactileButton
            label={saving ? 'Setting up Pip’s Den...' : 'Enter Pip’s Cozy Den'}
            variant="emerald"
            size="lg"
            fullWidth
            disabled={!acceptedDisclaimer || saving}
            onPress={handleFinish}
          />
        </View>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPlaceholder: {
    width: 38,
    height: 38,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.borderStrong,
  },
  dotActive: {
    width: 28,
    backgroundColor: colors.emerald,
  },
  dotDone: {
    backgroundColor: colors.emeraldSoft,
    borderWidth: 1.5,
    borderColor: colors.emerald,
  },
  stepWrap: {
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  card: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  fieldLabel: {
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
    paddingVertical: 12,
    ...typography.body,
    color: colors.textPrimary,
  },
  questionText: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  scaleRow: {
    flexDirection: 'row',
    gap: 6,
  },
  scalePill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    backgroundColor: colors.canvas,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  scalePillActive: {
    backgroundColor: colors.emerald,
    borderColor: colors.emeraldLip,
  },
  scaleNumber: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  scaleLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 2,
  },
  scaleTextActive: {
    color: colors.textInverse,
  },
  areasList: {
    width: '100%',
    gap: spacing.sm,
  },
  areaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  areaCardSelected: {
    borderColor: colors.emerald,
    backgroundColor: colors.emeraldSoft,
  },
  areaTextWrap: {
    flex: 1,
    paddingRight: spacing.md,
  },
  areaTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  areaDesc: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  checkCircleSelected: {
    backgroundColor: colors.emerald,
    borderColor: colors.emerald,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  reminderIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderText: {
    flex: 1,
  },
  disclaimerCard: {
    width: '100%',
    backgroundColor: colors.tealBlueSoft,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: '#C6DFEC',
    padding: spacing.lg,
  },
  disclaimerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  disclaimerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  disclaimerBody: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  agreeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  agreeBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.tealBlue,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agreeBoxChecked: {
    backgroundColor: colors.tealBlue,
  },
  agreeLabel: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
});
