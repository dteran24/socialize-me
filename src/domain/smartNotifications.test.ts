import {
  computeHomeNudgeScheduleDates,
  evaluateGeofenceEnter,
  evaluateGeofenceExit,
  HOME_NUDGE_BATCH_SIZE,
  pickSuggestedFearLadderItem,
  shouldReplenishHomeNudges,
} from '@/domain/smartNotifications';
import {
  FearLadderItem,
  MissionLog,
  normalizeReminderSettings,
  ReminderSettings,
} from '@/types/models';

function makeSmartReminders(
  overrides: Partial<ReminderSettings['smart']> = {},
): ReminderSettings {
  return normalizeReminderSettings({
    enabled: true,
    mode: 'smart',
    hour: 18,
    minute: 0,
    smart: {
      homeStatus: 'ready',
      homeLocation: {
        latitude: 37.7749,
        longitude: -122.4194,
        radiusMeters: 150,
        source: 'auto',
        learnedAt: '2026-12-20T06:00:00.000Z',
      },
      learningSamples: [],
      presence: 'home',
      lastEnteredHomeAt: '2026-12-24T18:00:00.000Z',
      lastLeftHomeAt: null,
      lastHomeNudgeBatchAt: null,
      lastOutsideNudgeDateKey: null,
      pendingOutsideNudgeId: null,
      pendingHomeNudgeIds: ['home-1', 'home-2', 'home-3', 'home-4', 'home-5', 'home-6'],
      ...overrides,
    },
  });
}

const SAMPLE_LADDER: FearLadderItem[] = [
  {
    id: 'ladder-2',
    title: 'Ask a barista for a recommendation',
    description: 'Brief small talk at a cafe',
    focusArea: 'small_talk',
    targetSuds: 45,
    isCustom: false,
    attempts: 1,
    createdAt: '2026-12-20T00:00:00.000Z',
  },
  {
    id: 'ladder-1',
    title: 'Smile and say thanks at checkout',
    description: 'Warm glance and thanks',
    focusArea: 'everyday_public',
    targetSuds: 25,
    isCustom: false,
    attempts: 0,
    createdAt: '2026-12-20T00:00:00.000Z',
  },
  {
    id: 'ladder-3',
    title: 'Give a genuine compliment',
    description: 'Compliment a stranger',
    focusArea: 'small_talk',
    targetSuds: 55,
    isCustom: false,
    attempts: 0,
    createdAt: '2026-12-20T00:00:00.000Z',
  },
];

describe('smartNotifications', () => {
  it('picks the least-attempted, lowest-SUDS Fear Ladder item', () => {
    expect(pickSuggestedFearLadderItem(SAMPLE_LADDER)?.id).toBe('ladder-1');
    expect(pickSuggestedFearLadderItem([])).toBeNull();
  });

  it('computes 6 repeating 5-day home nudge dates with daytime clamping', () => {
    const afternoon = new Date(2026, 11, 25, 14, 0, 0);
    const afternoonDates = computeHomeNudgeScheduleDates(afternoon);
    expect(afternoonDates).toHaveLength(HOME_NUDGE_BATCH_SIZE);
    expect(afternoonDates[0].getDate()).toBe(30);
    expect(afternoonDates[0].getHours()).toBe(14);
    expect(afternoonDates[5].getHours()).toBe(14);

    // Late night (23:30) clamps to next morning 10:00 AM
    const lateNight = new Date(2026, 11, 25, 23, 30, 0);
    const lateDates = computeHomeNudgeScheduleDates(lateNight);
    expect(lateDates[0].getDate()).toBe(31);
    expect(lateDates[0].getHours()).toBe(10);
    expect(lateDates[0].getMinutes()).toBe(0);

    // Early morning (03:00) clamps to 10:00 AM same day
    const earlyMorning = new Date(2026, 11, 25, 3, 0, 0);
    const earlyDates = computeHomeNudgeScheduleDates(earlyMorning);
    expect(earlyDates[0].getDate()).toBe(30);
    expect(earlyDates[0].getHours()).toBe(10);
    expect(earlyDates[0].getMinutes()).toBe(0);
  });

  it('cancels deferred outside nudge and schedules 6 home nudges on geofence ENTER', () => {
    const reminders = makeSmartReminders({
      presence: 'away',
      pendingOutsideNudgeId: 'deferred-8am',
      pendingHomeNudgeIds: ['old-home-1'],
    });
    const now = new Date(2026, 11, 25, 7, 45, 0);

    const res = evaluateGeofenceEnter(reminders, now);
    expect(res.nextSmart.presence).toBe('home');
    expect(res.nextSmart.lastEnteredHomeAt).toBe(now.toISOString());
    expect(res.nextSmart.pendingOutsideNudgeId).toBeNull();
    expect(res.cancelOutsideNudgeId).toBe('deferred-8am');
    expect(res.cancelHomeNudgeIds).toEqual(['old-home-1']);
    expect(res.scheduleHomeNudgeDates).toHaveLength(6);
  });

  it('ignores initial startup EXIT when presence is unknown and never entered home', () => {
    const reminders = makeSmartReminders({
      presence: 'unknown',
      lastEnteredHomeAt: null,
      pendingHomeNudgeIds: [],
    });
    const now = new Date(2026, 11, 25, 14, 0, 0);

    const res = evaluateGeofenceExit({
      reminders,
      fearLadder: SAMPLE_LADDER,
      missionLogs: [],
      now,
    });
    expect(res.nextSmart.presence).toBe('away');
    expect(res.nextSmart.lastLeftHomeAt).toBe(now.toISOString());
    expect(res.outsideNudge).toBeNull();
  });

  it('fires an immediate outside nudge with suggested Fear Ladder item during daytime EXIT', () => {
    const reminders = makeSmartReminders({ presence: 'home' });
    const now = new Date(2026, 11, 25, 14, 0, 0);

    const res = evaluateGeofenceExit({
      reminders,
      fearLadder: SAMPLE_LADDER,
      missionLogs: [],
      now,
    });

    expect(res.nextSmart.presence).toBe('away');
    expect(res.cancelHomeNudgeIds).toHaveLength(6);
    expect(res.nextSmart.pendingHomeNudgeIds).toEqual([]);
    expect(res.nextSmart.lastOutsideNudgeDateKey).toBe('2026-12-25');
    expect(res.outsideNudge).not.toBeNull();
    expect(res.outsideNudge?.mode).toBe('immediate');
    expect(res.outsideNudge?.ladderItemId).toBe('ladder-1');
    expect(res.outsideNudge?.body).toContain('Smile and say thanks at checkout');
  });

  it('defers early-morning EXIT (<08:00) to 08:00 AM today', () => {
    const reminders = makeSmartReminders({ presence: 'home' });
    const now = new Date(2026, 11, 25, 7, 15, 0);

    const res = evaluateGeofenceExit({
      reminders,
      fearLadder: SAMPLE_LADDER,
      missionLogs: [],
      now,
    });

    expect(res.outsideNudge).not.toBeNull();
    expect(res.outsideNudge?.mode).toBe('deferred');
    expect(res.outsideNudge?.fireAt?.getHours()).toBe(8);
    expect(res.outsideNudge?.fireAt?.getMinutes()).toBe(0);
    expect(res.outsideNudge?.fireAt?.getDate()).toBe(25);
  });

  it('skips late-night EXIT (>=21:00)', () => {
    const reminders = makeSmartReminders({ presence: 'home' });
    const now = new Date(2026, 11, 25, 21, 30, 0);

    const res = evaluateGeofenceExit({
      reminders,
      fearLadder: SAMPLE_LADDER,
      missionLogs: [],
      now,
    });

    expect(res.outsideNudge).toBeNull();
    expect(res.cancelHomeNudgeIds).toHaveLength(6);
  });

  it('enforces max 1 outside nudge per day on duplicate EXITs', () => {
    const reminders = makeSmartReminders({
      presence: 'home',
      lastOutsideNudgeDateKey: '2026-12-25',
    });
    const now = new Date(2026, 11, 25, 16, 0, 0);

    const res = evaluateGeofenceExit({
      reminders,
      fearLadder: SAMPLE_LADDER,
      missionLogs: [],
      now,
    });

    expect(res.outsideNudge).toBeNull();
  });

  it('skips outside nudge if user already logged a mission today', () => {
    const reminders = makeSmartReminders({ presence: 'home' });
    const now = new Date(2026, 11, 25, 15, 0, 0);
    const todayLog: MissionLog = {
      id: 'm1',
      title: 'Said hi',
      usedSmallerStep: false,
      completedAt: new Date(2026, 11, 25, 10, 0, 0).toISOString(),
      expectedSuds: 40,
      actualSuds: 20,
      fearedPrediction: 'Awkward',
      beliefBefore: 50,
      beliefAfter: 15,
      droppedSafetyBehavior: 'Phone',
      realityOutcome: 'Went well',
      xpEarned: 40,
    };

    const res = evaluateGeofenceExit({
      reminders,
      fearLadder: SAMPLE_LADDER,
      missionLogs: [todayLog],
      now,
    });

    expect(res.outsideNudge).toBeNull();
  });

  it('falls back to a warm generic outside nudge when fearLadder is empty', () => {
    const reminders = makeSmartReminders({ presence: 'home' });
    const now = new Date(2026, 11, 25, 13, 0, 0);

    const res = evaluateGeofenceExit({
      reminders,
      fearLadder: [],
      missionLogs: [],
      now,
    });

    expect(res.outsideNudge).not.toBeNull();
    expect(res.outsideNudge?.ladderItemId).toBeUndefined();
    expect(res.outsideNudge?.body).toBeTruthy();
    expect(res.outsideNudge?.body).not.toContain('undefined');
  });

  it('detects when repeating home nudges should be replenished on foreground', () => {
    const now = new Date(2026, 11, 25, 12, 0, 0);
    const lowBatch = makeSmartReminders({
      presence: 'home',
      pendingHomeNudgeIds: ['id-1', 'id-2'],
    });
    expect(shouldReplenishHomeNudges(lowBatch.smart, now)).toBe(true);

    const fullBatch = makeSmartReminders({
      presence: 'home',
      lastEnteredHomeAt: new Date(2026, 11, 24, 12, 0, 0).toISOString(),
      pendingHomeNudgeIds: ['1', '2', '3', '4', '5', '6'],
    });
    expect(shouldReplenishHomeNudges(fullBatch.smart, now)).toBe(false);

    const awayState = makeSmartReminders({
      presence: 'away',
      pendingHomeNudgeIds: [],
    });
    expect(shouldReplenishHomeNudges(awayState.smart, now)).toBe(false);

    // Day 25 at home, but batch was just replenished on Day 21 -> must NOT replenish again
    const recentlyReplenished = makeSmartReminders({
      presence: 'home',
      lastEnteredHomeAt: new Date(2026, 11, 1, 12, 0, 0).toISOString(),
      lastHomeNudgeBatchAt: new Date(2026, 11, 22, 12, 0, 0).toISOString(),
      pendingHomeNudgeIds: ['1', '2', '3', '4', '5', '6'],
    });
    expect(shouldReplenishHomeNudges(recentlyReplenished.smart, now)).toBe(false);
  });

  it('clears lastOutsideNudgeDateKey when returning home before a deferred 08:00 nudge fires', () => {
    const reminders = makeSmartReminders({
      presence: 'away',
      lastOutsideNudgeDateKey: '2026-12-25',
      pendingOutsideNudgeId: 'deferred-8am',
    });
    const now = new Date(2026, 11, 25, 7, 45, 0);

    const res = evaluateGeofenceEnter(reminders, now);
    expect(res.cancelOutsideNudgeId).toBe('deferred-8am');
    expect(res.nextSmart.lastOutsideNudgeDateKey).toBeNull();
  });
});
