import { create } from 'zustand';

import { getNodeById } from '@/data/curriculum';
import {
  getNextDenUpgrade,
  INITIAL_DEN_STATE,
  PIP_OUTFITS,
} from '@/data/denCatalog';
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
  DailyGlowState,
  DenItemLevel,
  DenSlotId,
  EarnedBadge,
  FearLadderItem,
  FocusArea,
  MiniSpinAnswer,
  MiniSpinEntry,
  MissionLog,
  normalizeReminderSettings,
  PipOutfitId,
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

function ensureTodayGlow(
  glow: DailyGlowState | undefined,
  todayKey: string,
): DailyGlowState {
  if (glow && glow.dateKey === todayKey) {
    return glow;
  }
  return {
    dateKey: todayKey,
    value: 15, // Pip starts each morning gently rested
    petsToday: 0,
  };
}

function addGlow(
  glow: DailyGlowState | undefined,
  todayKey: string,
  amount: number,
): DailyGlowState {
  const today = ensureTodayGlow(glow, todayKey);
  return {
    ...today,
    value: Math.min(100, today.value + amount),
  };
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
    acorns: 25,
    den: { ...INITIAL_DEN_STATE },
    ownedOutfits: ['none'],
    equippedOutfit: 'none',
    dailyGlow: {
      dateKey: todayKey,
      value: 20,
      petsToday: 0,
    },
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
    reminders: normalizeReminderSettings({
      enabled: false,
      mode: 'daily',
      hour: 18,
      minute: 0,
    }),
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
  acornsEarned: number;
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
  buyOrUpgradeDenSlot: (slotId: DenSlotId) => Promise<{
    ok: boolean;
    newLevel?: DenItemLevel;
    reason?: string;
  }>;
  buyOrEquipOutfit: (outfitId: PipOutfitId) => Promise<{
    ok: boolean;
    purchased?: boolean;
    reason?: string;
  }>;
  petPip: () => Promise<{ glowAdded: number }>;
  updateReminders: (reminders: ReminderSettings) => Promise<void>;
  resetAllProgress: () => Promise<void>;
}

function extractSnapshot(state: AppStoreState): AppStateSnapshot {
  return {
    schemaVersion: state.schemaVersion,
    profile: state.profile,
    xp: state.xp,
    acorns: state.acorns,
    den: state.den,
    ownedOutfits: state.ownedOutfits,
    equippedOutfit: state.equippedOutfit,
    dailyGlow: state.dailyGlow,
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
      const base = createInitialSnapshot();
      set({
        ...base,
        ...saved,
        acorns: typeof saved.acorns === 'number' ? saved.acorns : base.acorns,
        den: { ...INITIAL_DEN_STATE, ...(saved.den ?? {}) },
        ownedOutfits:
          Array.isArray(saved.ownedOutfits) && saved.ownedOutfits.length > 0
            ? saved.ownedOutfits
            : ['none'],
        equippedOutfit: saved.equippedOutfit ?? 'none',
        dailyGlow: ensureTodayGlow(saved.dailyGlow, todayKey),
        dailyQuests: ensureTodayQuests(saved.dailyQuests ?? [], todayKey),
        reminders: normalizeReminderSettings(saved.reminders),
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
      dailyGlow: ensureTodayGlow(current.dailyGlow, todayKey),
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
    const acornsEarned = alreadyDone ? 5 : 15;

    const completedNodeIds = alreadyDone
      ? current.completedNodeIds
      : [...current.completedNodeIds, nodeId];

    const streakRes = recordDailyActivity(current.streak, todayKey);
    const questRes = incrementDailyQuest(
      current.dailyQuests,
      todayKey,
      'complete_node',
    );
    const questAcorns = questRes.bonusXp > 0 ? 10 : 0;

    const draft: AppStateSnapshot = {
      ...extractSnapshot(current),
      xp: current.xp + xpEarned + questRes.bonusXp,
      acorns: current.acorns + acornsEarned + questAcorns,
      dailyGlow: addGlow(current.dailyGlow, todayKey, 25),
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
      acornsEarned: acornsEarned + questAcorns,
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
    const baseAcorns = input.usedSmallerStep ? 20 : 25;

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
    const missionQuestRes = incrementDailyQuest(
      current.dailyQuests,
      todayKey,
      'log_mission',
    );
    const nodeQuestRes = incrementDailyQuest(
      missionQuestRes.quests,
      todayKey,
      'complete_node',
    );
    const bonusXp = missionQuestRes.bonusXp + nodeQuestRes.bonusXp;
    const questAcorns =
      (missionQuestRes.bonusXp > 0 ? 10 : 0) +
      (nodeQuestRes.bonusXp > 0 ? 10 : 0);
    const acornsEarned = baseAcorns + questAcorns;

    const draft: AppStateSnapshot = {
      ...extractSnapshot(current),
      xp: current.xp + xpEarned + bonusXp,
      acorns: current.acorns + acornsEarned,
      dailyGlow: addGlow(current.dailyGlow, todayKey, 45),
      completedNodeIds,
      missionLogs: [log, ...current.missionLogs],
      fearLadder,
      streak: streakRes.streak,
      dailyQuests: nodeQuestRes.quests,
      reminders: current.reminders.smart.pendingOutsideNudgeId
        ? {
            ...current.reminders,
            smart: {
              ...current.reminders.smart,
              pendingOutsideNudgeId: null,
            },
          }
        : current.reminders,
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
      acornsEarned,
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
    const baseAcorns = 10;

    const streakRes = recordDailyActivity(current.streak, todayKey);
    const questRes = incrementDailyQuest(
      current.dailyQuests,
      todayKey,
      'use_toolkit',
    );
    const acornsEarned = baseAcorns + (questRes.bonusXp > 0 ? 10 : 0);

    const draft: AppStateSnapshot = {
      ...extractSnapshot(current),
      xp: current.xp + xpEarned + questRes.bonusXp,
      acorns: current.acorns + acornsEarned,
      dailyGlow: addGlow(current.dailyGlow, todayKey, 20),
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
      acornsEarned,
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
    const baseAcorns = 12;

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
    const acornsEarned = baseAcorns + (questRes.bonusXp > 0 ? 10 : 0);

    const draft: AppStateSnapshot = {
      ...extractSnapshot(current),
      xp: current.xp + xpEarned + questRes.bonusXp,
      acorns: current.acorns + acornsEarned,
      dailyGlow: addGlow(current.dailyGlow, todayKey, 20),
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
      acornsEarned,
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
    const baseAcorns = 12;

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
    const acornsEarned = baseAcorns + (questRes.bonusXp > 0 ? 10 : 0);

    const draft: AppStateSnapshot = {
      ...extractSnapshot(current),
      xp: current.xp + xpEarned + questRes.bonusXp,
      acorns: current.acorns + acornsEarned,
      dailyGlow: addGlow(current.dailyGlow, todayKey, 20),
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
      acornsEarned,
      newBadges,
      shieldsUsed: streakRes.shieldsUsed,
      shieldEarned: streakRes.shieldEarned,
    };
  },

  buyOrUpgradeDenSlot: async (slotId) => {
    const current = get();
    const currentLevel = current.den[slotId] ?? 0;
    const nextUpgrade = getNextDenUpgrade(slotId, currentLevel);
    if (!nextUpgrade) {
      return { ok: false, reason: 'Already at max level (Lv 3)!' };
    }
    if (current.acorns < nextUpgrade.cost) {
      return {
        ok: false,
        reason: `Need ${nextUpgrade.cost - current.acorns} more Acorns.`,
      };
    }

    const newLevel = nextUpgrade.level;
    const nextSnapshot: AppStateSnapshot = {
      ...extractSnapshot(current),
      acorns: current.acorns - nextUpgrade.cost,
      den: {
        ...current.den,
        [slotId]: newLevel,
      },
    };
    set({ ...nextSnapshot });
    await persistSnapshot(nextSnapshot);
    return { ok: true, newLevel };
  },

  buyOrEquipOutfit: async (outfitId) => {
    const current = get();
    const meta = PIP_OUTFITS.find((o) => o.id === outfitId);
    if (!meta) return { ok: false, reason: 'Outfit not found.' };

    const alreadyOwned = current.ownedOutfits.includes(outfitId);
    if (alreadyOwned) {
      const nextSnapshot: AppStateSnapshot = {
        ...extractSnapshot(current),
        equippedOutfit: outfitId,
      };
      set({ ...nextSnapshot });
      await persistSnapshot(nextSnapshot);
      return { ok: true, purchased: false };
    }

    if (current.acorns < meta.cost) {
      return {
        ok: false,
        reason: `Need ${meta.cost - current.acorns} more Acorns.`,
      };
    }

    const nextSnapshot: AppStateSnapshot = {
      ...extractSnapshot(current),
      acorns: current.acorns - meta.cost,
      ownedOutfits: [...current.ownedOutfits, outfitId],
      equippedOutfit: outfitId,
    };
    set({ ...nextSnapshot });
    await persistSnapshot(nextSnapshot);
    return { ok: true, purchased: true };
  },

  petPip: async () => {
    const todayKey = toDateKey();
    const current = get();
    const todayGlow = ensureTodayGlow(current.dailyGlow, todayKey);
    const glowAdded = todayGlow.petsToday < 3 ? 10 : 0;
    const nextGlow: DailyGlowState = {
      dateKey: todayKey,
      value: Math.min(100, todayGlow.value + glowAdded),
      petsToday: todayGlow.petsToday + 1,
    };
    const nextSnapshot: AppStateSnapshot = {
      ...extractSnapshot(current),
      dailyGlow: nextGlow,
    };
    set({ ...nextSnapshot });
    await persistSnapshot(nextSnapshot);
    return { glowAdded };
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
