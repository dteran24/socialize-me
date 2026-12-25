import { InMemoryStorageRepository } from '@/storage/repository';
import {
  createInitialSnapshot,
  setStorageRepository,
  useAppStore,
} from '@/store/useAppStore';

describe('useAppStore', () => {
  let repo: InMemoryStorageRepository;

  beforeEach(() => {
    repo = new InMemoryStorageRepository();
    setStorageRepository(repo);
    useAppStore.setState({ ...createInitialSnapshot(), hydrated: false });
  });

  it('completes onboarding, seeds Fear Ladder, and persists across hydration', async () => {
    await useAppStore.getState().completeOnboarding({
      displayName: 'Alex',
      focusAreas: ['everyday_public', 'small_talk'],
      miniSpin: { q1: 2, q2: 2, q3: 3 },
    });

    const state = useAppStore.getState();
    expect(state.profile.onboardingCompleted).toBe(true);
    expect(state.profile.displayName).toBe('Alex');
    expect(state.miniSpinHistory).toHaveLength(1);
    expect(state.miniSpinHistory[0].total).toBe(7);
    expect(state.fearLadder.length).toBeGreaterThanOrEqual(6);

    useAppStore.setState({ ...createInitialSnapshot(), hydrated: false });
    await useAppStore.getState().hydrate();
    expect(useAppStore.getState().profile.displayName).toBe('Alex');
    expect(useAppStore.getState().hydrated).toBe(true);
  });

  it('logs missions and toolkit exercises while awarding XP, Acorns, Glow, streaks, and badges', async () => {
    await useAppStore.getState().hydrate();
    const startAcorns = useAppStore.getState().acorns;

    const missionReward = await useAppStore.getState().logMissionCompletion({
      nodeId: 'u1-n2',
      title: 'The Warm Glance',
      usedSmallerStep: false,
      expectedSuds: 55,
      actualSuds: 25,
      fearedPrediction: 'They will ignore me',
      beliefBefore: 70,
      beliefAfter: 20,
      droppedSafetyBehavior: 'Staring at my phone',
      realityOutcome: 'They smiled right back!',
    });

    expect(missionReward.xpEarned).toBe(35);
    expect(missionReward.acornsEarned).toBeGreaterThanOrEqual(25);
    expect(useAppStore.getState().acorns).toBe(
      startAcorns + missionReward.acornsEarned,
    );
    expect(useAppStore.getState().dailyGlow.value).toBeGreaterThanOrEqual(65);
    expect(missionReward.newBadges.map((b) => b.id)).toContain(
      'shield_dropper',
    );
    expect(useAppStore.getState().streak.currentStreak).toBe(1);

    const resetReward = await useAppStore.getState().logResetExercise();
    expect(resetReward.newBadges.map((b) => b.id)).toContain('calm_navigator');
    expect(useAppStore.getState().resetCount).toBe(1);
  });

  it('buys/upgrades Den slots, buys/equips Pip outfits, and pets Pip', async () => {
    await useAppStore.getState().hydrate();
    // Starts with 25 Acorns -> can buy Rug Lv 1 (cost 20)
    const rug1 = await useAppStore.getState().buyOrUpgradeDenSlot('rug');
    expect(rug1.ok).toBe(true);
    expect(rug1.newLevel).toBe(1);
    expect(useAppStore.getState().acorns).toBe(5);

    // Not enough acorns for Rug Lv 2 (cost 45)
    const rug2Fail = await useAppStore.getState().buyOrUpgradeDenSlot('rug');
    expect(rug2Fail.ok).toBe(false);

    // Grant acorns and buy Beanie outfit (cost 35)
    useAppStore.setState({ acorns: 100 });
    const beanie = await useAppStore.getState().buyOrEquipOutfit('beanie');
    expect(beanie.ok).toBe(true);
    expect(beanie.purchased).toBe(true);
    expect(useAppStore.getState().equippedOutfit).toBe('beanie');

    // Petting Pip adds Courage Glow
    const beforeGlow = useAppStore.getState().dailyGlow.value;
    const petRes = await useAppStore.getState().petPip();
    expect(petRes.glowAdded).toBe(10);
    expect(useAppStore.getState().dailyGlow.value).toBe(beforeGlow + 10);
  });

  it('normalizes legacy v1 reminders without mode or smart fields on hydrate', async () => {
    const legacySnapshot = {
      ...createInitialSnapshot(),
      reminders: {
        enabled: true,
        hour: 19,
        minute: 30,
      },
    };
    await repo.save(legacySnapshot as unknown as ReturnType<typeof createInitialSnapshot>);

    useAppStore.setState({ ...createInitialSnapshot(), hydrated: false });
    await useAppStore.getState().hydrate();

    const reminders = useAppStore.getState().reminders as unknown as {
      enabled: boolean;
      mode: string;
      hour: number;
      minute: number;
      smart: {
        homeStatus: string;
        pendingOutsideNudgeId: string | null;
        pendingHomeNudgeIds: string[];
      };
    };
    expect(reminders.enabled).toBe(true);
    expect(reminders.mode).toBe('daily');
    expect(reminders.hour).toBe(19);
    expect(reminders.minute).toBe(30);
    expect(reminders.smart.homeStatus).toBe('unconfigured');
    expect(reminders.smart.pendingOutsideNudgeId).toBeNull();
    expect(reminders.smart.pendingHomeNudgeIds).toEqual([]);
  });

  it('clears pendingOutsideNudgeId when logging a mission completion', async () => {
    await useAppStore.getState().hydrate();
    const current = useAppStore.getState().reminders as unknown as Record<string, unknown>;
    useAppStore.setState({
      reminders: {
        ...current,
        mode: 'smart',
        enabled: true,
        smart: {
          homeStatus: 'ready',
          homeLocation: null,
          learningSamples: [],
          presence: 'away',
          lastEnteredHomeAt: null,
          lastLeftHomeAt: '2026-12-25T07:15:00.000Z',
          lastOutsideNudgeDateKey: '2026-12-25',
          pendingOutsideNudgeId: 'notif-8am',
          pendingHomeNudgeIds: [],
        },
      } as unknown as ReturnType<typeof createInitialSnapshot>['reminders'],
    });

    await useAppStore.getState().logMissionCompletion({
      title: 'Said hi to a neighbor',
      usedSmallerStep: false,
      expectedSuds: 40,
      actualSuds: 20,
      fearedPrediction: 'Awkward silence',
      beliefBefore: 60,
      beliefAfter: 20,
      droppedSafetyBehavior: 'Looking at phone',
      realityOutcome: 'Friendly wave back',
    });

    const updatedReminders = useAppStore.getState().reminders as unknown as {
      smart: { pendingOutsideNudgeId: string | null };
    };
    expect(updatedReminders.smart.pendingOutsideNudgeId).toBeNull();
  });
});
