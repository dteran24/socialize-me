import { CURRICULUM_UNITS } from '@/data/curriculum';
import {
  AppStateSnapshot,
  BadgeId,
  DailyQuest,
  DailyQuestKind,
  EarnedBadge,
  PipGrowthStage,
  StreakState,
} from '@/types/models';

export const INITIAL_STREAK_SHIELDS = 2;
export const MAX_STREAK_SHIELDS = 5;
export const ACTIVE_DAYS_PER_SHIELD = 5;

export interface LevelInfo {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progress: number;
  pipStage: PipGrowthStage;
  stageTitle: string;
}

/**
 * Gentle Duolingo-style XP curve:
 * Level 1 -> 2 takes 100 XP, Level 2 -> 3 takes 150 XP, etc.
 */
export function getLevelInfo(totalXp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = safeXp;
  let needed = 100;

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = 100 + (level - 1) * 50;
  }

  const pipStage = getPipGrowthStage(level);
  const stageTitles: Record<PipGrowthStage, string> = {
    1: 'Curious Kit',
    2: 'Steady Sprout',
    3: 'Brave Trailblazer',
    4: 'Radiant Fox',
  };

  return {
    level,
    xpIntoLevel: remaining,
    xpForNextLevel: needed,
    progress: needed > 0 ? remaining / needed : 0,
    pipStage,
    stageTitle: stageTitles[pipStage],
  };
}

export function getPipGrowthStage(level: number): PipGrowthStage {
  if (level <= 2) return 1;
  if (level <= 4) return 2;
  if (level <= 7) return 3;
  return 4;
}

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKeyToUtcMs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function diffCalendarDays(fromKey: string, toKey: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round(
    (parseDateKeyToUtcMs(toKey) - parseDateKeyToUtcMs(fromKey)) / msPerDay,
  );
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const msPerDay = 24 * 60 * 60 * 1000;
  const next = new Date(parseDateKeyToUtcMs(dateKey) + days * msPerDay);
  const y = next.getUTCFullYear();
  const m = (next.getUTCMonth() + 1).toString().padStart(2, '0');
  const d = next.getUTCDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialStreakState(): StreakState {
  return {
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDateKey: null,
    shieldsAvailable: INITIAL_STREAK_SHIELDS,
    activeDaysSinceLastShield: 0,
    shieldedDateKeys: [],
  };
}

export interface StreakUpdateResult {
  streak: StreakState;
  shieldsUsed: number;
  shieldEarned: boolean;
  wasNewDay: boolean;
}

/**
 * Compassionate streak engine:
 * - Same calendar day -> no change.
 * - Consecutive day -> +1 streak.
 * - Missed days -> auto-applies Streak Shields if enough are available to cover the gap.
 * - Every 5 active days -> +1 Streak Shield (up to MAX_STREAK_SHIELDS).
 */
export function recordDailyActivity(
  current: StreakState,
  todayKey: string,
): StreakUpdateResult {
  if (current.lastActiveDateKey === todayKey) {
    return {
      streak: current,
      shieldsUsed: 0,
      shieldEarned: false,
      wasNewDay: false,
    };
  }

  let nextStreak = 1;
  let shieldsAvailable = current.shieldsAvailable;
  let shieldsUsed = 0;
  const shieldedDateKeys = [...current.shieldedDateKeys];

  if (current.lastActiveDateKey) {
    const gap = diffCalendarDays(current.lastActiveDateKey, todayKey);
    if (gap <= 0) {
      // Clock moved backward or out-of-order date; preserve current streak safely
      return {
        streak: current,
        shieldsUsed: 0,
        shieldEarned: false,
        wasNewDay: false,
      };
    } else if (gap === 1) {
      nextStreak = current.currentStreak + 1;
    } else {
      const missedDays = gap - 1;
      if (shieldsAvailable >= missedDays) {
        shieldsAvailable -= missedDays;
        shieldsUsed = missedDays;
        for (let i = 1; i <= missedDays; i++) {
          shieldedDateKeys.push(addDaysToDateKey(current.lastActiveDateKey, i));
        }
        nextStreak = current.currentStreak + 1;
      } else {
        // Gentle reset without taking away remaining shields
        nextStreak = 1;
      }
    }
  }

  let activeDaysSinceLastShield = current.activeDaysSinceLastShield + 1;
  let shieldEarned = false;

  if (activeDaysSinceLastShield >= ACTIVE_DAYS_PER_SHIELD) {
    activeDaysSinceLastShield -= ACTIVE_DAYS_PER_SHIELD;
    if (shieldsAvailable < MAX_STREAK_SHIELDS) {
      shieldsAvailable += 1;
      shieldEarned = true;
    }
  }

  const longestStreak = Math.max(current.longestStreak, nextStreak);

  return {
    streak: {
      currentStreak: nextStreak,
      longestStreak,
      lastActiveDateKey: todayKey,
      shieldsAvailable,
      activeDaysSinceLastShield,
      shieldedDateKeys: shieldedDateKeys.slice(-30),
    },
    shieldsUsed,
    shieldEarned,
    wasNewDay: true,
  };
}

export function createDailyQuests(dateKey: string): DailyQuest[] {
  return [
    {
      id: `quest-${dateKey}-node`,
      dateKey,
      kind: 'complete_node',
      title: 'Complete 1 step on your path',
      target: 1,
      progress: 0,
      xpReward: 15,
      claimed: false,
    },
    {
      id: `quest-${dateKey}-toolkit`,
      dateKey,
      kind: 'use_toolkit',
      title: 'Use any CBT Toolkit exercise',
      target: 1,
      progress: 0,
      xpReward: 15,
      claimed: false,
    },
    {
      id: `quest-${dateKey}-mission`,
      dateKey,
      kind: 'log_mission',
      title: 'Log a real-world brave rep',
      target: 1,
      progress: 0,
      xpReward: 25,
      claimed: false,
    },
  ];
}

export function ensureTodayQuests(
  quests: DailyQuest[],
  todayKey: string,
): DailyQuest[] {
  const hasToday =
    quests.length > 0 && quests.every((q) => q.dateKey === todayKey);
  return hasToday ? quests : createDailyQuests(todayKey);
}

export function incrementDailyQuest(
  quests: DailyQuest[],
  todayKey: string,
  kind: DailyQuestKind,
): { quests: DailyQuest[]; bonusXp: number } {
  const todayQuests = ensureTodayQuests(quests, todayKey);
  let bonusXp = 0;

  const updated = todayQuests.map((quest) => {
    if (quest.kind !== kind) return quest;
    const nextProgress = Math.min(quest.target, quest.progress + 1);
    const newlyCompleted = nextProgress >= quest.target && !quest.claimed;
    if (newlyCompleted) {
      bonusXp += quest.xpReward;
    }
    return {
      ...quest,
      progress: nextProgress,
      claimed: newlyCompleted ? true : quest.claimed,
    };
  });

  return { quests: updated, bonusXp };
}

export function evaluateNewBadges(
  snapshot: Pick<
    AppStateSnapshot,
    | 'completedNodeIds'
    | 'missionLogs'
    | 'streak'
    | 'resetCount'
    | 'reframeEntries'
    | 'ruminationEntries'
    | 'earnedBadges'
  >,
  nowIso: string = new Date().toISOString(),
): EarnedBadge[] {
  const owned = new Set(snapshot.earnedBadges.map((b) => b.id));
  const unlocked: EarnedBadge[] = [];

  const grant = (id: BadgeId, condition: boolean) => {
    if (condition && !owned.has(id)) {
      owned.add(id);
      unlocked.push({ id, earnedAt: nowIso });
    }
  };

  const unit1NodeIds = CURRICULUM_UNITS[0]?.nodes.map((n) => n.id) ?? [];
  const completedSet = new Set(snapshot.completedNodeIds);

  grant('first_step', snapshot.completedNodeIds.length >= 1);
  grant(
    'shield_dropper',
    snapshot.missionLogs.some(
      (log) => log.droppedSafetyBehavior.trim().length > 0,
    ),
  );
  grant('prediction_tester', snapshot.missionLogs.length >= 3);
  grant('steady_streak_3', snapshot.streak.longestStreak >= 3);
  grant('steady_streak_7', snapshot.streak.longestStreak >= 7);
  grant('calm_navigator', snapshot.resetCount >= 1);
  grant('thought_alchemist', snapshot.reframeEntries.length >= 1);
  grant('loop_closer', snapshot.ruminationEntries.length >= 1);
  grant(
    'unit_1_complete',
    unit1NodeIds.length > 0 && unit1NodeIds.every((id) => completedSet.has(id)),
  );
  grant('brave_ten', snapshot.completedNodeIds.length >= 10);

  return unlocked;
}
