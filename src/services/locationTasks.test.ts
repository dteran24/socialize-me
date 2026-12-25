import { Platform } from 'react-native';

import {
  captureCurrentLocationAsHome,
  handleGeofenceEvent,
  handleLearningLocations,
  HOME_GEOFENCE_TASK,
  HOME_LEARNING_TASK,
  startHomeLearning,
} from '@/services/locationTasks';
import { InMemoryStorageRepository } from '@/storage/repository';
import { createInitialSnapshot } from '@/store/useAppStore';
import { normalizeReminderSettings } from '@/types/models';

const mockStartLocationUpdatesAsync = jest.fn();
const mockStopLocationUpdatesAsync = jest.fn();
const mockHasStartedLocationUpdatesAsync = jest.fn();
const mockStartGeofencingAsync = jest.fn();
const mockStopGeofencingAsync = jest.fn();
const mockHasStartedGeofencingAsync = jest.fn();
const mockGetCurrentPositionAsync = jest.fn();
const mockRequestForegroundPermissionsAsync = jest.fn();
const mockRequestBackgroundPermissionsAsync = jest.fn();
const mockGetForegroundPermissionsAsync = jest.fn();
const mockGetBackgroundPermissionsAsync = jest.fn();

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  GeofencingEventType: { Enter: 1, Exit: 2 },
  startLocationUpdatesAsync: (...args: unknown[]) =>
    mockStartLocationUpdatesAsync(...args),
  stopLocationUpdatesAsync: (...args: unknown[]) =>
    mockStopLocationUpdatesAsync(...args),
  hasStartedLocationUpdatesAsync: (...args: unknown[]) =>
    mockHasStartedLocationUpdatesAsync(...args),
  startGeofencingAsync: (...args: unknown[]) =>
    mockStartGeofencingAsync(...args),
  stopGeofencingAsync: (...args: unknown[]) => mockStopGeofencingAsync(...args),
  hasStartedGeofencingAsync: (...args: unknown[]) =>
    mockHasStartedGeofencingAsync(...args),
  getCurrentPositionAsync: (...args: unknown[]) =>
    mockGetCurrentPositionAsync(...args),
  requestForegroundPermissionsAsync: (...args: unknown[]) =>
    mockRequestForegroundPermissionsAsync(...args),
  requestBackgroundPermissionsAsync: (...args: unknown[]) =>
    mockRequestBackgroundPermissionsAsync(...args),
  getForegroundPermissionsAsync: (...args: unknown[]) =>
    mockGetForegroundPermissionsAsync(...args),
  getBackgroundPermissionsAsync: (...args: unknown[]) =>
    mockGetBackgroundPermissionsAsync(...args),
}));

const mockDefineTask = jest.fn();
jest.mock('expo-task-manager', () => ({
  defineTask: (...args: unknown[]) => mockDefineTask(...args),
}));

const mockCancelScheduledNotifications = jest.fn();
const mockScheduleSmartOutsideNudge = jest.fn();
const mockScheduleSmartHomeNudgeBatch = jest.fn();

jest.mock('@/utils/notifications', () => ({
  cancelScheduledNotifications: (...args: unknown[]) =>
    mockCancelScheduledNotifications(...args),
  scheduleSmartOutsideNudge: (...args: unknown[]) =>
    mockScheduleSmartOutsideNudge(...args),
  scheduleSmartHomeNudgeBatch: (...args: unknown[]) =>
    mockScheduleSmartHomeNudgeBatch(...args),
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

describe('locationTasks', () => {
  let repo: InMemoryStorageRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    (Platform as { OS: string }).OS = 'ios';
    repo = new InMemoryStorageRepository();
    mockHasStartedLocationUpdatesAsync.mockResolvedValue(true);
    mockHasStartedGeofencingAsync.mockResolvedValue(false);
    mockScheduleSmartHomeNudgeBatch.mockResolvedValue([
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
    ]);
    mockScheduleSmartOutsideNudge.mockResolvedValue('out-1');
  });

  it('auto-learns Home across 2 nights, stops learning updates, starts geofencing, and schedules 5-day batch', async () => {
    const initial = createInitialSnapshot();
    initial.reminders = normalizeReminderSettings({
      enabled: true,
      mode: 'smart',
      hour: 18,
      minute: 0,
      smart: {
        ...initial.reminders.smart,
        homeStatus: 'learning',
      },
    });
    await repo.save(initial);

    // Night 1
    await handleLearningLocations(
      [
        {
          coords: { latitude: 37.7749, longitude: -122.4194, accuracy: 15 },
          timestamp: new Date(2026, 11, 25, 23, 0, 0).getTime(),
        },
      ],
      repo,
    );

    const afterNight1 = await repo.load();
    expect(afterNight1?.reminders.smart.homeStatus).toBe('learning');
    expect(afterNight1?.reminders.smart.learningSamples).toHaveLength(1);
    expect(mockStartGeofencingAsync).not.toHaveBeenCalled();

    // Night 2 within 150m
    await handleLearningLocations(
      [
        {
          coords: { latitude: 37.775, longitude: -122.4193, accuracy: 15 },
          timestamp: new Date(2026, 11, 26, 23, 30, 0).getTime(),
        },
      ],
      repo,
    );

    const afterNight2 = await repo.load();
    expect(afterNight2?.reminders.smart.homeStatus).toBe('ready');
    expect(afterNight2?.reminders.smart.homeLocation).not.toBeNull();
    expect(afterNight2?.reminders.smart.presence).toBe('home');
    expect(afterNight2?.reminders.smart.pendingHomeNudgeIds).toHaveLength(6);
    expect(mockStopLocationUpdatesAsync).toHaveBeenCalledWith(
      HOME_LEARNING_TASK,
    );
    expect(mockStartGeofencingAsync).toHaveBeenCalledWith(
      HOME_GEOFENCE_TASK,
      expect.arrayContaining([
        expect.objectContaining({
          radius: 150,
          notifyOnEnter: true,
          notifyOnExit: true,
        }),
      ]),
    );
  });

  it('handles geofence EXIT during daytime by canceling home nudges and firing outside challenge nudge', async () => {
    const initial = createInitialSnapshot();
    initial.fearLadder = [
      {
        id: 'step-1',
        title: 'Smile at checkout',
        description: 'Warm smile',
        focusArea: 'everyday_public',
        targetSuds: 25,
        isCustom: false,
        attempts: 0,
        createdAt: '2026-12-20T00:00:00.000Z',
      },
    ];
    initial.reminders = normalizeReminderSettings({
      enabled: true,
      mode: 'smart',
      hour: 18,
      minute: 0,
      smart: {
        ...initial.reminders.smart,
        homeStatus: 'ready',
        presence: 'home',
        lastEnteredHomeAt: '2026-12-24T20:00:00.000Z',
        pendingHomeNudgeIds: ['h1', 'h2'],
      },
    });
    await repo.save(initial);

    await handleGeofenceEvent(2, repo, new Date(2026, 11, 25, 14, 0, 0));

    expect(mockCancelScheduledNotifications).toHaveBeenCalledWith(['h1', 'h2']);
    expect(mockScheduleSmartOutsideNudge).toHaveBeenCalledWith(
      expect.objectContaining({
        ladderItemId: 'step-1',
        fireAt: undefined,
      }),
    );

    const saved = await repo.load();
    expect(saved?.reminders.smart.presence).toBe('away');
    expect(saved?.reminders.smart.pendingHomeNudgeIds).toEqual([]);
    expect(saved?.reminders.smart.lastOutsideNudgeDateKey).toBe('2026-12-25');
  });

  it('handles geofence ENTER by canceling deferred outside nudge and scheduling 6 home nudges', async () => {
    const initial = createInitialSnapshot();
    initial.reminders = normalizeReminderSettings({
      enabled: true,
      mode: 'smart',
      hour: 18,
      minute: 0,
      smart: {
        ...initial.reminders.smart,
        homeStatus: 'ready',
        presence: 'away',
        pendingOutsideNudgeId: 'deferred-8am',
        pendingHomeNudgeIds: ['old-h1'],
      },
    });
    await repo.save(initial);

    await handleGeofenceEvent(1, repo, new Date(2026, 11, 25, 7, 40, 0));

    expect(mockCancelScheduledNotifications).toHaveBeenCalledWith([
      'deferred-8am',
      'old-h1',
    ]);
    expect(mockScheduleSmartHomeNudgeBatch).toHaveBeenCalledTimes(1);

    const saved = await repo.load();
    expect(saved?.reminders.smart.presence).toBe('home');
    expect(saved?.reminders.smart.pendingOutsideNudgeId).toBeNull();
    expect(saved?.reminders.smart.pendingHomeNudgeIds).toHaveLength(6);
  });

  it('returns graceful errors on web without throwing', async () => {
    (Platform as { OS: string }).OS = 'web';
    const learnRes = await startHomeLearning();
    expect(learnRes.ok).toBe(false);
    expect(learnRes.reason).toBeTruthy();

    const captureRes = await captureCurrentLocationAsHome();
    expect(captureRes.ok).toBe(false);
    expect(captureRes.reason).toBeTruthy();
  });

  it('does not burn lastOutsideNudgeDateKey if scheduleSmartOutsideNudge returns null', async () => {
    mockScheduleSmartOutsideNudge.mockResolvedValueOnce(null);
    const initial = createInitialSnapshot();
    initial.reminders = normalizeReminderSettings({
      enabled: true,
      mode: 'smart',
      hour: 18,
      minute: 0,
      smart: {
        ...initial.reminders.smart,
        homeStatus: 'ready',
        presence: 'home',
        lastEnteredHomeAt: '2026-12-24T20:00:00.000Z',
        pendingHomeNudgeIds: ['h1'],
      },
    });
    await repo.save(initial);

    await handleGeofenceEvent(2, repo, new Date(2026, 11, 25, 14, 0, 0));
    const saved = await repo.load();
    expect(saved?.reminders.smart.lastOutsideNudgeDateKey).toBeNull();
  });

  it('ignores geofence events when homeStatus is not ready', async () => {
    const initial = createInitialSnapshot();
    initial.reminders = normalizeReminderSettings({
      enabled: true,
      mode: 'smart',
      hour: 18,
      minute: 0,
      smart: {
        ...initial.reminders.smart,
        homeStatus: 'learning',
        presence: 'home',
      },
    });
    await repo.save(initial);

    await handleGeofenceEvent(2, repo, new Date(2026, 11, 25, 14, 0, 0));
    expect(mockScheduleSmartOutsideNudge).not.toHaveBeenCalled();
    const saved = await repo.load();
    expect(saved?.reminders.smart.presence).toBe('home');
  });

  it('keeps learning state if startHomeGeofencing fails after 2 nights', async () => {
    mockStartGeofencingAsync.mockRejectedValueOnce(new Error('geofence failed'));
    const initial = createInitialSnapshot();
    initial.reminders = normalizeReminderSettings({
      enabled: true,
      mode: 'smart',
      hour: 18,
      minute: 0,
      smart: {
        ...initial.reminders.smart,
        homeStatus: 'learning',
        learningSamples: [
          {
            latitude: 37.7749,
            longitude: -122.4194,
            timestamp: new Date(2026, 11, 25, 23, 0, 0).toISOString(),
            nightKey: '2026-12-25',
          },
        ],
      },
    });
    await repo.save(initial);

    await handleLearningLocations(
      [
        {
          coords: { latitude: 37.775, longitude: -122.4193, accuracy: 15 },
          timestamp: new Date(2026, 11, 26, 23, 30, 0).getTime(),
        },
      ],
      repo,
    );

    const saved = await repo.load();
    expect(saved?.reminders.smart.homeStatus).toBe('learning');
    expect(mockStopLocationUpdatesAsync).not.toHaveBeenCalled();
    expect(mockScheduleSmartHomeNudgeBatch).not.toHaveBeenCalled();
  });
});
