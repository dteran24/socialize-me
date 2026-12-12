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

    // Reset memory state and re-hydrate from repo
    useAppStore.setState({ ...createInitialSnapshot(), hydrated: false });
    await useAppStore.getState().hydrate();
    expect(useAppStore.getState().profile.displayName).toBe('Alex');
    expect(useAppStore.getState().hydrated).toBe(true);
  });

  it('logs lessons, missions, and toolkit exercises while awarding XP, streaks, and badges', async () => {
    await useAppStore.getState().hydrate();

    const lessonReward = await useAppStore
      .getState()
      .completeLessonNode('u1-n1');
    expect(lessonReward.xpEarned).toBe(20);
    expect(lessonReward.bonusXp).toBe(15); // daily quest bonus
    expect(lessonReward.newBadges.map((b) => b.id)).toContain('first_step');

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
    expect(missionReward.newBadges.map((b) => b.id)).toContain(
      'shield_dropper',
    );
    expect(useAppStore.getState().completedNodeIds).toEqual(['u1-n1', 'u1-n2']);
    expect(useAppStore.getState().streak.currentStreak).toBe(1);

    const resetReward = await useAppStore.getState().logResetExercise();
    expect(resetReward.newBadges.map((b) => b.id)).toContain('calm_navigator');
    expect(useAppStore.getState().resetCount).toBe(1);
  });
});
