import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Award,
  CheckCircle2,
  Feather,
  ShieldOff,
  Sparkles,
  Store,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { SudsSlider } from '@/components/SudsSlider';
import { TactileButton } from '@/components/TactileButton';
import { BADGE_CATALOG } from '@/data/curriculum';
import { getLevelInfo } from '@/domain/gamification';
import { evaluateExpectancyViolation } from '@/domain/scoring';
import { ActivityRewardSummary, useAppStore } from '@/store/useAppStore';
import {
  colors,
  getSudsColor,
  radius,
  shadows,
  spacing,
  typography,
} from '@/theme/tokens';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import { cancelScheduledNotifications } from '@/utils/notifications';

type LogMode = 'quick' | 'guided';
type GuidedStage = 'predict' | 'live' | 'debrief';

const QUICK_IDEAS = [
  'Smiled & said thanks at checkout',
  'Said hi to a neighbor or coworker',
  'Sent a friendly check-in text',
  'Asked a simple question in public',
];

const SAFETY_SHIELDS = [
  'Staring at my phone',
  'Rehearsing exact lines',
  'Avoiding eye contact',
  'Over-apologizing',
  'Talking super fast to exit',
];

export default function LogStepScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ ladderItemId?: string }>();

  const fearLadder = useAppStore((s) => s.fearLadder);
  const xp = useAppStore((s) => s.xp);
  const equippedOutfit = useAppStore((s) => s.equippedOutfit);
  const logMissionCompletion = useAppStore((s) => s.logMissionCompletion);

  const matchedLadderItem = useMemo(
    () => fearLadder.find((item) => item.id === params.ladderItemId),
    [fearLadder, params.ladderItemId],
  );

  const [mode, setMode] = useState<LogMode>(
    matchedLadderItem ? 'guided' : 'quick',
  );
  const [stage, setStage] = useState<GuidedStage>('predict');

  // Form state
  const [title, setTitle] = useState(matchedLadderItem?.title ?? '');
  const [usedSmallerStep, setUsedSmallerStep] = useState(false);
  const [expectedSuds, setExpectedSuds] = useState(
    matchedLadderItem?.targetSuds ?? 45,
  );
  const [actualSuds, setActualSuds] = useState(
    Math.max(10, (matchedLadderItem?.targetSuds ?? 45) - 15),
  );
  const [fearedPrediction, setFearedPrediction] = useState('');
  const [beliefBefore, setBeliefBefore] = useState(65);
  const [beliefAfter, setBeliefAfter] = useState(25);
  const [droppedShield, setDroppedShield] = useState('');
  const [realityOutcome, setRealityOutcome] = useState('');
  const [saving, setSaving] = useState(false);

  const syncedLadderIdRef = useRef<string | null>(matchedLadderItem?.id ?? null);
  useEffect(() => {
    if (!matchedLadderItem) return;
    if (syncedLadderIdRef.current === matchedLadderItem.id) return;
    syncedLadderIdRef.current = matchedLadderItem.id;
    setMode('guided');
    setTitle(matchedLadderItem.title);
    setExpectedSuds(matchedLadderItem.targetSuds);
    setActualSuds(Math.max(10, matchedLadderItem.targetSuds - 15));
  }, [matchedLadderItem]);

  // Result state after completion
  const [reward, setReward] = useState<ActivityRewardSummary | null>(null);

  const levelInfo = getLevelInfo(xp);

  const handleToggleSmallerStep = () => {
    void triggerSelectionHaptic();
    setUsedSmallerStep((prev) => {
      const next = !prev;
      if (next) {
        setExpectedSuds((s) => Math.max(10, s - 15));
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    const cleanTitle = title.trim() || 'Brave Social Step';
    if (saving) return;
    setSaving(true);
    try {
      const pendingOutsideId =
        useAppStore.getState().reminders.smart.pendingOutsideNudgeId;
      if (pendingOutsideId) {
        void cancelScheduledNotifications([pendingOutsideId]);
      }

      const summary = await logMissionCompletion({
        ladderItemId: matchedLadderItem?.id,
        title: cleanTitle,
        usedSmallerStep,
        expectedSuds,
        actualSuds,
        fearedPrediction:
          fearedPrediction.trim() || 'It might feel awkward or uncomfortable',
        beliefBefore: mode === 'guided' ? beliefBefore : expectedSuds,
        beliefAfter: mode === 'guided' ? beliefAfter : actualSuds,
        droppedSafetyBehavior: droppedShield.trim(),
        realityOutcome:
          realityOutcome.trim() || 'I showed up and handled the moment!',
      });
      void triggerSuccessHaptic();
      setReward(summary);
    } finally {
      setSaving(false);
    }
  };

  // =========================================================================
  // CELEBRATION / EXPECTANCY VIOLATION VIEW
  // =========================================================================
  if (reward) {
    const insight = evaluateExpectancyViolation({
      expectedSuds,
      actualSuds,
      beliefBefore: mode === 'guided' ? beliefBefore : expectedSuds,
      beliefAfter: mode === 'guided' ? beliefAfter : actualSuds,
      usedSmallerStep,
    });

    const unlockedMeta = reward.newBadges
      .map((eb) => BADGE_CATALOG.find((b) => b.id === eb.id))
      .filter(Boolean);

    return (
      <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.celebrateWrap}>
          <PipMascot
            mood={insight.pipMood}
            stage={levelInfo.pipStage}
            outfit={equippedOutfit}
            size={150}
            speech={insight.headline}
          />

          <Text style={styles.celebrateTitle}>Brave Step Logged!</Text>
          <Text style={styles.celebrateDetail}>{insight.detail}</Text>

          {/* Fear vs. Reality Comparison Card */}
          <View style={styles.card}>
            <Text style={styles.eyebrow}>FEAR VS. REALITY</Text>
            <View style={styles.compareRow}>
              <View style={styles.compareCol}>
                <Text style={styles.compareLabel}>Expected Tension</Text>
                <Text
                  style={[
                    styles.compareValue,
                    { color: getSudsColor(expectedSuds) },
                  ]}
                >
                  {expectedSuds}/100
                </Text>
              </View>
              <View style={styles.compareDivider} />
              <View style={styles.compareCol}>
                <Text style={styles.compareLabel}>Actual Tension</Text>
                <Text
                  style={[
                    styles.compareValue,
                    { color: getSudsColor(actualSuds) },
                  ]}
                >
                  {actualSuds}/100
                </Text>
              </View>
            </View>
            {droppedShield.trim() ? (
              <View style={styles.shieldNoteRow}>
                <ShieldOff size={15} color={colors.emerald} />
                <Text style={styles.shieldNoteText}>
                  Dropped shield: {droppedShield.trim()}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Rewards Earned Card */}
          <View style={styles.rewardCard}>
            <View style={styles.rewardPill}>
              <Sparkles size={16} color={colors.emerald} />
              <Text style={styles.rewardValue}>
                +{reward.xpEarned + reward.bonusXp} XP
              </Text>
            </View>
            <View style={styles.rewardPill}>
              <Text style={styles.acornEmoji}>🌰</Text>
              <Text style={[styles.rewardValue, { color: colors.amberLip }]}>
                +{reward.acornsEarned} Acorns
              </Text>
            </View>
            <View style={styles.rewardPill}>
              <Text style={styles.acornEmoji}>☀️</Text>
              <Text style={[styles.rewardValue, { color: colors.goldLip }]}>
                +45% Glow
              </Text>
            </View>
          </View>

          {unlockedMeta.length > 0 ? (
            <View style={styles.card}>
              <View style={styles.badgeHeader}>
                <Award size={18} color={colors.gold} />
                <Text style={styles.cardTitle}>New Courage Badge Unlocked!</Text>
              </View>
              {unlockedMeta.map((badge) =>
                badge ? (
                  <View key={badge.id} style={styles.badgeRow}>
                    <CheckCircle2 size={16} color={colors.emerald} />
                    <View style={styles.flexOne}>
                      <Text style={styles.badgeName}>{badge.title}</Text>
                      <Text style={styles.badgeDesc}>{badge.description}</Text>
                    </View>
                  </View>
                ) : null,
              )}
            </View>
          ) : null}

          <TactileButton
            label="Spend Acorns in Pip’s Den Shop"
            variant="amber"
            size="lg"
            fullWidth
            icon={<Store size={18} color="#FFFFFF" />}
            onPress={() => router.replace('/shop')}
          />
          <TactileButton
            label="Back to Pip’s Den"
            variant="emerald"
            size="md"
            fullWidth
            onPress={() => router.replace('/(tabs)/home')}
          />
        </View>
      </ScreenShell>
    );
  }

  // =========================================================================
  // LOGGER HEADER & MODE SWITCHER
  // =========================================================================
  return (
    <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.headerRow}>
        <View style={styles.flexOne}>
          <Text style={styles.title}>Log a Brave Step</Text>
          <Text style={styles.subtitle}>
            Every real-world rep earns Acorns & helps Pip grow
          </Text>
        </View>
        <Pressable
          onPress={() => router.back()}
          style={styles.closeBtn}
          accessibilityLabel="Close"
        >
          <X size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Mode Switcher */}
      <View style={styles.segmentRow}>
        <Pressable
          onPress={() => {
            void triggerSelectionHaptic();
            setMode('quick');
          }}
          style={[styles.segmentBtn, mode === 'quick' && styles.segmentBtnActive]}
        >
          <Text
            style={[
              styles.segmentText,
              mode === 'quick' && styles.segmentTextActive,
            ]}
          >
            Quick Log (~30s)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            void triggerSelectionHaptic();
            setMode('guided');
            setStage('predict');
          }}
          style={[
            styles.segmentBtn,
            mode === 'guided' && styles.segmentBtnActive,
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              mode === 'guided' && styles.segmentTextActive,
            ]}
          >
            Guided (Predict → Do)
          </Text>
        </Pressable>
      </View>

      {/* ================================================================= */}
      {/* QUICK LOG MODE                                                    */}
      {/* ================================================================= */}
      {mode === 'quick' ? (
        <View style={styles.formStack}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>What brave step did you take?</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Chatted with a coworker for 2 minutes"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            {!matchedLadderItem ? (
              <View style={styles.chipsWrap}>
                {QUICK_IDEAS.map((idea) => (
                  <Pressable
                    key={idea}
                    onPress={() => {
                      void triggerSelectionHaptic();
                      setTitle(idea);
                    }}
                    style={[
                      styles.chip,
                      title === idea && styles.chipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        title === idea && styles.chipTextSelected,
                      ]}
                    >
                      {idea}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <SudsSlider
              value={expectedSuds}
              onChange={setExpectedSuds}
              label="How nervous did you expect to feel?"
            />
            <View style={styles.spacer} />
            <SudsSlider
              value={actualSuds}
              onChange={setActualSuds}
              label="How nervous did you actually feel?"
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Did you drop a safety shield? (Optional)
            </Text>
            <View style={styles.chipsWrap}>
              {SAFETY_SHIELDS.map((shield) => {
                const active = droppedShield === shield;
                return (
                  <Pressable
                    key={shield}
                    onPress={() => {
                      void triggerSelectionHaptic();
                      setDroppedShield(active ? '' : shield);
                    }}
                    style={[styles.chip, active && styles.chipSelected]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextSelected,
                      ]}
                    >
                      {shield}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>What actually happened?</Text>
            <TextInput
              value={realityOutcome}
              onChangeText={setRealityOutcome}
              placeholder="e.g., They smiled and we had a nice 20-second chat!"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, styles.multiline]}
              multiline
            />
          </View>

          <TactileButton
            label={saving ? 'Saving...' : 'Log Brave Step (+25 🌰)'}
            variant="emerald"
            size="lg"
            fullWidth
            disabled={saving}
            onPress={handleSubmit}
          />
        </View>
      ) : null}

      {/* ================================================================= */}
      {/* GUIDED 3-STAGE MODE: PREDICT -> LIVE -> DEBRIEF                   */}
      {/* ================================================================= */}
      {mode === 'guided' && stage === 'predict' ? (
        <View style={styles.formStack}>
          <View style={styles.stagePillRow}>
            <Text style={styles.stageBadge}>STAGE 1 OF 3 · PREDICT</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your Social Step</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Order coffee without rehearsing"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />

            <Pressable
              onPress={handleToggleSmallerStep}
              style={[
                styles.smallerStepBtn,
                usedSmallerStep && styles.smallerStepBtnActive,
              ]}
            >
              <Feather
                size={15}
                color={usedSmallerStep ? colors.emeraldLip : colors.tealBlue}
              />
              <Text
                style={[
                  styles.smallerStepText,
                  usedSmallerStep && { color: colors.emeraldLip },
                ]}
              >
                {usedSmallerStep
                  ? 'Swapped to a gentler smaller step (guilt-free!)'
                  : 'Feeling too big? Swap to a Smaller Step'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pick 1 Safety Shield to Drop</Text>
            <Text style={styles.helperText}>
              Leaving one crutch behind lets your brain see you can handle it as
              yourself.
            </Text>
            <View style={styles.chipsWrap}>
              {SAFETY_SHIELDS.map((shield) => {
                const active = droppedShield === shield;
                return (
                  <Pressable
                    key={shield}
                    onPress={() => {
                      void triggerSelectionHaptic();
                      setDroppedShield(active ? '' : shield);
                    }}
                    style={[styles.chip, active && styles.chipSelected]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextSelected,
                      ]}
                    >
                      {shield}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <SudsSlider
              value={expectedSuds}
              onChange={setExpectedSuds}
              label="Expected Anxiety (SUDS)"
            />
            <View style={styles.spacer} />
            <Text style={styles.cardTitle}>What is your brain predicting?</Text>
            <TextInput
              value={fearedPrediction}
              onChangeText={setFearedPrediction}
              placeholder="e.g., I’ll freeze up and they’ll think I’m weird"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <View style={styles.spacer} />
            <SudsSlider
              value={beliefBefore}
              onChange={setBeliefBefore}
              mode="belief"
              label="How strongly do you believe that right now?"
            />
          </View>

          <TactileButton
            label="I’m Ready — Go Do It!"
            variant="emerald"
            size="lg"
            fullWidth
            onPress={() => setStage('live')}
          />
        </View>
      ) : null}

      {mode === 'guided' && stage === 'live' ? (
        <View style={styles.formStack}>
          <View style={styles.stagePillRow}>
            <Text style={styles.stageBadge}>STAGE 2 OF 3 · LIVE STEP</Text>
          </View>

          <View style={[styles.card, styles.liveCard]}>
            <PipMascot
              mood="encouraging"
              stage={levelInfo.pipStage}
              outfit={equippedOutfit}
              size={134}
              speech="You’ve got this! Shift the spotlight outward and notice one detail about the other person."
            />
            <Text style={styles.liveTitle}>
              {title.trim() || 'Your Brave Social Step'}
            </Text>
            {droppedShield ? (
              <View style={styles.liveShieldPill}>
                <ShieldOff size={15} color={colors.amberLip} />
                <Text style={styles.liveShieldText}>
                  Leaving behind: {droppedShield}
                </Text>
              </View>
            ) : null}
            <Text style={styles.liveTips}>
              • Drop your shoulders & take one slow exhale.{'\n'}• Courage counts
              even if butterflies stay the whole time.
            </Text>
          </View>

          <TactileButton
            label="I Did It! Debrief →"
            variant="emerald"
            size="lg"
            fullWidth
            onPress={() => setStage('debrief')}
          />
          <TactileButton
            label="Edit Prediction"
            variant="outline"
            size="sm"
            fullWidth
            onPress={() => setStage('predict')}
          />
        </View>
      ) : null}

      {mode === 'guided' && stage === 'debrief' ? (
        <View style={styles.formStack}>
          <View style={styles.stagePillRow}>
            <Text style={styles.stageBadge}>STAGE 3 OF 3 · DEBRIEF</Text>
          </View>

          <View style={styles.card}>
            <SudsSlider
              value={actualSuds}
              onChange={setActualSuds}
              label="Actual Anxiety During the Step"
            />
            <View style={styles.spacer} />
            <Text style={styles.cardTitle}>What actually happened?</Text>
            <TextInput
              value={realityOutcome}
              onChangeText={setRealityOutcome}
              placeholder="e.g., My voice wobbled a tiny bit, and they were totally warm!"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, styles.multiline]}
              multiline
            />
            <View style={styles.spacer} />
            <SudsSlider
              value={beliefAfter}
              onChange={setBeliefAfter}
              mode="belief"
              label="How much do you believe the feared prediction now?"
            />
          </View>

          <TactileButton
            label={saving ? 'Saving...' : 'Complete & See Fear vs. Reality'}
            variant="emerald"
            size="lg"
            fullWidth
            disabled={saving}
            onPress={handleSubmit}
          />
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
  flexOne: {
    flex: 1,
  },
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
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.cardMuted,
    borderRadius: radius.lg,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.card,
    ...shadows.card,
  },
  segmentText: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.textPrimary,
  },
  formStack: {
    gap: spacing.md,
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
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  helperText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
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
  multiline: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.canvas,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.emeraldSoft,
    borderColor: colors.emerald,
  },
  chipText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.emeraldLip,
    fontWeight: '700',
  },
  spacer: {
    height: spacing.lg,
  },
  stagePillRow: {
    alignItems: 'center',
  },
  stageBadge: {
    ...typography.label,
    color: colors.tealBlue,
    backgroundColor: colors.tealBlueSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  smallerStepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.tealBlueSoft,
  },
  smallerStepBtnActive: {
    backgroundColor: colors.emeraldSoft,
  },
  smallerStepText: {
    ...typography.caption,
    color: colors.tealBlueLip,
    fontWeight: '700',
    flex: 1,
  },
  liveCard: {
    alignItems: 'center',
    gap: spacing.md,
  },
  liveTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  liveShieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.amberSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  liveShieldText: {
    ...typography.caption,
    color: colors.amberLip,
    fontWeight: '700',
  },
  liveTips: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  celebrateWrap: {
    alignItems: 'center',
    gap: spacing.md,
  },
  celebrateTitle: {
    ...typography.hero,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  celebrateDetail: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  eyebrow: {
    ...typography.label,
    color: colors.tealBlue,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  compareCol: {
    alignItems: 'center',
    flex: 1,
  },
  compareDivider: {
    width: 1.5,
    height: 44,
    backgroundColor: colors.border,
  },
  compareLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  compareValue: {
    ...typography.h1,
  },
  shieldNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  shieldNoteText: {
    ...typography.caption,
    color: colors.emeraldLip,
  },
  rewardCard: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rewardPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 8,
    ...shadows.card,
  },
  acornEmoji: {
    fontSize: 15,
  },
  rewardValue: {
    ...typography.caption,
    fontWeight: '800',
    color: colors.emeraldLip,
  },
  badgeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  badgeName: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  badgeDesc: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
});
