import { CURRICULUM_UNITS } from '@/data/curriculum';
import {
  createDailyQuests,
  createInitialStreakState,
  evaluateNewBadges,
  getLevelInfo,
  incrementDailyQuest,
  recordDailyActivity,
} from '@/domain/gamification';

describe('gamification domain', () => {
  describe('XP leveling & Pip growth stages', () => {
    it('starts at Level 1 stage 1 and advances Pip stages with XP', () => {
      const lv1 = getLevelInfo(0);
      expect(lv1.level).toBe(1);
      expect(lv1.pipStage).toBe(1);
      expect(lv1.xpForNextLevel).toBe(100);

      const lv2 = getLevelInfo(100);
      expect(lv2.level).toBe(2);
      expect(lv2.pipStage).toBe(1);

      const lv3 = getLevelInfo(250);
      expect(lv3.level).toBe(3);
      expect(lv3.pipStage).toBe(2);

      const lv8 = getLevelInfo(2000);
      expect(lv8.level).toBeGreaterThanOrEqual(8);
      expect(lv8.pipStage).toBe(4);
    });
  });

  describe('Compassionate streak & auto-applying Streak Shields', () => {
    it('starts with 2 shields and increments on consecutive days', () => {
      let state = createInitialStreakState();
      expect(state.shieldsAvailable).toBe(2);

      const day1 = recordDailyActivity(state, '2026-06-01');
      expect(day1.streak.currentStreak).toBe(1);
      expect(day1.wasNewDay).toBe(true);

      const sameDay = recordDailyActivity(day1.streak, '2026-06-01');
      expect(sameDay.wasNewDay).toBe(false);
      expect(sameDay.streak.currentStreak).toBe(1);

      const day2 = recordDailyActivity(day1.streak, '2026-06-02');
      expect(day2.streak.currentStreak).toBe(2);
      expect(day2.shieldsUsed).toBe(0);
    });

    it('auto-applies Streak Shields to protect streak across missed days', () => {
      let state = createInitialStreakState();
      state = recordDailyActivity(state, '2026-06-01').streak;
      state = recordDailyActivity(state, '2026-06-02').streak;

      // Miss June 3 and June 4 (2 missed days), return June 5 -> uses 2 shields
      const returnRes = recordDailyActivity(state, '2026-06-05');
      expect(returnRes.shieldsUsed).toBe(2);
      expect(returnRes.streak.shieldsAvailable).toBe(0);
      expect(returnRes.streak.currentStreak).toBe(3);
      expect(returnRes.streak.shieldedDateKeys).toEqual([
        '2026-06-03',
        '2026-06-04',
      ]);
    });

    it('gently resets streak if missed days exceed available shields without removing remaining shields', () => {
      let state = createInitialStreakState();
      state = recordDailyActivity(state, '2026-06-01').streak;

      // Miss 4 days while only having 2 shields
      const returnRes = recordDailyActivity(state, '2026-06-06');
      expect(returnRes.shieldsUsed).toBe(0);
      expect(returnRes.streak.shieldsAvailable).toBe(2);
      expect(returnRes.streak.currentStreak).toBe(1);
    });

    it('earns +1 Streak Shield every 5 active days', () => {
      let state = createInitialStreakState();
      const days = [
        '2026-06-01',
        '2026-06-02',
        '2026-06-03',
        '2026-06-04',
        '2026-06-05',
      ];
      let lastRes = recordDailyActivity(state, days[0]);
      for (let i = 1; i < days.length; i++) {
        lastRes = recordDailyActivity(lastRes.streak, days[i]);
      }
      expect(lastRes.shieldEarned).toBe(true);
      expect(lastRes.streak.shieldsAvailable).toBe(3);
      expect(lastRes.streak.currentStreak).toBe(5);
    });
  });

  describe('Daily quests & badges', () => {
    it('awards bonus XP once when a daily quest reaches its target', () => {
      const quests = createDailyQuests('2026-06-01');
      const first = incrementDailyQuest(quests, '2026-06-01', 'complete_node');
      expect(first.bonusXp).toBe(15);
      expect(first.quests[0].claimed).toBe(true);

      const second = incrementDailyQuest(
        first.quests,
        '2026-06-01',
        'complete_node',
      );
      expect(second.bonusXp).toBe(0);
    });

    it('unlocks Unit 1 and toolkit badges when conditions are met', () => {
      const unit1Ids = CURRICULUM_UNITS[0].nodes.map((n) => n.id);
      const badges = evaluateNewBadges({
        completedNodeIds: unit1Ids,
        missionLogs: [
          {
            id: 'm1',
            title: 'Test',
            usedSmallerStep: false,
            completedAt: '2026-06-01T10:00:00Z',
            expectedSuds: 50,
            actualSuds: 30,
            fearedPrediction: 'Awkward',
            beliefBefore: 70,
            beliefAfter: 25,
            droppedSafetyBehavior: 'Phone scrolling',
            realityOutcome: 'Warm smile',
            xpEarned: 35,
          },
        ],
        streak: {
          ...createInitialStreakState(),
          currentStreak: 3,
          longestStreak: 3,
        },
        resetCount: 1,
        reframeEntries: [],
        ruminationEntries: [],
        earnedBadges: [],
      });

      const ids = badges.map((b) => b.id);
      expect(ids).toEqual(
        expect.arrayContaining([
          'first_step',
          'shield_dropper',
          'steady_streak_3',
          'calm_navigator',
          'unit_1_complete',
        ]),
      );
    });
  });
});
