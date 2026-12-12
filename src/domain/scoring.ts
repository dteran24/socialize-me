import { MiniSpinAnswer, MiniSpinEntry, MissionLog, PipMood } from '@/types/models';

export type ConfidenceBand = 'steady' | 'building' | 'high_tension';

export interface MiniSpinInterpretation {
  total: number;
  maxScore: 12;
  band: ConfidenceBand;
  title: string;
  summary: string;
  suggestExtraSupport: boolean;
}

export function calculateMiniSpinTotal(
  q1: MiniSpinAnswer,
  q2: MiniSpinAnswer,
  q3: MiniSpinAnswer,
): number {
  return q1 + q2 + q3;
}

export function interpretMiniSpin(total: number): MiniSpinInterpretation {
  const clamped = Math.max(0, Math.min(12, Math.round(total)));

  if (clamped <= 3) {
    return {
      total: clamped,
      maxScore: 12,
      band: 'steady',
      title: 'Steady Foundation',
      summary:
        'Social moments feel fairly manageable right now. You can use Socialize Me to stretch into bolder conversations and keep your momentum warm.',
      suggestExtraSupport: false,
    };
  }

  if (clamped <= 5) {
    return {
      total: clamped,
      maxScore: 12,
      band: 'building',
      title: 'Growing Courage',
      summary:
        'Some social situations trigger noticeable tension, and gradual, low-pressure reps are a great fit for building steady confidence.',
      suggestExtraSupport: false,
    };
  }

  return {
    total: clamped,
    maxScore: 12,
    band: 'high_tension',
    title: 'High Social Tension',
    summary:
      'Social situations have been feeling heavy lately — you are in a kind place to take tiny, manageable steps. Alongside self-help practice, speaking with a qualified therapist can also be a helpful extra layer of support.',
    suggestExtraSupport: true,
  };
}

export interface MiniSpinTrend {
  baseline: number;
  latest: number;
  delta: number;
  improved: boolean;
}

export function getMiniSpinTrend(
  history: MiniSpinEntry[],
): MiniSpinTrend | null {
  if (history.length < 2) return null;
  const baseline = history[0].total;
  const latest = history[history.length - 1].total;
  const delta = latest - baseline;
  return {
    baseline,
    latest,
    delta,
    improved: delta < 0,
  };
}

export interface ExpectancyViolationInsight {
  sudsGap: number;
  beliefDrop: number;
  wentBetterThanExpected: boolean;
  pipMood: PipMood;
  headline: string;
  detail: string;
}

export function evaluateExpectancyViolation(
  log: Pick<
    MissionLog,
    'expectedSuds' | 'actualSuds' | 'beliefBefore' | 'beliefAfter' | 'usedSmallerStep'
  >,
): ExpectancyViolationInsight {
  const sudsGap = log.expectedSuds - log.actualSuds;
  const beliefDrop = log.beliefBefore - log.beliefAfter;
  const wentBetterThanExpected = sudsGap >= 10 || beliefDrop >= 15;

  if (sudsGap >= 15) {
    return {
      sudsGap,
      beliefDrop,
      wentBetterThanExpected: true,
      pipMood: 'celebrating',
      headline: `Reality was ${sudsGap} points kinder than fear!`,
      detail:
        'Your brain predicted a bigger wave than what actually happened. That surprise is exactly how lasting social confidence is wired.',
    };
  }

  if (wentBetterThanExpected) {
    return {
      sudsGap,
      beliefDrop,
      wentBetterThanExpected: true,
      pipMood: 'celebrating',
      headline: 'Your feared prediction lost its grip!',
      detail:
        beliefDrop >= 15
          ? `Your belief in the feared outcome dropped by ${beliefDrop}%. Real-world evidence beats anxious guessing every time.`
          : `Actual tension was ${sudsGap} points lower than expected — another solid piece of counter-evidence.`,
    };
  }

  return {
    sudsGap,
    beliefDrop,
    wentBetterThanExpected: false,
    pipMood: 'proud',
    headline: log.usedSmallerStep
      ? 'Smart pacing — you showed up anyway!'
      : 'Pure courage — you stayed in the moment!',
    detail:
      'Even when anxiety stays high, showing up without retreating teaches your brain: "I can feel nervous and still handle this." That counts as a full win.',
  };
}
