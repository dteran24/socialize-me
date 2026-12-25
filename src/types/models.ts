export type FocusArea =
  | 'everyday_public'
  | 'small_talk'
  | 'making_friends'
  | 'work_school'
  | 'assertiveness';

export interface FocusAreaMeta {
  id: FocusArea;
  label: string;
  shortLabel: string;
  description: string;
}

export const FOCUS_AREAS: FocusAreaMeta[] = [
  {
    id: 'everyday_public',
    label: 'Everyday Public',
    shortLabel: 'Public',
    description: 'Cafes, stores, checkout lines, walking into rooms',
  },
  {
    id: 'small_talk',
    label: 'Small Talk',
    shortLabel: 'Small Talk',
    description: 'Casual hellos, brief chats, bridging awkward pauses',
  },
  {
    id: 'making_friends',
    label: 'Making Friends',
    shortLabel: 'Friends',
    description: 'Reaching out first, deepening chats, joining hangouts',
  },
  {
    id: 'work_school',
    label: 'Work & School',
    shortLabel: 'Work/School',
    description: 'Speaking up in meetings, classes, or group calls',
  },
  {
    id: 'assertiveness',
    label: 'Assertiveness',
    shortLabel: 'Assertive',
    description: 'Asking for what you need and setting calm boundaries',
  },
];

export type PipMood =
  | 'shy'
  | 'encouraging'
  | 'calm'
  | 'curious'
  | 'proud'
  | 'celebrating';

export type PipGrowthStage = 1 | 2 | 3 | 4;

export type DenSlotId = 'rug' | 'plant' | 'lamp' | 'window' | 'bed';

export type DenItemLevel = 0 | 1 | 2 | 3;

export type DenState = Record<DenSlotId, DenItemLevel>;

export type PipOutfitId = 'none' | 'beanie' | 'glasses' | 'scarf' | 'flower_crown';

export interface DailyGlowState {
  dateKey: string;
  /** 0..100 compassionate daily Courage Glow */
  value: number;
  petsToday: number;
}

export type MiniSpinAnswer = 0 | 1 | 2 | 3 | 4;

export interface MiniSpinEntry {
  id: string;
  /** Item 1: Fear of embarrassment causes me to avoid doing things or speaking to people */
  q1: MiniSpinAnswer;
  /** Item 2: I avoid activities in which I am the center of attention */
  q2: MiniSpinAnswer;
  /** Item 3: Being embarrassed or looking stupid are among my worst fears */
  q3: MiniSpinAnswer;
  total: number;
  takenAt: string;
}

export type NodeKind = 'lesson' | 'drill' | 'mission' | 'boss';

export interface LessonConceptCard {
  type: 'concept';
  title: string;
  body: string;
  takeaway: string;
  pipMood: PipMood;
}

export interface LessonQuizCard {
  type: 'quiz';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonAuditCard {
  type: 'audit';
  prompt: string;
  helperText: string;
  choices: string[];
  minSelect?: number;
}

export interface LessonReflectionCard {
  type: 'reflection';
  prompt: string;
  placeholder: string;
  exampleHint: string;
}

export type LessonCard =
  | LessonConceptCard
  | LessonQuizCard
  | LessonAuditCard
  | LessonReflectionCard;

export interface SmallerStepVariant {
  title: string;
  description: string;
  suggestedSuds: number;
}

export interface PathNode {
  id: string;
  unitId: string;
  orderInUnit: number;
  globalOrder: number;
  kind: NodeKind;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  xpReward: number;
  sudsRange: [number, number];
  focusAreas: FocusArea[];
  lessonCards?: LessonCard[];
  missionPrompt?: string;
  missionTips?: string[];
  suggestedSafetyBehaviors?: string[];
  smallerStep?: SmallerStepVariant;
}

export interface CurriculumUnit {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  sudsRange: [number, number];
  accentColor: string;
  lipColor: string;
  softColor: string;
  nodes: PathNode[];
}

export interface MissionLog {
  id: string;
  nodeId?: string;
  ladderItemId?: string;
  title: string;
  usedSmallerStep: boolean;
  completedAt: string;
  expectedSuds: number;
  actualSuds: number;
  fearedPrediction: string;
  beliefBefore: number;
  beliefAfter: number;
  droppedSafetyBehavior: string;
  realityOutcome: string;
  xpEarned: number;
}

export interface FearLadderItem {
  id: string;
  title: string;
  description: string;
  focusArea: FocusArea;
  targetSuds: number;
  isCustom: boolean;
  attempts: number;
  bestActualSuds?: number;
  lastCompletedAt?: string;
  createdAt: string;
}

export type CognitiveTrapId =
  | 'mind_reading'
  | 'spotlight_effect'
  | 'catastrophizing'
  | 'fortune_telling'
  | 'all_or_nothing'
  | 'emotional_reasoning';

export interface ThoughtReframeEntry {
  id: string;
  situation: string;
  automaticThought: string;
  cognitiveTraps: CognitiveTrapId[];
  balancedThought: string;
  createdAt: string;
}

export interface RuminationReleaseEntry {
  id: string;
  eventSummary: string;
  criticStory: string;
  friendPerspective: string;
  nextSmallKindness: string;
  closedAt: string;
}

export type DailyQuestKind = 'complete_node' | 'use_toolkit' | 'log_mission';

export interface DailyQuest {
  id: string;
  dateKey: string;
  kind: DailyQuestKind;
  title: string;
  target: number;
  progress: number;
  xpReward: number;
  claimed: boolean;
}

export type BadgeId =
  | 'first_step'
  | 'shield_dropper'
  | 'prediction_tester'
  | 'steady_streak_3'
  | 'steady_streak_7'
  | 'calm_navigator'
  | 'thought_alchemist'
  | 'loop_closer'
  | 'unit_1_complete'
  | 'brave_ten';

export interface EarnedBadge {
  id: BadgeId;
  earnedAt: string;
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastActiveDateKey: string | null;
  shieldsAvailable: number;
  activeDaysSinceLastShield: number;
  shieldedDateKeys: string[];
}

export type ReminderMode = 'smart' | 'daily';

export type HomeLocationSource = 'auto' | 'current_location';

export interface HomeLocation {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  source: HomeLocationSource;
  learnedAt: string;
}

export interface NightLocationSample {
  latitude: number;
  longitude: number;
  timestamp: string;
  nightKey: string;
}

export type PresenceState = 'unknown' | 'home' | 'away';

export interface SmartReminderState {
  homeStatus: 'unconfigured' | 'learning' | 'ready';
  homeLocation: HomeLocation | null;
  learningSamples: NightLocationSample[];
  presence: PresenceState;
  lastEnteredHomeAt: string | null;
  lastLeftHomeAt: string | null;
  lastHomeNudgeBatchAt: string | null;
  lastOutsideNudgeDateKey: string | null;
  pendingOutsideNudgeId: string | null;
  pendingHomeNudgeIds: string[];
}

export interface ReminderSettings {
  enabled: boolean;
  mode: ReminderMode;
  hour: number;
  minute: number;
  smart: SmartReminderState;
}

export function createDefaultSmartReminderState(): SmartReminderState {
  return {
    homeStatus: 'unconfigured',
    homeLocation: null,
    learningSamples: [],
    presence: 'unknown',
    lastEnteredHomeAt: null,
    lastLeftHomeAt: null,
    lastHomeNudgeBatchAt: null,
    lastOutsideNudgeDateKey: null,
    pendingOutsideNudgeId: null,
    pendingHomeNudgeIds: [],
  };
}

export function normalizeReminderSettings(
  input?: Partial<ReminderSettings> | null,
): ReminderSettings {
  const defaultSmart = createDefaultSmartReminderState();
  const rawSmart = input?.smart;
  return {
    enabled: typeof input?.enabled === 'boolean' ? input.enabled : false,
    mode: input?.mode === 'smart' || input?.mode === 'daily' ? input.mode : 'daily',
    hour: typeof input?.hour === 'number' ? input.hour : 18,
    minute: typeof input?.minute === 'number' ? input.minute : 0,
    smart: {
      ...defaultSmart,
      ...(rawSmart ?? {}),
      lastHomeNudgeBatchAt:
        typeof rawSmart?.lastHomeNudgeBatchAt === 'string'
          ? rawSmart.lastHomeNudgeBatchAt
          : null,
      learningSamples: Array.isArray(rawSmart?.learningSamples)
        ? rawSmart.learningSamples
        : [],
      pendingHomeNudgeIds: Array.isArray(rawSmart?.pendingHomeNudgeIds)
        ? rawSmart.pendingHomeNudgeIds
        : [],
      pendingOutsideNudgeId:
        typeof rawSmart?.pendingOutsideNudgeId === 'string'
          ? rawSmart.pendingOutsideNudgeId
          : null,
    },
  };
}

export interface UserProfile {
  displayName: string;
  onboardingCompleted: boolean;
  disclaimerAcceptedAt: string | null;
  focusAreas: FocusArea[];
  createdAt: string;
}

export const CURRENT_SCHEMA_VERSION = 1;

export interface AppStateSnapshot {
  schemaVersion: number;
  profile: UserProfile;
  xp: number;
  acorns: number;
  den: DenState;
  ownedOutfits: PipOutfitId[];
  equippedOutfit: PipOutfitId;
  dailyGlow: DailyGlowState;
  completedNodeIds: string[];
  missionLogs: MissionLog[];
  miniSpinHistory: MiniSpinEntry[];
  fearLadder: FearLadderItem[];
  reframeEntries: ThoughtReframeEntry[];
  ruminationEntries: RuminationReleaseEntry[];
  resetCount: number;
  streak: StreakState;
  dailyQuests: DailyQuest[];
  earnedBadges: EarnedBadge[];
  reminders: ReminderSettings;
}
