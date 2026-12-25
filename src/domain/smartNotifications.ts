import { toDateKey } from '@/domain/gamification';
import {
  FearLadderItem,
  MissionLog,
  ReminderSettings,
  SmartReminderState,
} from '@/types/models';

export const DAYTIME_START_HOUR = 8;
export const DAYTIME_END_HOUR = 21;
export const DEFAULT_CLAMPED_HOUR = 10;
export const HOME_INACTIVITY_INTERVAL_DAYS = 5;
export const HOME_NUDGE_BATCH_SIZE = 6;
export const HOME_NUDGE_REPLENISH_THRESHOLD = 3;
const REPLENISH_AFTER_DAYS_MS = 20 * 24 * 60 * 60 * 1000;

export interface OutsideNudgeDescriptor {
  mode: 'immediate' | 'deferred';
  fireAt?: Date;
  title: string;
  body: string;
  ladderItemId?: string;
}

export interface GeofenceEnterDecision {
  nextSmart: SmartReminderState;
  cancelOutsideNudgeId: string | null;
  cancelHomeNudgeIds: string[];
  scheduleHomeNudgeDates: Date[];
}

export interface GeofenceExitDecision {
  nextSmart: SmartReminderState;
  cancelHomeNudgeIds: string[];
  outsideNudge: OutsideNudgeDescriptor | null;
}

export function pickSuggestedFearLadderItem(
  fearLadder: FearLadderItem[],
): FearLadderItem | null {
  if (fearLadder.length === 0) return null;
  return (
    [...fearLadder].sort(
      (a, b) => a.attempts - b.attempts || a.targetSuds - b.targetSuds,
    )[0] ?? null
  );
}

function clampToDaytime(date: Date): Date {
  const result = new Date(date.getTime());
  const hour = result.getHours();
  if (hour < DAYTIME_START_HOUR) {
    result.setHours(DEFAULT_CLAMPED_HOUR, 0, 0, 0);
  } else if (hour >= DAYTIME_END_HOUR) {
    result.setDate(result.getDate() + 1);
    result.setHours(DEFAULT_CLAMPED_HOUR, 0, 0, 0);
  }
  return result;
}

export function computeHomeNudgeScheduleDates(
  fromDate: Date,
  count: number = HOME_NUDGE_BATCH_SIZE,
): Date[] {
  const dates: Date[] = [];
  for (let i = 1; i <= count; i++) {
    const target = new Date(fromDate.getTime());
    target.setDate(target.getDate() + i * HOME_INACTIVITY_INTERVAL_DAYS);
    dates.push(clampToDaytime(target));
  }
  return dates;
}

export function shouldReplenishHomeNudges(
  smart: SmartReminderState,
  now: Date,
): boolean {
  if (smart.homeStatus !== 'ready' || smart.presence !== 'home') {
    return false;
  }
  if (smart.pendingHomeNudgeIds.length < HOME_NUDGE_REPLENISH_THRESHOLD) {
    return true;
  }
  const batchRefIso = smart.lastHomeNudgeBatchAt ?? smart.lastEnteredHomeAt;
  if (batchRefIso) {
    const batchMs = Date.parse(batchRefIso);
    if (
      Number.isFinite(batchMs) &&
      now.getTime() - batchMs >= REPLENISH_AFTER_DAYS_MS
    ) {
      return true;
    }
  }
  return false;
}

export function evaluateGeofenceEnter(
  reminders: ReminderSettings,
  now: Date,
): GeofenceEnterDecision {
  const cancelOutsideNudgeId = reminders.smart.pendingOutsideNudgeId;
  const cancelHomeNudgeIds = [...reminders.smart.pendingHomeNudgeIds];
  const shouldSchedule = reminders.enabled && reminders.mode === 'smart';
  const scheduleHomeNudgeDates = shouldSchedule
    ? computeHomeNudgeScheduleDates(now)
    : [];
  const canceledBeforeDaytime =
    cancelOutsideNudgeId !== null && now.getHours() < DAYTIME_START_HOUR;

  return {
    nextSmart: {
      ...reminders.smart,
      presence: 'home',
      lastEnteredHomeAt: now.toISOString(),
      lastHomeNudgeBatchAt: shouldSchedule
        ? now.toISOString()
        : reminders.smart.lastHomeNudgeBatchAt,
      lastOutsideNudgeDateKey: canceledBeforeDaytime
        ? null
        : reminders.smart.lastOutsideNudgeDateKey,
      pendingOutsideNudgeId: null,
      pendingHomeNudgeIds: [],
    },
    cancelOutsideNudgeId,
    cancelHomeNudgeIds,
    scheduleHomeNudgeDates,
  };
}

export function evaluateGeofenceExit(input: {
  reminders: ReminderSettings;
  fearLadder: FearLadderItem[];
  missionLogs: MissionLog[];
  now: Date;
}): GeofenceExitDecision {
  const { reminders, fearLadder, missionLogs, now } = input;
  const smart = reminders.smart;
  const cancelHomeNudgeIds = [...smart.pendingHomeNudgeIds];
  const nowIso = now.toISOString();
  const todayKey = toDateKey(now);

  const baseNextSmart: SmartReminderState = {
    ...smart,
    presence: 'away',
    lastLeftHomeAt: nowIso,
    pendingHomeNudgeIds: [],
  };

  // Ignore initial OS geofence state report on startup when we've never seen the user at home
  if (smart.presence === 'unknown' && smart.lastEnteredHomeAt === null) {
    return {
      nextSmart: baseNextSmart,
      cancelHomeNudgeIds,
      outsideNudge: null,
    };
  }

  // Only fire if smart reminders are active and we weren't already marked away
  if (
    !reminders.enabled ||
    reminders.mode !== 'smart' ||
    smart.presence === 'away'
  ) {
    return {
      nextSmart: baseNextSmart,
      cancelHomeNudgeIds,
      outsideNudge: null,
    };
  }

  // Max 1 outside nudge per calendar day
  if (smart.lastOutsideNudgeDateKey === todayKey) {
    return {
      nextSmart: baseNextSmart,
      cancelHomeNudgeIds,
      outsideNudge: null,
    };
  }

  // Skip if user already logged a mission today
  const loggedMissionToday = missionLogs.some((log) => {
    const d = new Date(log.completedAt);
    return Number.isFinite(d.getTime()) && toDateKey(d) === todayKey;
  });
  if (loggedMissionToday) {
    return {
      nextSmart: baseNextSmart,
      cancelHomeNudgeIds,
      outsideNudge: null,
    };
  }

  const localHour = now.getHours();
  if (localHour >= DAYTIME_END_HOUR) {
    return {
      nextSmart: baseNextSmart,
      cancelHomeNudgeIds,
      outsideNudge: null,
    };
  }

  const suggested = pickSuggestedFearLadderItem(fearLadder);
  const title = "You're out — ready for a quick rep?";
  const body = suggested
    ? `Try: ${suggested.title}`
    : 'Pick one tiny 2-minute social step with Pip while you are out.';

  if (localHour < DAYTIME_START_HOUR) {
    const fireAt = new Date(now.getTime());
    fireAt.setHours(DAYTIME_START_HOUR, 0, 0, 0);
    return {
      nextSmart: {
        ...baseNextSmart,
        lastOutsideNudgeDateKey: todayKey,
      },
      cancelHomeNudgeIds,
      outsideNudge: {
        mode: 'deferred',
        fireAt,
        title,
        body,
        ladderItemId: suggested?.id,
      },
    };
  }

  return {
    nextSmart: {
      ...baseNextSmart,
      lastOutsideNudgeDateKey: todayKey,
    },
    cancelHomeNudgeIds,
    outsideNudge: {
      mode: 'immediate',
      title,
      body,
      ladderItemId: suggested?.id,
    },
  };
}
