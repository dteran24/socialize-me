# Smart Location-Aware Notifications — Design Document

**Date:** 2026-12-25  
**Project:** Socialize Me (`dteran24/socialize-me`, Expo SDK 58 / React Native)  
**Status:** Draft (pending user approval)

---

## 1. Intent & Why

Currently, Socialize Me sends a single fixed-time daily local notification regardless of context. In real testing, this creates irrelevant notifications when the user is at home (where most social exposure challenges cannot be attempted) and misses the highest-leverage moments: when the user is actually out in public, or when they have been isolated at home for an extended stretch.

Smart notifications align nudges with real-world context:
- **Stay quiet at home** so the app never nags when you are resting or unable to do a public step.
- **Motivate after prolonged time indoors (>5 days at home)** with a gentle, encouraging nudge from Pip to step outside and socialize.
- **Prompt a challenge when outside the house** so the user can immediately tap into a concrete Fear Ladder step while they are already out.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Automatically learn the user's Home location on-device without ever asking them to type an address.
- Suppress routine notifications while the user is at home.
- Deliver a motivational notification if the user has not left home for 5 days, even if they have not opened the app during those 5 days.
- Deliver a challenge-prompt notification when the user leaves home, pre-selecting a suggested Fear Ladder step.
- Deep-link tapping the "outside" notification directly into `/log-step` pre-filled with the suggested Fear Ladder item.
- Keep all location data 100% on-device (local-first, no backend server).
- Preserve the existing fixed-time daily reminder as a fallback mode (for web, Expo Go, or users who decline background location).

### Non-Goals
- No backend push server, cloud database, or remote location tracking.
- No manual address input, geocoding search bar, or map picker UI.
- No new "committed challenge" entity or post-commitment follow-up reminder flow (decided: tapping the outside notification goes straight to `/log-step`).
- No place-category detection (e.g., detecting specific cafes/stores via Places API).

### Anti-Goals (Failure Modes to Avoid)
- **Notification spam:** Firing multiple "outside" notifications in one day (e.g., taking out the trash, running errands, or GPS jitter near the geofence edge).
- **Late-night / early-morning interruptions:** Sending an "outside" challenge prompt at 1 AM or a 5-day reminder at 3 AM.
- **Battery drain:** Leaving continuous GPS tracking running after Home has been learned.
- **Startup false positives:** Triggering an "outside" notification merely because iOS reports the initial geofence state when the app boots.
- **Broken onboarding or web experience:** Crashing or blocking users on web or Expo Go where background geofencing is unavailable.

---

## 3. Constraints

- **Expo SDK 58 (CNG):** No hand-edited `ios/` or `android/` folders; native permissions and background modes must be configured via `app.json` config plugins (`expo-location`, `expo-task-manager`).
- **Native Build Required:** Background location and geofencing do not run in Expo Go; they require an EAS `development`, `preview`, or `production` build (already configured in `eas.json`).
- **OS Background Limits:**
  - iOS requires `NSLocationAlwaysAndWhenInUseUsageDescription`, `UIBackgroundModes: ["location"]`, and "Always" permission. If the user selects "Allow Once" on the foreground prompt, `requestBackgroundPermissionsAsync()` silently fails — the UI must detect this and offer an "Open Settings" action.
  - Android requires `ACCESS_BACKGROUND_LOCATION` and (on Android 14+) `FOREGROUND_SERVICE` / `FOREGROUND_SERVICE_LOCATION` while `startLocationUpdatesAsync` runs during the learning phase.
  - Headless background tasks execute outside the React tree, so task handlers must be registered at top-level module scope (`TaskManager.defineTask`) and read/write persisted state directly via `AsyncStorage` without assuming Zustand is mounted.

---

## 4. Approaches Considered

### Option 1: On-Device Home Geofencing with Auto-Learned Home *(Selected)*
- Uses `expo-location` (`startLocationUpdatesAsync` briefly for learning, then `startGeofencingAsync` permanently) + `expo-task-manager` + `expo-notifications`.
- **Pros:** OS-managed geofence (very low battery), 100% private on-device, works offline, reliable 5-day one-off local notification even if app stays closed, zero backend infrastructure.
- **Cons:** Requires "Always" location permission and an EAS native build (not Expo Go). Requires ~2 nights to auto-learn Home (mitigated by an optional one-tap "I'm home right now" shortcut).

### Option 2: Foreground-Only Location + Inactivity Timer *(Rejected)*
- Checks location only when the app is opened, paired with a 5-day inactivity timer.
- **Trade-off:** Works in Expo Go with lighter permissions, but cannot detect leaving the house while the app is closed—missing the core feature.

### Option 3: Periodic Background Polling (`expo-background-task`) *(Rejected)*
- Periodically wakes the app to sample GPS and compare distance to Home.
- **Trade-off:** Still requires native build + "Always" permission, drains more battery, and OS throttling delays notifications by hours.

---

## 5. Architecture & Behavioral Design

### 5.1 User Decisions vs. Proposed Defaults
- **Decided by user:**
  - Approach: Option 1 (On-Device Home Geofencing).
  - Outside notification tap action: opens `/log-step` directly with a suggested Fear Ladder step.
  - Home detection: automatic on-device learning with no manual address entry, plus an optional one-tap "I'm home right now" shortcut.
  - Early-morning departures (before 08:00): defer the "outside" nudge to 08:00 AM (canceled if returning home or logging a step before 08:00).
  - Staying home past 5 days: repeat gently every 5 days until the user leaves home.
- **Builder/Agent calls (marked for review):**
  - Home geofence radius: **150 meters** (reduces GPS drift false exits).
  - Auto-learn threshold: **2 distinct nights** (samples recorded between **22:00 and 07:00** local time) clustered within **150 meters**.
  - Outside nudge cap: **at most 1 per calendar day**, active daytime window **08:00–21:00** local time (exits before 08:00 defer to 08:00; exits at/after 21:00 are skipped), and **skipped if the user has already logged a mission today**.
  - Repeating 5-day home nudge implementation: pre-schedule a finite batch of **6 quiet-hours-clamped `DATE` notifications** (days 5, 10, 15, 20, 25, 30) clamped to **10:00 AM** if a target lands outside 08:00–21:00, and replenish on app foreground while still at home.
  - Prominent in-app location disclosure modal shown before requesting OS background location permission (good UX and Play Store `ACCESS_BACKGROUND_LOCATION` compliant).

### 5.2 Data Model & Persistence

Extend `ReminderSettings` in `src/types/models.ts` (keeping backward compatibility with existing persisted v1 snapshots by defaulting missing fields on hydrate):

```ts
export type ReminderMode = 'smart' | 'daily';

export type HomeLocationSource = 'auto' | 'current_location';

export interface HomeLocation {
  latitude: number;
  longitude: number;
  radiusMeters: number; // default 150
  source: HomeLocationSource;
  learnedAt: string; // ISO timestamp
}

export interface NightLocationSample {
  latitude: number;
  longitude: number;
  timestamp: string; // ISO timestamp
  nightKey: string; // YYYY-MM-DD representing the night bucket (22:00-23:59 -> that date; 00:00-06:59 -> previous date)
}

export type PresenceState = 'unknown' | 'home' | 'away';

export interface SmartReminderState {
  homeStatus: 'unconfigured' | 'learning' | 'ready';
  homeLocation: HomeLocation | null;
  learningSamples: NightLocationSample[]; // pruned to last 14 days, cleared once ready
  presence: PresenceState;
  lastEnteredHomeAt: string | null;
  lastLeftHomeAt: string | null;
  lastOutsideNudgeDateKey: string | null; // YYYY-MM-DD
  pendingOutsideNudgeId: string | null; // deferred 08:00 AM notification identifier
  pendingHomeNudgeIds: string[]; // pre-scheduled 5/10/15/20/25/30-day notification identifiers
}

export interface ReminderSettings {
  enabled: boolean;
  mode: ReminderMode; // default 'daily' for existing users, 'smart' when newly enabled on native
  hour: number;
  minute: number;
  smart: SmartReminderState;
}
```

**Headless Task Synchronization:**
- Background tasks (`TaskManager.defineTask`) read/write directly through `defaultStorageRepository` (`AsyncStorage`), updating only the `reminders.smart` slice while preserving all other fields of `AppStateSnapshot`.
- When the app returns to the foreground (`AppState` change to `'active'`), `useAppStore.hydrate()` refreshes in-memory state from `AsyncStorage` so the UI immediately reflects any background updates (e.g., learned home status or `lastLeftHomeAt`), and replenishes `pendingHomeNudgeIds` if the user is still at home and fewer than 3 future nudges remain.

### 5.3 Auto-Learn Home Algorithm (`src/domain/homeLearning.ts`)

A pure, unit-tested domain module:
1. **Nighttime filtering:** Only accept samples whose local hour is `>= 22` or `< 7`, and accuracy (if available) `<= 100m`.
2. **Night bucket (`nightKey`):** Samples from `22:00–23:59` map to that calendar date; samples from `00:00–06:59` map to the previous calendar date (so one overnight sleep counts as 1 night, not 2).
3. **Sample retention:** Keep at most 1 representative sample per night per cluster (or up to 20 recent samples within the last 14 days) to keep storage tiny.
4. **Clustering & Lock-In:**
   - Compute haversine distance between samples.
   - Find the cluster of samples within `150m` of a candidate anchor that spans **at least 2 distinct `nightKey`s**.
   - Once found, compute the centroid `(avgLat, avgLng)`, return `{ status: 'ready', homeLocation: { latitude, longitude, radiusMeters: 150, source: 'auto', learnedAt } }`.
5. **Transition to Geofencing:**
   - As soon as `homeStatus` becomes `'ready'`, the task handler stops `SOCIALIZE_ME_HOME_LEARNING_TASK` (`Location.stopLocationUpdatesAsync`) and starts `SOCIALIZE_ME_HOME_GEOFENCE_TASK` (`Location.startGeofencingAsync`) with the learned home region (`notifyOnEnter: true, notifyOnExit: true`).
   - Also schedules the initial batch of repeating 5-day home inactivity notifications (since home is learned during nighttime while at home).

**One-Tap Shortcut & Re-Learn:**
- **"I'm home right now":** Calls `Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })`, sets `homeLocation` (`source: 'current_location'`), stops learning updates if running, starts the Home geofence, sets `presence: 'home'`, and schedules the 5-day home notification batch.
- **"Re-learn Home":** Stops geofencing, clears `homeLocation` and `learningSamples`, sets `homeStatus: 'learning'`, cancels any pending home/outside notifications, and restarts the low-power learning task.

### 5.4 Smart Notification Decision Engine (`src/domain/smartNotifications.ts`)

A pure, unit-tested domain module evaluated by the geofence task:

1. **On Geofence `ENTER` (Arrived Home):**
   - Cancel any pending `pendingOutsideNudgeId` (e.g., if the user left before 08:00 and already returned home before 08:00).
   - Set `presence = 'home'`, `lastEnteredHomeAt = nowIso`, `pendingOutsideNudgeId = null`.
   - Compute 6 repeating targets: `now + 5d`, `now + 10d`, `now + 15d`, `now + 20d`, `now + 25d`, `now + 30d`. For each target, if the resulting local hour is `< 8` or `>= 21`, clamp to `10:00 AM` local time on that day (or next morning if `>= 21`).
   - Action: cancel all existing `pendingHomeNudgeIds` and schedule the 6 `DATE` notifications with warm motivational copy from Pip (rotating messages, e.g., *"Pip misses stepping out with you — it's been a few days at home. Ready for a tiny 2-minute outing?"*) and `data: { kind: 'home_inactivity', route: '/(tabs)/home' }`. Store the returned identifiers in `pendingHomeNudgeIds`.

2. **On Geofence `EXIT` (Left Home):**
   - **Startup / initial-state guard:** If `presence === 'unknown'` (initial registration state on iOS) and `lastEnteredHomeAt === null`, record `presence = 'away'` and `lastLeftHomeAt = nowIso` *without* firing a spurious notification on startup. Only fire when transitioning from `'home'` (or when explicitly outside after home was established and not already `'away'`).
   - Cancel all pending `pendingHomeNudgeIds` (since the user just left home!) and clear `pendingHomeNudgeIds = []`.
   - Update `presence = 'away'`, `lastLeftHomeAt = nowIso`.
   - **Eligibility checks for the "outside" challenge nudge:**
     - Smart reminders are enabled and `mode === 'smart'`.
     - `lastOutsideNudgeDateKey !== todayDateKey` (max 1 outside nudge per day).
     - User has not already logged a mission today (no `missionLogs` entry matching `todayDateKey`).
     - Local time check:
       - If `hour >= 21`: skip for the day (too late).
       - If `hour < 8`: schedule a **deferred** `DATE` notification for **08:00 AM today**, store its identifier in `pendingOutsideNudgeId`, and record `lastOutsideNudgeDateKey = todayDateKey`.
       - If `8 <= hour < 21`: fire an **immediate** local notification (`trigger: null`) and record `lastOutsideNudgeDateKey = todayDateKey`.
   - **Challenge selection:** Pick the next suggested `FearLadderItem` using the same heuristic as `HomeDenScreen` (lowest `attempts`, tie-break by lowest `targetSuds`).
   - **Notification payload:**
     - Title: `"You're out — ready for a quick rep?"`
     - Body: e.g., `"Try: ${suggestedItem.title}"` (or generic gentle prompt if the Fear Ladder is empty).
     - `data: { kind: 'outside_challenge', route: '/log-step', ladderItemId: suggestedItem?.id }`.

3. **Mission Logged Cancellation:**
   - When `logMissionCompletion` runs in `useAppStore`, if `reminders.smart.pendingOutsideNudgeId` is set, cancel that deferred notification and clear `pendingOutsideNudgeId = null` (so the user isn't nudged at 8 AM after already completing a step).

4. **Mode Switching & Disable Behavior:**
   - Turning Reminders **off** or switching to **Daily** mode stops both `SOCIALIZE_ME_HOME_LEARNING_TASK` and `SOCIALIZE_ME_HOME_GEOFENCE_TASK` and cancels all scheduled smart notifications (`pendingOutsideNudgeId` and `pendingHomeNudgeIds`).
   - Switching to **Smart** mode cancels any fixed daily repeating notification so the user is never double-notified.

### 5.5 Background Tasks & Notification Deep-Linking

- **`src/services/locationTasks.ts`** (imported at top-level in `src/app/_layout.tsx`):
  - Defines `SOCIALIZE_ME_HOME_LEARNING_TASK` and `SOCIALIZE_ME_HOME_GEOFENCE_TASK` via `TaskManager.defineTask`.
  - Exports lifecycle helpers: `startHomeLearning()`, `startHomeGeofencing(home)`, `stopAllLocationTasks()`, `captureCurrentLocationAsHome()`, and `syncSmartLocationMonitoring(reminders)`.
  - Uses `Location.Accuracy.Balanced`, `distanceInterval: 100`, `timeInterval: 30 * 60 * 1000` (30 min), and a transparent Android foreground service notification during the temporary learning phase (`"Learning your home area so notifications stay quiet at home"`).
- **Deep-linking in `src/app/_layout.tsx`:**
  - Subscribe to `Notifications.addNotificationResponseReceivedListener` and check `Notifications.getLastNotificationResponseAsync()` on mount (deduplicating by notification identifier).
  - If `data.route === '/log-step'`, navigate via `router.push({ pathname: '/log-step', params: data.ladderItemId ? { ladderItemId: String(data.ladderItemId) } : undefined })`.
  - If `data.route === '/(tabs)/home'`, navigate via `router.push('/(tabs)/home')`.

### 5.6 App Config (`app.json`)

Add `expo-location` to `expo.plugins`:
```json
[
  "expo-location",
  {
    "locationAlwaysAndWhenInUsePermission": "Socialize Me uses your location in the background to stay quiet at home and nudge you with a challenge when you head out.",
    "locationWhenInUsePermission": "Socialize Me uses your location to recognize home and suggest social challenges when you're out.",
    "isIosBackgroundLocationEnabled": true,
    "isAndroidBackgroundLocationEnabled": true,
    "isAndroidForegroundServiceEnabled": true
  }
]
```

### 5.7 UI Changes

- **Prominent Location Disclosure Modal (`src/components/LocationDisclosureModal.tsx`):**
  - Shown before requesting OS background location permissions from either `onboarding.tsx` or `progress.tsx`.
  - Clearly explains *what* location data is used (detecting home and leaving home in the background, even when the app is closed), *why* (staying quiet at home, 5-day check-ins, and outside challenge nudges), and *privacy* (all coordinates stay 100% on-device).
  - Explicit buttons: **"Continue"** (proceeds to OS foreground -> background permission prompts) and **"Use Daily Reminder Instead"** (gracefully declines and uses daily time mode).
- **Progress / Settings (`src/app/(tabs)/progress.tsx`):**
  - Upgrade the "Daily Reminder" card to **"Smart Reminders"**:
    - Master enable/disable switch.
    - Segmented toggle: **Smart (Location)** vs. **Daily Time**.
    - In **Smart** mode (native only; web shows a clear unsupported note and keeps Daily Time disabled as before):
      - Status banner showing one of:
        - `Learning your home (X/2 nights)`
        - `Home detected · Quiet while at home` (plus relative `Last left home` info if available)
        - `Background location needed` with an **"Open Settings"** button (`Linking.openSettings()`).
      - Action buttons: **"I'm home right now"** (instant capture, no address) and **"Re-learn Home"** (when already set).
      - Short plain-English explanation of the 3 rules (quiet at home, 5-day nudge, outside challenge prompt).
    - In **Daily Time** mode: keeps the existing time preset chips unchanged.
- **Onboarding (`src/app/onboarding.tsx`):**
  - Update the reminder opt-in copy to describe Smart Reminders (quiet at home, nudges when out or after 5 days indoors).
  - If toggled on during onboarding on native, present the prominent location disclosure modal before requesting permissions; if background location is granted, enable `mode: 'smart'` and start auto-learning; if declined or only notifications are granted, gracefully fall back to `mode: 'daily'` at 6:00 PM so onboarding never fails or traps the user.
- **Reset Progress (`progress.tsx`):**
  - `handleConfirmReset` also calls `stopAllLocationTasks()` in addition to `cancelAllReminders()`.

---

## 6. Verification & Testing Plan

- **Unit tests (Jest):**
  - `src/domain/homeLearning.test.ts`: night bucket rollover (23:30 vs 01:30 same night, next night distinct), 150m clustering, centroid calculation, ignoring daytime & low-accuracy samples, pruning >14d samples.
  - `src/domain/smartNotifications.test.ts`: `ENTER` cancels any deferred outside nudge and schedules 6 repeating 5-day reminders with daytime clamping; `EXIT` cancels all pending home nudges, defers pre-08:00 exits to 08:00 AM, skips >=21:00 exits, enforces 1/day cap, skips if mission already logged today, ignores initial `unknown -> away` startup event, picks lowest-attempt/lowest-SUDS Fear Ladder item; foreground replenishment of 5-day batch.
  - `src/store/useAppStore.test.ts`: backward-compatible hydration of legacy v1 snapshots without `reminders.smart`, cancellation of `pendingOutsideNudgeId` on `logMissionCompletion`, and store actions for updating reminder mode / home location.
- **Static checks:** `npx @expo/agent-cli lint` and `npx tsc --noEmit`.
- **On-device testing (EAS dev/preview build):** Test disclosure modal & permission flow, "I'm home right now" capture, geofence exit/enter notifications, and notification tap deep-linking into `/log-step`.

---

## 7. Left to the Builder

- Exact notification message copy variations (matching Pip's warm, non-judgmental voice).
- Android notification channel configuration (`smart-reminders` channel with default importance).
- Exact visual layout/icon styling of the Smart Reminders card within the existing `tokens.ts` design system.
- Whether to share a tiny helper for picking the next suggested Fear Ladder item between `home.tsx` and `smartNotifications.ts`.
