import { useRouter } from 'expo-router';
import { Check, Pause, Play, RotateCcw, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PipMascot } from '@/components/PipMascot';
import { ScreenShell } from '@/components/ScreenShell';
import { TactileButton } from '@/components/TactileButton';
import { getLevelInfo } from '@/domain/gamification';
import { ActivityRewardSummary, useAppStore } from '@/store/useAppStore';
import { colors, radius, shadows, spacing, typography } from '@/theme/tokens';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/utils/haptics';

const BREATH_PHASES = [
  { label: 'Breathe In', hint: 'Slowly through your nose', color: colors.tealBlue },
  { label: 'Hold Gently', hint: 'Soften your shoulders', color: colors.emerald },
  { label: 'Breathe Out', hint: 'Long, easy exhale', color: colors.lavender },
  { label: 'Rest', hint: 'Notice the room around you', color: colors.amber },
];

const OUTWARD_CHECKS = [
  '3 things I can see around me (colors, shapes, light)',
  '2 everyday sounds in the room or outside',
  '1 outward anchor (someone’s words, posture, or the task ahead)',
];

export default function CalmResetScreen() {
  const router = useRouter();
  const xp = useAppStore((s) => s.xp);
  const equippedOutfit = useAppStore((s) => s.equippedOutfit);
  const logResetExercise = useAppStore((s) => s.logResetExercise);

  const [secondsLeft, setSecondsLeft] = useState(60);
  const [running, setRunning] = useState(false);
  const [checkedOutward, setCheckedOutward] = useState<number[]>([]);
  const [reward, setReward] = useState<ActivityRewardSummary | null>(null);

  const levelInfo = getLevelInfo(xp);

  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, secondsLeft]);

  const elapsed = 60 - secondsLeft;
  const phaseIndex = Math.floor(elapsed / 4) % 4;
  const phaseSecond = (elapsed % 4) + 1;
  const phase = BREATH_PHASES[phaseIndex];

  const toggleOutward = (index: number) => {
    void triggerLightHaptic();
    setCheckedOutward((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index],
    );
  };

  const handleComplete = async () => {
    setRunning(false);
    const res = await logResetExercise();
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
            size={146}
            speech="Nice work shifting the spotlight outward. Your nervous system thanks you!"
          />
          <Text style={styles.doneTitle}>Calm Reset Complete</Text>
          <Text style={styles.doneSub}>
            +{reward.xpEarned + reward.bonusXp} XP · +{reward.acornsEarned} 🌰 ·
            +20% Courage Glow
          </Text>
          <TactileButton
            label="Done"
            variant="emerald"
            size="lg"
            fullWidth
            onPress={() => router.back()}
            style={{ marginTop: spacing.lg }}
          />
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.headerRow}>
        <View style={styles.flexOne}>
          <Text style={styles.title}>60-Second Calm Reset</Text>
          <Text style={styles.subtitle}>
            Box breathing + 3-2-1 outward attention shift
          </Text>
        </View>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <X size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Part 1: Box Breathing Circle */}
      <View style={[styles.card, styles.breathCard]}>
        <Text style={styles.eyebrow}>PART 1 · BOX BREATHING (4-4-4-4)</Text>
        <View
          style={[
            styles.breathCircle,
            {
              borderColor: phase.color,
              backgroundColor: `${phase.color}16`,
            },
          ]}
        >
          <Text style={[styles.phaseLabel, { color: phase.color }]}>
            {secondsLeft === 0 ? 'All Done!' : phase.label}
          </Text>
          <Text style={styles.timerValue}>{secondsLeft}s</Text>
          <Text style={styles.phaseHint}>
            {running ? `Count ${phaseSecond} of 4 · ${phase.hint}` : phase.hint}
          </Text>
        </View>

        <View style={styles.controlsRow}>
          <TactileButton
            label={running ? 'Pause' : secondsLeft === 60 ? 'Start 60s' : 'Resume'}
            variant="teal"
            size="sm"
            icon={
              running ? (
                <Pause size={15} color="#FFFFFF" />
              ) : (
                <Play size={15} color="#FFFFFF" />
              )
            }
            onPress={() => {
              if (secondsLeft === 0) setSecondsLeft(60);
              setRunning((r) => !r);
            }}
          />
          <TactileButton
            label="Reset"
            variant="outline"
            size="sm"
            icon={<RotateCcw size={15} color={colors.textPrimary} />}
            onPress={() => {
              setRunning(false);
              setSecondsLeft(60);
            }}
          />
        </View>
      </View>

      {/* Part 2: 3-2-1 Outward Attention Shift */}
      <View style={styles.card}>
        <Text style={styles.eyebrow}>PART 2 · 3-2-1 OUTWARD SHIFT</Text>
        <Text style={styles.cardSub}>
          Turn the camera from selfie mode to world mode — tap each as you notice it:
        </Text>
        <View style={styles.checksList}>
          {OUTWARD_CHECKS.map((text, idx) => {
            const done = checkedOutward.includes(idx);
            return (
              <Pressable
                key={idx}
                onPress={() => toggleOutward(idx)}
                style={[styles.checkRow, done && styles.checkRowDone]}
              >
                <View style={[styles.checkBox, done && styles.checkBoxDone]}>
                  {done ? <Check size={14} color="#FFFFFF" /> : null}
                </View>
                <Text style={styles.checkText}>{text}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <TactileButton
        label="Complete Calm Reset (+10 🌰)"
        variant="emerald"
        size="lg"
        fullWidth
        onPress={handleComplete}
        style={{ marginTop: spacing.md }}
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
  breathCard: {
    alignItems: 'center',
  },
  eyebrow: {
    ...typography.label,
    color: colors.tealBlue,
    marginBottom: spacing.sm,
  },
  breathCircle: {
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    marginVertical: spacing.md,
  },
  phaseLabel: {
    ...typography.h2,
    textAlign: 'center',
  },
  timerValue: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.textPrimary,
    marginVertical: 2,
  },
  phaseHint: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  cardSub: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  checksList: {
    gap: spacing.sm,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.canvas,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  checkRowDone: {
    backgroundColor: colors.emeraldSoft,
    borderColor: colors.emerald,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxDone: {
    backgroundColor: colors.emerald,
    borderColor: colors.emerald,
  },
  checkText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    flex: 1,
  },
  doneWrap: {
    alignItems: 'center',
    paddingTop: spacing.xxl,
    gap: spacing.md,
  },
  doneTitle: {
    ...typography.hero,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  doneSub: {
    ...typography.h3,
    color: colors.emeraldLip,
    textAlign: 'center',
  },
});
