# Smart Location-Aware Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace blind daily reminders with on-device, location-aware smart notifications that stay quiet at home, send repeating 5-day motivational nudges when staying indoors, and suggest a Fear Ladder step (deep-linking into `/log-step`) when the user leaves home.

**Architecture:** Auto-learn the user's Home coordinates on-device across 2 nights via low-power `expo-location` updates (plus an optional one-tap "I'm home right now" shortcut), then switch to OS-managed geofencing (`startGeofencingAsync`) via `expo-task-manager`. Pure domain modules (`src/domain/homeLearning.ts` and `src/domain/smartNotifications.ts`) encapsulate all clustering, quiet-hours, deferral, and repeating-batch logic so they are 100% Jest-tested without native dependencies; headless background tasks read/write `AsyncStorage` directly and sync back to Zustand on foreground resume.

**Tech Stack:** Expo SDK 58, React Native 0.88, TypeScript, `expo-location`, `expo-task-manager`, `expo-notifications`, Zustand, AsyncStorage, Jest (`ts-jest`).

**Spec:** [docs/superpowers/specs/2026-12-25-smart-location-notifications-design.md](../../specs/2026-12-25-smart-location-notifications-design.md)

## Global Constraints

- Expo SDK 58 with Continuous Native Generation (CNG): do not create or edit `ios/` or `android/` directories; configure native permissions exclusively in `app.json`.
- Install Expo packages with `npx @expo/agent-cli install <pkg>` (never `npm install <pkg>` directly for Expo SDK modules).
- All location data stays 100% on-device in `AsyncStorage` (no backend server, no address input UI).
- Home geofence radius is `150` meters; auto-learn requires `2` distinct calendar nights (`22:00–07:00` local time) clustered within `150` meters, ignoring samples with accuracy `> 100` meters, pruning samples older than `14` days.
- Active daytime window is `08:00–21:00` local time: outside exits `< 08:00` defer to `08:00 AM` today; exits `>= 21:00` are skipped; max `1` outside nudge per calendar day; skipped if a mission was already logged today.
- Home inactivity nudges pre-schedule `6` `DATE` notifications at `+5, +10, +15, +20, +25, +30` days, clamped to `10:00 AM` local time if outside `08:00–21:00`, and replenish on app foreground when fewer than `3` future nudges remain.
- Show a prominent in-app location disclosure modal before requesting OS background location permissions.
- Existing fixed-time daily reminder remains available as `mode: 'daily'` fallback (including web and declined location permission).
- Run `npm test`, `npx tsc --noEmit`, and `npx @expo/agent-cli lint` before marking completion.

## Review Focus

1. **Noisy or daytime GPS samples during Home learning** (accuracy `> 100m`, missing coords, or daytime hour `07:00–21:59`): `recordNightSample` must ignore them without mutating stored samples or locking in a false Home. *(Pinned in Task 2)*
2. **Legacy v1 AsyncStorage snapshot without `reminders.mode` or `reminders.smart`**: `hydrate()` must normalize it safely to `mode: 'daily'` with a clean default `smart` object while preserving `enabled`, `hour`, and `minute`. *(Pinned in Task 1)*
3. **Rapid/duplicate geofence `EXIT` events or early-morning `EXIT` followed by `ENTER` before 08:00**: `evaluateGeofenceExit` must enforce the 1/day cap via `lastOutsideNudgeDateKey`, and `evaluateGeofenceEnter` must return `cancelOutsideNudgeId` to cancel any deferred 08:00 nudge. *(Pinned in Task 3)*
4. **Empty `fearLadder` when leaving home**: `evaluateGeofenceExit` must still emit a warm generic outside nudge with `route: '/log-step'` and `ladderItemId: undefined` (never `"Try: undefined"`). *(Pinned in Task 3)*
5. **Web or Expo Go runtime where background location/task manager APIs are unsupported or throw**: `locationTasks.ts` must guard `Platform.OS === 'web'` and catch native errors gracefully, returning `{ ok: false, reason }` without crashing app startup or UI. *(Pinned in Task 4)*

---

## File Map

- Modify: `app.json` — add `expo-location` config plugin with iOS/Android background permissions.
- Modify: `package.json` — add `expo-location`, `expo-task-manager` (via `@expo/agent-cli install`).
- Modify: `src/types/models.ts` — add smart reminder types and `createDefaultSmartReminderState` / `normalizeReminderSettings`.
- Modify: `src/store/useAppStore.ts` — normalize `reminders` on hydrate, clear `pendingOutsideNudgeId` on `logMissionCompletion`, export `createDefaultSmartReminderState` usage.
- Create: `src/domain/homeLearning.ts` & `src/domain/homeLearning.test.ts` — pure auto-learn Home clustering algorithm.
- Create: `src/domain/smartNotifications.ts` & `src/domain/smartNotifications.test.ts` — pure geofence ENTER/EXIT decision engine and 5-day batch scheduler math.
- Modify: `src/utils/notifications.ts` — add smart notification scheduling/cancellation helpers and Android channel setup.
- Create: `src/services/locationTasks.ts` & `src/services/locationTasks.test.ts` — top-level `TaskManager.defineTask` handlers and location monitoring lifecycle helpers.
- Modify: `src/app/_layout.tsx` — import `@/services/locationTasks`, handle notification tap deep-links, sync & replenish on `AppState` foreground.
- Modify: `src/app/log-step.tsx` — cancel pending deferred outside nudge when a mission is logged.
- Create: `src/components/LocationDisclosureModal.tsx` — prominent pre-permission disclosure modal.
- Modify: `src/app/(tabs)/progress.tsx` — upgrade Daily Reminder card to Smart Reminders UI and stop location tasks on progress reset.
- Modify: `src/app/onboarding.tsx` — offer Smart Reminders with disclosure modal and graceful daily fallback.

---

### Task 1: Dependencies, App Config, Models, and Store Normalization

**Files:**
- Modify: `package.json`
- Modify: `app.json:28-40`
- Modify: `src/types/models.ts:258-265`
- Modify: `src/store/useAppStore.ts:110-125,241-266,366-460`
- Test: `src/store/useAppStore.test.ts`

**Interfaces:**
- Produces in `src/types/models.ts`:
  - `ReminderMode = 'smart' | 'daily'`
  - `HomeLocationSource = 'auto' | 'current_location'`
  - `HomeLocation = { latitude: number; longitude: number; radiusMeters: number; source: HomeLocationSource; learnedAt: string }`
  - `NightLocationSample = { latitude: number; longitude: number; timestamp: string; nightKey: string }`
  - `PresenceState = 'unknown' | 'home' | 'away'`
  - `SmartReminderState = { homeStatus: 'unconfigured' | 'learning' | 'ready'; homeLocation: HomeLocation | null; learningSamples: NightLocationSample[]; presence: PresenceState; lastEnteredHomeAt: string | null; lastLeftHomeAt: string | null; lastOutsideNudgeDateKey: string | null; pendingOutsideNudgeId: string | null; pendingHomeNudgeIds: string[] }`
  - `ReminderSettings = { enabled: boolean; mode: ReminderMode; hour: number; minute: number; smart: SmartReminderState }`
  - `createDefaultSmartReminderState(): SmartReminderState`
  - `normalizeReminderSettings(input?: Partial<ReminderSettings>): ReminderSettings`

- [ ] **Step 1: Install dependencies and Expo SDK 58 location packages**

Run: `npm ci && npx @expo/agent-cli install expo-location expo-task-manager`
Expected: `expo-location` and `expo-task-manager` installed at SDK 58 compatible versions; existing `npm test` runs cleanly.

- [ ] **Step 2: Configure `expo-location` plugin in `app.json`**

Add the `expo-location` plugin entry to `expo.plugins` in `app.json` with:
- `locationAlwaysAndWhenInUsePermission`: `"Socialize Me uses your location in the background to stay quiet at home and nudge you with a challenge when you head out."`
- `locationWhenInUsePermission`: `"Socialize Me uses your location to recognize home and suggest social challenges when you're out."`
- `isIosBackgroundLocationEnabled`: `true`
- `isAndroidBackgroundLocationEnabled`: `true`
- `isAndroidForegroundServiceEnabled`: `true`

- [ ] **Step 3: Write failing tests in `src/store/useAppStore.test.ts`**

Add tests verifying:
1. Hydrating a legacy v1 snapshot where `reminders` is `{ enabled: true, hour: 19, minute: 30 }` (missing `mode` and `smart`) normalizes to `mode: 'daily'`, preserves `enabled: true, hour: 19, minute: 30`, and populates `smart` with `homeStatus: 'unconfigured'`, `pendingHomeNudgeIds: []`, `pendingOutsideNudgeId: null`.
2. Calling `logMissionCompletion` when `reminders.smart.pendingOutsideNudgeId` is `'notif-8am'` clears `reminders.smart.pendingOutsideNudgeId` to `null` in the persisted snapshot.

- [ ] **Step 4: Run store tests to verify failure**

Run: `npx jest src/store/useAppStore.test.ts`
Expected: FAIL (missing `mode` / `smart` fields or `pendingOutsideNudgeId` not cleared).

- [ ] **Step 5: Implement model types, `normalizeReminderSettings`, and store updates**

- Update `src/types/models.ts` with the interfaces and helper functions listed in `Interfaces` above (`createDefaultSmartReminderState`, `normalizeReminderSettings`).
- Update `src/store/useAppStore.ts`:
  - Use `normalizeReminderSettings()` in `createInitialSnapshot()` (default `enabled: false, mode: 'daily', hour: 18, minute: 0`).
  - Normalize `saved.reminders` via `normalizeReminderSettings(saved.reminders)` in `hydrate()`.
  - In `logMissionCompletion`, if `current.reminders.smart.pendingOutsideNudgeId` is non-null, clear it to `null` in `draft.reminders.smart`.

- [ ] **Step 6: Run store tests and typecheck**

Run: `npx jest src/store/useAppStore.test.ts && npx tsc --noEmit`
Expected: PASS (note: fix any call sites in `onboarding.tsx` that construct a `ReminderSettings` literal so `tsc --noEmit` stays green).

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json app.json src/types/models.ts src/store/useAppStore.ts src/store/useAppStore.test.ts src/app/onboarding.tsx
git commit -m "feat: add location plugins and smart reminder data model"
```

---

### Task 2: Auto-Learn Home Domain Logic (`src/domain/homeLearning.ts`)

**Files:**
- Create: `src/domain/homeLearning.ts`
- Test: `src/domain/homeLearning.test.ts`

**Interfaces:**
- Consumes: `HomeLocation`, `NightLocationSample`, `SmartReminderState` from `@/types/models`.
- Produces in `src/domain/homeLearning.ts`:
  - `HOME_RADIUS_METERS = 150`
  - `REQUIRED_LEARNING_NIGHTS = 2`
  - `MAX_LEARNING_ACCURACY_METERS = 100`
  - `SAMPLE_RETENTION_DAYS = 14`
  - `haversineMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number`
  - `isNighttimeHour(localHour: number): boolean` (`hour >= 22 || hour < 7`)
  - `getNightKey(date: Date): string` (local `YYYY-MM-DD`; if `localHour < 7`, previous calendar day)
  - `countLearnedNights(samples: NightLocationSample[], radiusMeters?: number): number` (largest distinct `nightKey` count among clusters within `radiusMeters`)
  - `recordNightSample(samples: NightLocationSample[], reading: { latitude: number; longitude: number; accuracy?: number | null; timestamp: Date }): { samples: NightLocationSample[]; learnedHome: HomeLocation | null; learnedNights: number; accepted: boolean }`

- [ ] **Step 1: Write failing unit tests in `src/domain/homeLearning.test.ts`**

Write tests covering:
1. `haversineMeters` returns `0` for identical coords and `~111m` for `0.001` deg latitude difference.
2. `getNightKey` maps `2026-12-25T23:30:00` and `2026-12-26T02:15:00` (local) to the **same** `nightKey` (`'2026-12-25'`), while `2026-12-26T22:30:00` maps to `'2026-12-26'`.
3. **Review Focus #1:** `recordNightSample` rejects daytime readings (e.g., `14:00`) and inaccurate readings (`accuracy: 150`) with `accepted: false` and leaves `samples` unchanged.
4. Two samples on the **same** night within 50m produce `learnedNights: 1` and `learnedHome: null`.
5. Two samples on **2 distinct nights** within 150m return `learnedHome` with centroid `(avgLat, avgLng)`, `radiusMeters: 150`, `source: 'auto'`, and `learnedNights: 2`.
6. Two samples on 2 distinct nights that are **500m apart** do not lock in Home (`learnedHome: null`, `learnedNights: 1`).
7. Samples older than `14` days are pruned before clustering.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/domain/homeLearning.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `src/domain/homeLearning.ts`**

Implement the pure functions matching the exact `Interfaces` above. Keep at most 1 sample per `nightKey` within `HOME_RADIUS_METERS` of an existing sample for that same night (replace with newer reading) and cap stored samples at 20 after pruning `> 14` days.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx jest src/domain/homeLearning.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/homeLearning.ts src/domain/homeLearning.test.ts
git commit -m "feat: add on-device auto-learn home clustering domain module"
```

---

### Task 3: Smart Notification Decision Engine (`src/domain/smartNotifications.ts`)

**Files:**
- Create: `src/domain/smartNotifications.ts`
- Test: `src/domain/smartNotifications.test.ts`

**Interfaces:**
- Consumes: `FearLadderItem`, `MissionLog`, `ReminderSettings`, `SmartReminderState` from `@/types/models`; `toDateKey` from `@/domain/gamification`.
- Produces in `src/domain/smartNotifications.ts`:
  - `DAYTIME_START_HOUR = 8`
  - `DAYTIME_END_HOUR = 21`
  - `HOME_INACTIVITY_INTERVAL_DAYS = 5`
  - `HOME_NUDGE_BATCH_SIZE = 6`
  - `HOME_NUDGE_REPLENISH_THRESHOLD = 3`
  - `pickSuggestedFearLadderItem(fearLadder: FearLadderItem[]): FearLadderItem | null`
  - `computeHomeNudgeScheduleDates(fromDate: Date, count?: number): Date[]`
  - `shouldReplenishHomeNudges(smart: SmartReminderState, now: Date): boolean`
  - `evaluateGeofenceEnter(reminders: ReminderSettings, now: Date): { nextSmart: SmartReminderState; cancelOutsideNudgeId: string | null; cancelHomeNudgeIds: string[]; scheduleHomeNudgeDates: Date[] }`
  - `evaluateGeofenceExit(input: { reminders: ReminderSettings; fearLadder: FearLadderItem[]; missionLogs: MissionLog[]; now: Date }): { nextSmart: SmartReminderState; cancelHomeNudgeIds: string[]; outsideNudge: { mode: 'immediate' | 'deferred'; fireAt?: Date; title: string; body: string; ladderItemId?: string } | null }`

- [ ] **Step 1: Write failing unit tests in `src/domain/smartNotifications.test.ts`**

Write tests covering:
1. `computeHomeNudgeScheduleDates` produces 6 dates at `+5, +10, +15, +20, +25, +30` days; when `fromDate` is `23:30` local, targets clamp to `10:00 AM` the next morning; when `fromDate` is `03:00` local, targets clamp to `10:00 AM` that same day; when `fromDate` is `14:00` local, targets stay at `14:00`.
2. `evaluateGeofenceEnter` sets `presence: 'home'`, updates `lastEnteredHomeAt`, returns `cancelOutsideNudgeId` (if one was pending, e.g., left before 08:00 and came back before 08:00), returns prior `pendingHomeNudgeIds` for cancellation, and returns 6 `scheduleHomeNudgeDates`.
3. `evaluateGeofenceExit` ignores initial startup `presence: 'unknown'` with `lastEnteredHomeAt: null` (updates `presence: 'away'` and `lastLeftHomeAt`, returns `outsideNudge: null`).
4. `evaluateGeofenceExit` during daytime (`14:00`) transitioning `'home' -> 'away'` cancels `pendingHomeNudgeIds`, returns `outsideNudge` with `mode: 'immediate'`, `ladderItemId` of the lowest-attempts/lowest-SUDS Fear Ladder item, and sets `lastOutsideNudgeDateKey`.
5. `evaluateGeofenceExit` before `08:00` (e.g., `07:15`) returns `outsideNudge` with `mode: 'deferred'` and `fireAt` at `08:00` local today.
6. `evaluateGeofenceExit` at/after `21:00` (e.g., `21:30`) returns `outsideNudge: null`.
7. **Review Focus #3:** A second `EXIT` on the same calendar day (`lastOutsideNudgeDateKey === todayKey`) returns `outsideNudge: null`.
8. `evaluateGeofenceExit` skips (`outsideNudge: null`) if `missionLogs` already contains a log with `completedAt` on `todayKey`.
9. **Review Focus #4:** When `fearLadder` is empty `[]`, `evaluateGeofenceExit` still returns an `outsideNudge` with `ladderItemId: undefined` and a non-empty generic `body` (never containing `"undefined"`).
10. `shouldReplenishHomeNudges` returns `true` when `presence === 'home'`, `homeStatus === 'ready'`, and `pendingHomeNudgeIds.length < 3` (or last entered home was >= 20 days ago).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/domain/smartNotifications.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `src/domain/smartNotifications.ts`**

Implement the pure functions matching the exact `Interfaces` above. Note: `evaluateGeofenceEnter` and `evaluateGeofenceExit` do not call `expo-notifications` directly — they return pure action descriptors so `locationTasks.ts` executes the side effects and stores the returned notification IDs.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx jest src/domain/smartNotifications.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/smartNotifications.ts src/domain/smartNotifications.test.ts
git commit -m "feat: add smart notification decision engine and unit tests"
```

---

### Task 4: Notification Helpers & Background Location Tasks

**Files:**
- Modify: `src/utils/notifications.ts`
- Create: `src/services/locationTasks.ts`
- Test: `src/services/locationTasks.test.ts`

**Interfaces:**
- Consumes: `homeLearning.ts`, `smartNotifications.ts`, `defaultStorageRepository` from `@/storage/repository`, `normalizeReminderSettings` from `@/types/models`.
- Produces in `src/utils/notifications.ts`:
  - `SMART_REMINDER_CHANNEL_ID = 'smart-reminders'`
  - `ensureNotificationChannel(): Promise<void>`
  - `cancelScheduledNotifications(ids: string[]): Promise<void>`
  - `scheduleSmartOutsideNudge(opts: { title: string; body: string; ladderItemId?: string; fireAt?: Date }): Promise<string | null>`
  - `scheduleSmartHomeNudgeBatch(dates: Date[]): Promise<string[]>`
- Produces in `src/services/locationTasks.ts`:
  - `HOME_LEARNING_TASK = 'SOCIALIZE_ME_HOME_LEARNING_TASK'`
  - `HOME_GEOFENCE_TASK = 'SOCIALIZE_ME_HOME_GEOFENCE_TASK'`
  - `LocationPermissionResult = { granted: boolean; foregroundGranted: boolean; backgroundGranted: boolean; canAskAgain: boolean; reason?: string }`
  - `getSmartLocationPermissionStatus(): Promise<LocationPermissionResult>`
  - `requestSmartLocationPermissions(): Promise<LocationPermissionResult>`
  - `startHomeLearning(): Promise<{ ok: boolean; reason?: string }>`
  - `startHomeGeofencing(home: HomeLocation): Promise<{ ok: boolean; reason?: string }>`
  - `stopAllLocationTasks(): Promise<void>`
  - `captureCurrentLocationAsHome(): Promise<{ ok: boolean; home?: HomeLocation; reason?: string }>`
  - `handleLearningLocations(locations: Array<{ coords: { latitude: number; longitude: number; accuracy?: number | null }; timestamp: number }>, repo?: StorageRepository): Promise<void>`
  - `handleGeofenceEvent(eventType: number, repo?: StorageRepository, now?: Date): Promise<void>`
  - `replenishHomeNudgesIfNeeded(repo?: StorageRepository, now?: Date): Promise<void>`

- [ ] **Step 1: Extend `src/utils/notifications.ts`**

Add:
- `ensureNotificationChannel()` (on Android, calls `Notifications.setNotificationChannelAsync(SMART_REMINDER_CHANNEL_ID, { name: 'Smart Reminders', importance: Notifications.AndroidImportance.DEFAULT })`).
- `cancelScheduledNotifications(ids: string[])` (cancels each ID via `Notifications.cancelScheduledNotificationAsync`, ignoring errors).
- `scheduleSmartOutsideNudge({ title, body, ladderItemId, fireAt })`: schedules with `trigger: fireAt ? { type: SchedulableTriggerInputTypes.DATE, date: fireAt, channelId: SMART_REMINDER_CHANNEL_ID } : null`, `data: { kind: 'outside_challenge', route: '/log-step', ...(ladderItemId ? { ladderItemId } : {}) }`, returns scheduled ID or `null`.
- `scheduleSmartHomeNudgeBatch(dates: Date[])`: schedules each date with rotating warm Pip motivational messages, `trigger: { type: SchedulableTriggerInputTypes.DATE, date, channelId: SMART_REMINDER_CHANNEL_ID }`, `data: { kind: 'home_inactivity', route: '/(tabs)/home' }`, returns array of scheduled IDs.

- [ ] **Step 2: Write failing tests in `src/services/locationTasks.test.ts`**

Mock `react-native` (`Platform.OS = 'ios'` by default), `expo-location`, `expo-task-manager`, and `@/utils/notifications`. Use `InMemoryStorageRepository` to test:
1. `handleLearningLocations` persists night 1 sample, then on night 2 within 150m locks in `homeLocation`, stops `HOME_LEARNING_TASK`, starts `HOME_GEOFENCE_TASK`, schedules 6 home nudges, and persists `homeStatus: 'ready'`.
2. `handleGeofenceEvent(GeofencingEventType.Exit)` when `presence: 'home'` during daytime cancels pending home nudges, calls `scheduleSmartOutsideNudge` with the top Fear Ladder item, and persists `presence: 'away'` and `lastOutsideNudgeDateKey`.
3. `handleGeofenceEvent(GeofencingEventType.Enter)` cancels any `pendingOutsideNudgeId`, schedules 6 home nudges, and persists `presence: 'home'` + `pendingHomeNudgeIds`.
4. **Review Focus #5:** When `Platform.OS === 'web'`, `startHomeLearning()` and `captureCurrentLocationAsHome()` return `{ ok: false, reason: ... }` without throwing.

- [ ] **Step 3: Run test to verify it fails**

Run: `npx jest src/services/locationTasks.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 4: Implement `src/services/locationTasks.ts`**

- Register `HOME_LEARNING_TASK` and `HOME_GEOFENCE_TASK` at module top-level inside `if (Platform.OS !== 'web')` wrapped in `try/catch` (in case TaskManager is unavailable).
- `startHomeLearning()` calls `Location.startLocationUpdatesAsync(HOME_LEARNING_TASK, { accuracy: Location.Accuracy.Balanced, distanceInterval: 100, timeInterval: 30 * 60 * 1000, deferredUpdatesInterval: 30 * 60 * 1000, showsBackgroundLocationIndicator: false, foregroundService: { notificationTitle: 'Socialize Me', notificationBody: 'Learning your home area so reminders stay quiet at home.' } })`.
- `startHomeGeofencing(home)` calls `Location.startGeofencingAsync(HOME_GEOFENCE_TASK, [{ identifier: 'socialize-me-home', latitude: home.latitude, longitude: home.longitude, radius: home.radiusMeters, notifyOnEnter: true, notifyOnExit: true }])`.
- `stopAllLocationTasks()` checks `hasStartedLocationUpdatesAsync` / `hasStartedGeofencingAsync` and stops each safely.

- [ ] **Step 5: Run tests and typecheck**

Run: `npx jest src/services/locationTasks.test.ts && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/utils/notifications.ts src/services/locationTasks.ts src/services/locationTasks.test.ts
git commit -m "feat: add background location tasks and smart notification schedulers"
```

---

### Task 5: Root Layout Deep-Linking, Foreground Sync, and Mission-Logged Cancellation

**Files:**
- Modify: `src/app/_layout.tsx`
- Modify: `src/app/log-step.tsx:100-175` (where `logMissionCompletion` is called)

**Interfaces:**
- Consumes: `@/services/locationTasks` (side-effect import + `replenishHomeNudgesIfNeeded`), `cancelScheduledNotifications` from `@/utils/notifications`.

- [ ] **Step 1: Wire top-level task import, notification tap deep-linking, and foreground sync in `src/app/_layout.tsx`**

- Add `import '@/services/locationTasks';` at top-level so headless wakeups register tasks before React mounts.
- Subscribe to `Notifications.addNotificationResponseReceivedListener` and check `Notifications.getLastNotificationResponseAsync()` on mount (deduplicating via a `handledNotificationIdRef`):
  - If `data?.route === '/log-step'`, call `router.push({ pathname: '/log-step', params: typeof data.ladderItemId === 'string' ? { ladderItemId: data.ladderItemId } : undefined })`.
  - If `data?.route === '/(tabs)/home'`, call `router.push('/(tabs)/home')`.
- Subscribe to `AppState.addEventListener('change', (state) => ...)` so whenever the app becomes `'active'`, it runs `await replenishHomeNudgesIfNeeded()` followed by `await hydrate()`.

- [ ] **Step 2: Cancel deferred outside nudge when logging a mission in `src/app/log-step.tsx`**

Before calling `logMissionCompletion(...)`, read `pendingOutsideNudgeId` from `useAppStore.getState().reminders.smart.pendingOutsideNudgeId`; if present, call `void cancelScheduledNotifications([pendingOutsideNudgeId])`. (Store state itself already clears `pendingOutsideNudgeId` inside `logMissionCompletion` from Task 1.)

- [ ] **Step 3: Run tests and typecheck**

Run: `npm test && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/app/_layout.tsx src/app/log-step.tsx
git commit -m "feat: wire notification deep-linking and foreground smart reminder sync"
```

---

### Task 6: Prominent Disclosure Modal, Smart Reminders UI, and Onboarding Flow

**Files:**
- Create: `src/components/LocationDisclosureModal.tsx`
- Modify: `src/app/(tabs)/progress.tsx:95-140,330-390`
- Modify: `src/app/onboarding.tsx:50-105,295-320`

**Interfaces:**
- Produces in `src/components/LocationDisclosureModal.tsx`:
  - `LocationDisclosureModal({ visible: boolean; onAccept: () => void; onDecline: () => void })`

- [ ] **Step 1: Create `src/components/LocationDisclosureModal.tsx`**

Build a clean modal using existing `tokens.ts` colors/typography and `TactileButton`:
- Explains clearly: Socialize Me uses background location (even when the app is closed) to recognize Home automatically, stay quiet while you're at home, check in after 5 days indoors, and suggest a step when you head out.
- States privacy explicitly: Home coordinates stay 100% on your device and are never sent to a server.
- Two explicit buttons: **"Continue"** (`onAccept`) and **"Use Daily Reminder Instead"** (`onDecline`).

- [ ] **Step 2: Upgrade Reminder card in `src/app/(tabs)/progress.tsx`**

- Replace the Daily Reminder card with **"Smart Reminders"**:
  - Master enable/disable switch.
  - Mode selector chips: **Smart (Location)** vs. **Daily Time**.
  - When toggling Smart mode on without background location permission, show `LocationDisclosureModal` first; on accept, call `requestNotificationPermission()` + `requestSmartLocationPermissions()`.
    - If granted: cancel daily reminders, start `startHomeLearning()` (or `startHomeGeofencing(home)` if already learned), update store to `mode: 'smart', enabled: true`.
    - If denied or `Allow Once`: show status `"Background location is needed for Smart Reminders"` with an **"Open Settings"** button (`Linking.openSettings()`), or fall back to Daily Time.
  - When in Smart mode (native):
    - Show status pill: `Learning your home (X/2 nights)` or `Home detected · Quiet while at home`.
    - Action buttons: **"I'm home right now"** (calls `captureCurrentLocationAsHome()`, schedules 5-day home batch, updates store) and **"Re-learn Home"** (when `homeStatus === 'ready'`: stops geofence, clears `homeLocation` & `learningSamples`, cancels smart nudges, restarts `startHomeLearning()`).
    - Short 1-line summary: `"Quiet at home · Check-in every 5 days inside · Step idea when you head out."`
  - When in Daily Time mode: keep existing time preset chips unchanged (and stop location tasks + cancel smart nudges when switching from Smart to Daily or turning off).
  - In `handleConfirmReset`: call `await stopAllLocationTasks()` alongside `await cancelAllReminders()`.

- [ ] **Step 3: Update `src/app/onboarding.tsx`**

- Update the reminder opt-in row copy to describe Smart Reminders (`"Smart nudges: quiet at home, gentle step ideas when you're out"`).
- When `reminderEnabled` is toggled on during onboarding on native, present `LocationDisclosureModal` when tapping Finish (or immediately on toggle):
  - If user accepts and grants notification + background location: enable `mode: 'smart'`, `homeStatus: 'learning'`, and start `startHomeLearning()`.
  - If user declines or only grants notifications: fall back cleanly to `mode: 'daily'` at `18:00` via `scheduleDailyReminder(18, 0)`.

- [ ] **Step 4: Run full verification suite**

Run: `npm test && npx tsc --noEmit && npx @expo/agent-cli lint`
Expected: All Jest tests pass, zero TypeScript errors, zero lint errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/LocationDisclosureModal.tsx src/app/(tabs)/progress.tsx src/app/onboarding.tsx
git commit -m "feat: add location disclosure modal and smart reminders UI"
```
