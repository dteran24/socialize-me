import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import {
  HOME_RADIUS_METERS,
  isNighttimeHour,
  recordNightSample,
} from '@/domain/homeLearning';
import {
  computeHomeNudgeScheduleDates,
  evaluateGeofenceEnter,
  evaluateGeofenceExit,
  shouldReplenishHomeNudges,
} from '@/domain/smartNotifications';
import {
  defaultStorageRepository,
  StorageRepository,
} from '@/storage/repository';
import {
  HomeLocation,
  normalizeReminderSettings,
} from '@/types/models';
import {
  cancelScheduledNotifications,
  scheduleSmartHomeNudgeBatch,
  scheduleSmartOutsideNudge,
} from '@/utils/notifications';

export const HOME_LEARNING_TASK = 'SOCIALIZE_ME_HOME_LEARNING_TASK';
export const HOME_GEOFENCE_TASK = 'SOCIALIZE_ME_HOME_GEOFENCE_TASK';
const HOME_REGION_IDENTIFIER = 'socialize-me-home';

export interface LocationPermissionResult {
  granted: boolean;
  foregroundGranted: boolean;
  backgroundGranted: boolean;
  canAskAgain: boolean;
  reason?: string;
}

export async function getSmartLocationPermissionStatus(): Promise<LocationPermissionResult> {
  if (Platform.OS === 'web') {
    return {
      granted: false,
      foregroundGranted: false,
      backgroundGranted: false,
      canAskAgain: false,
      reason: 'Smart location reminders are only available on iOS and Android.',
    };
  }
  try {
    const fg = await Location.getForegroundPermissionsAsync();
    const bg = await Location.getBackgroundPermissionsAsync();
    const foregroundGranted = fg.status === 'granted';
    const backgroundGranted = bg.status === 'granted';
    return {
      granted: foregroundGranted && backgroundGranted,
      foregroundGranted,
      backgroundGranted,
      canAskAgain: fg.canAskAgain && bg.canAskAgain,
    };
  } catch {
    return {
      granted: false,
      foregroundGranted: false,
      backgroundGranted: false,
      canAskAgain: false,
      reason: 'Could not check location permissions on this device.',
    };
  }
}

export async function requestSmartLocationPermissions(): Promise<LocationPermissionResult> {
  if (Platform.OS === 'web') {
    return {
      granted: false,
      foregroundGranted: false,
      backgroundGranted: false,
      canAskAgain: false,
      reason: 'Smart location reminders are only available on iOS and Android.',
    };
  }
  try {
    const fg = await Location.requestForegroundPermissionsAsync();
    if (fg.status !== 'granted') {
      return {
        granted: false,
        foregroundGranted: false,
        backgroundGranted: false,
        canAskAgain: fg.canAskAgain,
        reason: 'Location permission is needed to detect when you leave home.',
      };
    }

    const bg = await Location.requestBackgroundPermissionsAsync();
    if (bg.status !== 'granted') {
      return {
        granted: false,
        foregroundGranted: true,
        backgroundGranted: false,
        canAskAgain: bg.canAskAgain,
        reason:
          'Allow "Always" location in Settings so reminders work while the app is closed.',
      };
    }

    return {
      granted: true,
      foregroundGranted: true,
      backgroundGranted: true,
      canAskAgain: true,
    };
  } catch {
    return {
      granted: false,
      foregroundGranted: false,
      backgroundGranted: false,
      canAskAgain: false,
      reason:
        'Background location requires an EAS development or preview build.',
    };
  }
}

export async function startHomeLearning(): Promise<{
  ok: boolean;
  reason?: string;
}> {
  if (Platform.OS === 'web') {
    return {
      ok: false,
      reason: 'Smart location reminders are only available on iOS and Android.',
    };
  }
  try {
    const alreadyRunning =
      await Location.hasStartedLocationUpdatesAsync(HOME_LEARNING_TASK);
    if (!alreadyRunning) {
      await Location.startLocationUpdatesAsync(HOME_LEARNING_TASK, {
        accuracy: Location.Accuracy.Balanced,
        distanceInterval: 100,
        timeInterval: 30 * 60 * 1000,
        deferredUpdatesInterval: 30 * 60 * 1000,
        pausesUpdatesAutomatically: true,
        showsBackgroundLocationIndicator: false,
        foregroundService: {
          notificationTitle: 'Socialize Me',
          notificationBody:
            'Learning your home area so reminders stay quiet at home.',
        },
      });
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      reason:
        'Could not start background home learning. Requires a native EAS build with Always location.',
    };
  }
}

export async function startHomeGeofencing(home: HomeLocation): Promise<{
  ok: boolean;
  reason?: string;
}> {
  if (Platform.OS === 'web') {
    return {
      ok: false,
      reason: 'Smart location reminders are only available on iOS and Android.',
    };
  }
  try {
    await Location.startGeofencingAsync(HOME_GEOFENCE_TASK, [
      {
        identifier: HOME_REGION_IDENTIFIER,
        latitude: home.latitude,
        longitude: home.longitude,
        radius: home.radiusMeters || HOME_RADIUS_METERS,
        notifyOnEnter: true,
        notifyOnExit: true,
      },
    ]);
    return { ok: true };
  } catch {
    return {
      ok: false,
      reason:
        'Could not start home geofencing. Requires a native EAS build with Always location.',
    };
  }
}

export async function stopAllLocationTasks(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const learningStarted =
      await Location.hasStartedLocationUpdatesAsync(HOME_LEARNING_TASK);
    if (learningStarted) {
      await Location.stopLocationUpdatesAsync(HOME_LEARNING_TASK);
    }
  } catch {
    // Ignore if unavailable
  }

  try {
    const geofencingStarted =
      await Location.hasStartedGeofencingAsync(HOME_GEOFENCE_TASK);
    if (geofencingStarted) {
      await Location.stopGeofencingAsync(HOME_GEOFENCE_TASK);
    }
  } catch {
    // Ignore if unavailable
  }
}

export async function captureCurrentLocationAsHome(): Promise<{
  ok: boolean;
  home?: HomeLocation;
  reason?: string;
}> {
  if (Platform.OS === 'web') {
    return {
      ok: false,
      reason: 'Home location capture is only available on iOS and Android.',
    };
  }
  try {
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const home: HomeLocation = {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      radiusMeters: HOME_RADIUS_METERS,
      source: 'current_location',
      learnedAt: new Date().toISOString(),
    };

    try {
      const learningStarted =
        await Location.hasStartedLocationUpdatesAsync(HOME_LEARNING_TASK);
      if (learningStarted) {
        await Location.stopLocationUpdatesAsync(HOME_LEARNING_TASK);
      }
    } catch {
      // Ignore stop error
    }

    const geo = await startHomeGeofencing(home);
    if (!geo.ok) {
      return { ok: false, reason: geo.reason };
    }
    return { ok: true, home };
  } catch {
    return {
      ok: false,
      reason: 'Could not read your current location. Check location permissions.',
    };
  }
}

export interface LearningLocationSample {
  coords: { latitude: number; longitude: number; accuracy?: number | null };
  timestamp: number;
}

async function patchSmartRemindersAtomically(
  repo: StorageRepository,
  expectedHomeStatus: 'learning' | 'ready',
  buildNextSmart: (
    latestSmart: ReturnType<typeof normalizeReminderSettings>['smart'],
  ) => ReturnType<typeof normalizeReminderSettings>['smart'],
): Promise<void> {
  const latest = await repo.load();
  if (!latest) return;
  const latestReminders = normalizeReminderSettings(latest.reminders);
  if (
    !latestReminders.enabled ||
    latestReminders.mode !== 'smart' ||
    latestReminders.smart.homeStatus !== expectedHomeStatus
  ) {
    return;
  }
  await repo.save({
    ...latest,
    reminders: {
      ...latestReminders,
      smart: buildNextSmart(latestReminders.smart),
    },
  });
}

export async function handleLearningLocations(
  locations: LearningLocationSample[],
  repo: StorageRepository = defaultStorageRepository,
): Promise<void> {
  if (locations.length === 0) return;
  const snapshot = await repo.load();
  if (!snapshot) return;

  const reminders = normalizeReminderSettings(snapshot.reminders);
  if (
    !reminders.enabled ||
    reminders.mode !== 'smart' ||
    reminders.smart.homeStatus !== 'learning'
  ) {
    return;
  }

  let samples = reminders.smart.learningSamples;
  let learnedHome: HomeLocation | null = null;
  let anyAccepted = false;

  for (const loc of locations) {
    if (!loc?.coords) continue;
    const res = recordNightSample(samples, {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      accuracy: loc.coords.accuracy,
      timestamp: new Date(loc.timestamp),
    });
    if (res.accepted) {
      anyAccepted = true;
      samples = res.samples;
    }
    if (res.learnedHome) {
      learnedHome = res.learnedHome;
      break;
    }
  }

  if (!anyAccepted && !learnedHome) return;

  if (learnedHome) {
    const geoRes = await startHomeGeofencing(learnedHome);
    if (!geoRes.ok) {
      await patchSmartRemindersAtomically(repo, 'learning', (latestSmart) => ({
        ...latestSmart,
        learningSamples: samples,
      }));
      return;
    }

    try {
      const started =
        await Location.hasStartedLocationUpdatesAsync(HOME_LEARNING_TASK);
      if (started) {
        await Location.stopLocationUpdatesAsync(HOME_LEARNING_TASK);
      }
    } catch {
      // Ignore stop errors
    }

    const now = new Date();
    const homeNudgeDates = computeHomeNudgeScheduleDates(now);
    const homeNudgeIds = await scheduleSmartHomeNudgeBatch(homeNudgeDates);

    await patchSmartRemindersAtomically(repo, 'learning', (latestSmart) => ({
      ...latestSmart,
      homeStatus: 'ready',
      homeLocation: learnedHome,
      learningSamples: [],
      presence: 'home',
      lastEnteredHomeAt: now.toISOString(),
      lastHomeNudgeBatchAt: now.toISOString(),
      pendingHomeNudgeIds: homeNudgeIds,
    }));
    return;
  }

  await patchSmartRemindersAtomically(repo, 'learning', (latestSmart) => ({
    ...latestSmart,
    learningSamples: samples,
  }));
}

export async function handleGeofenceEvent(
  eventType: Location.GeofencingEventType,
  repo: StorageRepository = defaultStorageRepository,
  now: Date = new Date(),
): Promise<void> {
  const snapshot = await repo.load();
  if (!snapshot) return;

  const reminders = normalizeReminderSettings(snapshot.reminders);
  if (
    !reminders.enabled ||
    reminders.mode !== 'smart' ||
    reminders.smart.homeStatus !== 'ready'
  ) {
    return;
  }

  if (eventType === Location.GeofencingEventType.Enter) {
    const decision = evaluateGeofenceEnter(reminders, now);
    const idsToCancel = [
      ...(decision.cancelOutsideNudgeId ? [decision.cancelOutsideNudgeId] : []),
      ...decision.cancelHomeNudgeIds,
    ];
    await cancelScheduledNotifications(idsToCancel);

    const scheduledHomeIds = await scheduleSmartHomeNudgeBatch(
      decision.scheduleHomeNudgeDates,
    );

    await patchSmartRemindersAtomically(repo, 'ready', (latestSmart) => ({
      ...latestSmart,
      ...decision.nextSmart,
      lastHomeNudgeBatchAt:
        scheduledHomeIds.length > 0
          ? now.toISOString()
          : latestSmart.lastHomeNudgeBatchAt,
      pendingHomeNudgeIds: scheduledHomeIds,
    }));
    return;
  }

  if (eventType === Location.GeofencingEventType.Exit) {
    const decision = evaluateGeofenceExit({
      reminders,
      fearLadder: snapshot.fearLadder ?? [],
      missionLogs: snapshot.missionLogs ?? [],
      now,
    });

    await cancelScheduledNotifications(decision.cancelHomeNudgeIds);

    let pendingOutsideNudgeId = decision.nextSmart.pendingOutsideNudgeId;
    let lastOutsideNudgeDateKey = reminders.smart.lastOutsideNudgeDateKey;
    if (decision.outsideNudge) {
      const scheduledId = await scheduleSmartOutsideNudge({
        title: decision.outsideNudge.title,
        body: decision.outsideNudge.body,
        ladderItemId: decision.outsideNudge.ladderItemId,
        fireAt:
          decision.outsideNudge.mode === 'deferred'
            ? decision.outsideNudge.fireAt
            : undefined,
      });
      if (scheduledId) {
        lastOutsideNudgeDateKey = decision.nextSmart.lastOutsideNudgeDateKey;
        if (decision.outsideNudge.mode === 'deferred') {
          pendingOutsideNudgeId = scheduledId;
        }
      }
    }

    await patchSmartRemindersAtomically(repo, 'ready', (latestSmart) => ({
      ...latestSmart,
      ...decision.nextSmart,
      lastOutsideNudgeDateKey,
      pendingOutsideNudgeId,
    }));
  }
}

export async function sampleForegroundNightLocationIfLearning(
  repo: StorageRepository = defaultStorageRepository,
  now: Date = new Date(),
): Promise<void> {
  if (Platform.OS === 'web' || !isNighttimeHour(now.getHours())) return;
  const snapshot = await repo.load();
  if (!snapshot) return;
  const reminders = normalizeReminderSettings(snapshot.reminders);
  if (
    !reminders.enabled ||
    reminders.mode !== 'smart' ||
    reminders.smart.homeStatus !== 'learning'
  ) {
    return;
  }
  try {
    const fg = await Location.getForegroundPermissionsAsync();
    if (fg.status !== 'granted') return;
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    await handleLearningLocations(
      [
        {
          coords: {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          },
          timestamp: now.getTime(),
        },
      ],
      repo,
    );
  } catch {
    // Best-effort foreground sample during learning
  }
}

export async function replenishHomeNudgesIfNeeded(
  repo: StorageRepository = defaultStorageRepository,
  now: Date = new Date(),
): Promise<void> {
  if (Platform.OS === 'web') return;
  const snapshot = await repo.load();
  if (!snapshot) return;

  const reminders = normalizeReminderSettings(snapshot.reminders);
  if (!reminders.enabled || reminders.mode !== 'smart') return;
  if (!shouldReplenishHomeNudges(reminders.smart, now)) return;

  await cancelScheduledNotifications(reminders.smart.pendingHomeNudgeIds);
  const dates = computeHomeNudgeScheduleDates(now);
  const ids = await scheduleSmartHomeNudgeBatch(dates);

  await patchSmartRemindersAtomically(repo, 'ready', (latestSmart) => ({
    ...latestSmart,
    lastHomeNudgeBatchAt: now.toISOString(),
    pendingHomeNudgeIds: ids,
  }));
}

// Register top-level background tasks for iOS/Android headless wakeups
if (Platform.OS !== 'web') {
  try {
    TaskManager.defineTask(HOME_LEARNING_TASK, async ({ data, error }) => {
      if (error || !data) return;
      const payload = data as {
        locations?: LearningLocationSample[];
      };
      if (Array.isArray(payload.locations)) {
        await handleLearningLocations(payload.locations);
      }
    });

    TaskManager.defineTask(HOME_GEOFENCE_TASK, async ({ data, error }) => {
      if (error || !data) return;
      const payload = data as {
        eventType?: Location.GeofencingEventType;
      };
      if (typeof payload.eventType === 'number') {
        await handleGeofenceEvent(payload.eventType);
      }
    });
  } catch {
    // Ignore if TaskManager is unavailable in the current runtime
  }
}
