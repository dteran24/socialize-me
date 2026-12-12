import { create } from 'zustand';

import { getNodeById } from '@/data/curriculum';
import {
  createDailyQuests,
  createInitialStreakState,
  ensureTodayQuests,
  evaluateNewBadges,
  incrementDailyQuest,
  recordDailyActivity,
  toDateKey,
} from '@/domain/gamification';
import { seedFearLadderForFocusAreas } from '@/domain/pathLogic';
import { calculateMiniSpinTotal } from '@/domain/scoring';
import {
  defaultStorageRepository,
  StorageRepository,
} from '@/storage/repository';
import {
  AppStateSnapshot,
  CognitiveTrapId,
  CURRENT_SCHEMA_VERSION,
  EarnedBadge,
  FearLadderItem,
  FocusArea,
  MiniSpinAnswer,
  MiniSpinEntry,
  MissionLog,
  ReminderSettings,
  RuminationReleaseEntry,
  ThoughtReframeEntry,
} from '@/types/models';

let activeRepository: StorageRepository = defaultStorageRepository;

export function setStorageRepository(repo: StorageRepository): void {
  activeRepository = repo;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createInitialSnapshot(
  now: Date = new Date(),
): AppStateSnapshot {
  const nowIso = now.toISOString();
  const todayKey = toDateKey(now);

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    profile: {
      displayName: 'Friend',
      onboardingCompleted: false,
      disclaimerAcceptedAt: null,
      focusAreas: ['everyday_public', 'small_talk'],
      createdAt: nowIso,
    },
    xp: 0,
    completedNodeIds: [],
    missionLogs: [],
    miniSpinHistory: [],
    fearLadder: [],
    reframeEntries: [],
    ruminationEntries: [],
    resetCount: 0,
    streak: createInitialStreakState(),
    dailyQuests: createDailyQuests(todayKey),
    earnedBadges: [],
    reminders: {
      enabled: false,
      hour: 18,
      minute: 0,
    },
  };
}

export interface OnboardingInput {
  displayName?: string;
  focusAreas: FocusArea[];
  miniSpin: {
    q1: MiniSpinAnswer;
    q2: MiniSpinAnswer;
    q3: MiniSpinAnswer;
  };
  reminders?: ReminderSettings;
}

export interface MissionCompletionInput {
  nodeId?: string;
  ladderItemId?: string;
  title: string;
  usedSmallerStep: boolean;
  expectedSuds: number;
  actualSuds: number;
  fearedPrediction: string;
  beliefBefore: number;
  beliefAfter: number;
  droppedSafetyBehavior: string;
  realityOutcome: string;
  baseXp?: number;
}

export interface ActivityRewardSummary {
  xpEarned: number;
  bonusXp: number;
  newBadges: EarnedBadge[];
  shieldsUsed: number;
  shieldEarned: boolean;
}

interface AppStoreState extends AppStateSnapshot {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  completeOnboarding: (input: OnboardingInput) => Promise<void>;
  completeLessonNode: (nodeId: string) => Promise<ActivityRewardSummary>;
  logMissionCompletion: (
    input: MissionCompletionInput,
  ) => Promise<ActivityRewardSummary>;
  addMiniSpinEntry: (
    q1: MiniSpinAnswer,
    q2: MiniSpinAnswer,
    q3: MiniSpinAnswer,
  ) => Promise<MiniSpinEntry>;
  addCustomLadderItem: (input: {
    title: string;
    description: string;
    focusArea: FocusArea;
    targetSuds: number;
  }) => Promise<FearLadderItem>;
  removeLadderItem: (id: string) => Promise<void>;
  logResetExercise: () => Promise<ActivityRewardSummary>;
  saveThoughtReframe: (input: {
    situation: string;
    automaticThought: string;
    cognitiveTraps: CognitiveTrapId[];
    balancedThought: string;
  }) => Promise<ActivityRewardSummary>;
  saveRuminationRelease: (input: {
    eventSummary: string;
    criticStory: string;
    friendPerspective: string;
    nextSmallKindness: string;
  }) => Promise<ActivityRewardSummary>;
  updateReminders: (reminders: ReminderSettings) => Promise<void>;
  resetAllProgress: () => Promise<void>;
}

function extractSnapshot(state: AppStoreState): AppStateSnapshot {
  return {
    schemaVersion: state.schemaVersion,
    profile: state.profile,
    xp: state.xp,
    completedNodeIds: state.completedNodeIds,
    missionLogs: state.missionLogs,
    miniSpinHistory: state.miniSpinHistory,
    fearLadder: state.fearLadder,
    reframeEntries: state.reframeEntries,
    ruminationEntries: state.ruminationEntries,
    resetCount: state.resetCount,
    streak: state.streak,
    dailyQuests: state.dailyQuests,
    earnedBadges: state.earnedBadges,
    reminders: state.reminders,
  };
}

async function persistSnapshot(snapshot: AppStateSnapshot): Promise<void> {
  try {
    await activeRepository.save(snapshot);
  } catch {
    // Keep UI responsive even if storage fails
  }
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  ...createInitialSnapshot(),
  hydrated: false,

  hydrate: async () => {
    const saved = await activeRepository.load();
    const todayKey = toDateKey();
    if (saved) {
      set({
        ...createInitialSnapshot(),
        ...saved,
        dailyQuests: ensureTodayQuests(saved.dailyQuests ?? [], todayKey),
        hydrated: true,
      });
    } else {
      set({
        ...createInitialSnapshot(),
        hydrated: true,
      });
    }
  },

  completeOnboarding: async (input) => {
    const nowIso = new Date().toISOString();
    const todayKey = toDateKey();
    const total = calculateMiniSpinTotal(
      input.miniSpin.q1,
      input.miniSpin.q2,
      input.miniSpin.q3,
    );
    const baselineEntry: MiniSpinEntry = {
      id: makeId('spin'),
      q1: input.miniSpin.q1,
      q2: input.miniSpin.q2,
      q3: input.miniSpin.q3,
      total,
      takenAt: nowIso,
    };

    const focusAreas: FocusArea[] =
      input.focusAreas.length > 0
        ? input.focusAreas
        : ['everyday_public', 'small_talk'];

    const seededLadder = seedFearLadderForFocusAreas(focusAreas, nowIso);
    const current = get();
    const nextSnapshot: AppStateSnapshot = {
      ...extractSnapshot(current),
      profile: {
        ...current.profile,
        displayName: input.displayName?.trim() || 'Friend',
        onboardingCompleted: true,
        disclaimerAcceptedAt: nowIso,
        focusAreas,
      },
      miniSpinHistory:
        current.miniSpinHistory.length > 0
          ? current.miniSpinHistory
          : [baselineEntry],
      fearLadder:
        current.fearLadder.length > 0 ? current.fearLadder : seededLadder,
      reminders: input.reminders ?? current.reminders,
      dailyQuests: ensureTodayQuests(current.dailyQuests, todayKey),
    };

    set({ ...nextSnapshot, hydrated: true });
    await persistSnapshot(nextSnapshot);
  },

  completeLessonNode: async (nodeId) => {
    const nowIso = new Date().toISOString();
    const todayKey = toDateKey();
    const current = get();
    const node = getNodeById(nodeId);
    const alreadyDone = current.completedNodeIds.includes(nodeId);
    const xpEarned = alreadyDone ? 10 : (node?.xpReward ?? 20);

    const completedNodeIds = alreadyDone
      ? current.completedNodeIds
      : [...current.completedNodeIds, nodeId];

    const streakRes = recordDailyActivity(current.streak, todayKey);
    const questRes = incrementDailyQuest(
      current.dailyQuests,
      todayKey,
      'complete_node',
    );

    const draft: AppStateSnapshot = {
      ...extractSnapshot(current),
      xp: current.xp + xpEarned + questRes.bonusXp,
      completedNodeIds,
      streak: streakRes.streak,
      dailyQuests: questRes.quests,
    };

    const newBadges = evaluateNewBadges(draft, nowIso);
    const finalSnapshot: AppStateSnapshot = {
      ...draft,
      earnedBadges: [...draft.earnedBadges, ...newBadges],
    };

    set({ ...finalSnapshot });
    await persistSnapshot(finalSnapshot);

    return {
      xpEarned,
      bonusXp: questRes.bonusXp,
      newBadges,
      shieldsUsed: streakRes.shieldsUsed,
      shieldEarned: streakRes.shieldEarned,
    };
  },

  logMissionCompletion: async (input) => {
    const nowIso = new Date().toISOString();
    const todayKey = toDateKey();
    const current = get();

    const node = input.nodeId ? getNodeById(input.nodeId) : undefined;
    const baseXp = input.baseXp ?? node?.xpReward ?? 40;
    const xpEarned = input.usedSmallerStep
      ? Math.max(20, Math.round(baseXp * 0.85))
      : baseXp;

    const log: MissionLog = {
      id: makeId('mission'),
      nodeId: input.nodeId,
      ladderItemId: input.ladderItemId,
      title: input.title,
      usedSmallerStep: input.usedSmallerStep,
      completedAt: nowIso,
      expectedSuds: input.expectedSuds,
      actualSuds: input.actualSuds,
      fearedPrediction: input.fearedPrediction.trim(),
      beliefBefore: input.beliefBefore,
      beliefAfter: input.beliefAfter,
      droppedSafetyBehavior: input.droppedSafetyBehavior.trim(),
      realityOutcome: input.realityOutcome.trim(),
      xpEarned,
    };

    const completedNodeIds =
      input.nodeId && !current.completedNodeIds.includes(input.nodeId)
        ? [...current.completedNodeIds, input.nodeId]
        : current.completedNodeIds;

    const fearLadder = input.ladderItemId
      ? current.fearLadder.map((item) => {
          if (item.id !== input.ladderItemId) return item;
          const bestActualSuds =
            item.bestActualSuds === undefined
              ? input.actualSuds
              : Math.min(item.bestActualSuds, input.actualSuds);
          return {
            ...item,
            attempts: item.attempts + 1,
            bestActualSuds,
            lastCompletedAt: nowIso,
          };
        })
      : current.fearLadder;

    const streakRes = recordDailyActivity(current.streak, todayKey);
    let questRes = incrementDailyQuest(
      current.dailyQuests,
      todayKey,
      'log_mission',
    );
    let bonusXp = questRes.bonusXp;
    if (input.nodeId) {
      const nodeQuestRes = incrementDailyQuest(
        questRes.quests,
        todayKey,
        'complete_node',
      );
      questRes = nodeQuestRes;
      bonusXp += nodeQuestRes.bonusXp;
    }

    const draft: AppStateSnapshot = {
      ...extractSnapshot(current),
      xp: current.xp + xpEarned + bonusXp,
      completedNodeIds,
      missionLogs: [log, ...current.missionLogs],
      fearLadder,
      streak: streakRes.streak,
      dailyQuests: questRes.quests,
    };

    const newBadges = evaluateNewBadges(draft, nowIso);
    const finalSnapshot: AppStateSnapshot = {
      ...draft,
      earnedBadges: [...draft.earnedBadges, ...newBadges],
    };

    set({ ...finalSnapshot });
    await persistSnapshot(finalSnapshot);

    return {
      xpEarned,
      bonusXp,
      newBadges,
      shieldsUsed: streakRes.shieldsUsed,
      shieldEarned: streakRes.shieldEarned,
    };
  },

  addMiniSpinEntry: async (q1, q2, q3) => {
    const nowIso = new Date().toISOString();
    const entry: MiniSpinEntry = {
      id: makeId('spin'),
      q1,
      q2,
      q3,
      total: calculateMiniSpinTotal(q1, q2, q3),
      takenAt: nowIso,
    };
    const current = get();
    const nextSnapshot: AppStateSnapshot = {
      ...extractSnapshot(current),
      miniSpinHistory: [...current.miniSpinHistory, entry],
    };
    set({ ...nextSnapshot });
    await persistSnapshot(nextSnapshot);
    return entry;
  },

  addCustomLadderItem: async (input) => {
    const nowIso = new Date().toISOString();
    const item: FearLadderItem = {
      id: makeId('ladder-custom'),
      title: input.title.trim(),
      description: input.description.trim(),
      focusArea: input.focusArea,
      targetSuds: Math.max(0, Math.min(100, Math.round(input.targetSuds))),
      isCustom: true,
      attempts: 0,
      createdAt: nowIso,
    };
    const current = get();
    const nextLadder = [...current.fearLadder, item].sort(
      (a, b) => a.targetSuds - b.targetSuds,
    );
    const nextSnapshot: AppStateSnapshot = {
      ...extractSnapshot(current),
      fearLadder: nextLadder,
    };
    set({ ...nextSnapshot });
    await persistSnapshot(nextSnapshot);
    return item;
  },

  removeLadderItem: async (id) => {
    const current = get();
    const nextSnapshot: AppStateSnapshot = {
      ...extractSnapshot(current),
      fearLadder: current.fearLadder.filter((item) => item.id !== id),
    };
    set({ ...nextSnapshot });
    await persistSnapshot(nextSnapshot);
  },

  logResetExercise: async () => {
    const nowIso = new Date().toISOString();
    const todayKey = toDateKey();
    const current = get();
    const xpEarned = 15;

    const streakRes = recordDailyActivity(current.streak, todayKey);
    const questRes = incrementDailyQuest(
      current.dailyQuests,
      todayKey,
      'use_toolkit',
    );

    const draft: AppStateSnapshot = {
      ...extractSnapshot(current),
      xp: current.xp + xpEarned + questRes.bonusXp,
      resetCount: current.resetCount + 1,
      streak: streakRes.streak,
      dailyQuests: questRes.quests,
    };

    const newBadges = evaluateNewBadges(draft, nowIso);
    const finalSnapshot: AppStateSnapshot = {
      ...draft,
      earnedBadges: [...draft.earnedBadges, ...newBadges],
    };

    set({ ...finalSnapshot });
    await persistSnapshot(finalSnapshot);

    return {
      xpEarned,
      bonusXp: questRes.bonusXp,
      newBadges,
      shieldsUsed: streakRes.shieldsUsed,
      shieldEarned: streakRes.shieldEarned,
    };
  },

  saveThoughtReframe: async (input) => {
    const nowIso = new Date().toISOString();
    const todayKey = toDateKey();
    const current = get();
    const xpEarned = 20;

    const entry: ThoughtReframeEntry = {
      id: makeId('reframe'),
      situation: input.situation.trim(),
      automaticThought: input.automaticThought.trim(),
      cognitiveTraps: input.cognitiveTraps,
      balancedThought: input.balancedThought.trim(),
      createdAt: nowIso,
    };

    const streakRes = recordDailyActivity(current.streak, todayKey);
    const questRes = incrementDailyQuest(
      current.dailyQuests,
      todayKey,
      'use_toolkit',
    );

    const draft: AppStateSnapshot = {
      ...extractSnapshot(current),
      xp: current.xp + xpEarned + questRes.bonusXp,
      reframeEntries: [entry, ...current.reframeEntries],
      streak: streakRes.streak,
      dailyQuests: questRes.quests,
    };

    const newBadges = evaluateNewBadges(draft, nowIso);
    const finalSnapshot: AppStateSnapshot = {
      ...draft,
      earnedBadges: [...draft.earnedBadges, ...newBadges],
    };

    set({ ...finalSnapshot });
    await persistSnapshot(finalSnapshot);

    return {
      xpEarned,
      bonusXp: questRes.bonusXp,
      newBadges,
      shieldsUsed: streakRes.shieldsUsed,
      shieldEarned: streakRes.shieldEarned,
    };
  },

  saveRuminationRelease: async (input) => {
    const nowIso = new Date().toISOString();
    const todayKey = toDateKey();
    const current = get();
    const xpEarned = 20;

    const entry: RuminationReleaseEntry = {
      id: makeId('rumination'),
      eventSummary: input.eventSummary.trim(),
      criticStory: input.criticStory.trim(),
      friendPerspective: input.friendPerspective.trim(),
      nextSmallKindness: input.nextSmallKindness.trim(),
      closedAt: nowIso,
    };

    const streakRes = recordDailyActivity(current.streak, todayKey);
    const questRes = incrementDailyQuest(
      current.dailyQuests,
      todayKey,
      'use_toolkit',
    );

    const draft: AppStateSnapshot = {
      ...extractSnapshot(current),
      xp: current.xp + xpEarned + questRes.bonusXp,
      ruminationEntries: [entry, ...current.ruminationEntries],
      streak: streakRes.streak,
      dailyQuests: questRes.quests,
    };

    const newBadges = evaluateNewBadges(draft, nowIso);
    const finalSnapshot: AppStateSnapshot = {
      ...draft,
      earnedBadges: [...draft.earnedBadges, ...newBadges],
    };

    set({ ...finalSnapshot });
    await persistSnapshot(finalSnapshot);

    return {
      xpEarned,
      bonusXp: questRes.bonusXp,
      newBadges,
      shieldsUsed: streakRes.shieldsUsed,
      shieldEarned: streakRes.shieldEarned,
    };
  },

  updateReminders: async (reminders) => {
    const current = get();
    const nextSnapshot: AppStateSnapshot = {
      ...extractSnapshot(current),
      reminders,
    };
    set({ ...nextSnapshot });
    await persistSnapshot(nextSnapshot);
  },

  resetAllProgress: async () => {
    const fresh = createInitialSnapshot();
    await activeRepository.clear();
    set({ ...fresh, hydrated: true });
  },
}));
