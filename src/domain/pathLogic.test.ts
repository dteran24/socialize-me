import { CURRICULUM_UNITS } from '@/data/curriculum';
import {
  getNextRecommendedNode,
  getNodeStatus,
  getUnitProgress,
  seedFearLadderForFocusAreas,
} from '@/domain/pathLogic';

describe('pathLogic domain', () => {
  it('unlocks nodes sequentially and keeps completed nodes replayable', () => {
    expect(getNodeStatus('u1-n1', [])).toBe('current');
    expect(getNodeStatus('u1-n2', [])).toBe('locked');

    expect(getNodeStatus('u1-n1', ['u1-n1'])).toBe('completed');
    expect(getNodeStatus('u1-n2', ['u1-n1'])).toBe('current');
    expect(getNodeStatus('u1-n3', ['u1-n1'])).toBe('locked');
    expect(getNextRecommendedNode(['u1-n1']).id).toBe('u1-n2');
  });

  it('tracks unit completion and unlocks Unit 2 after Unit 1 finishes', () => {
    const unit1Ids = CURRICULUM_UNITS[0].nodes.map((n) => n.id);
    const u1Progress = getUnitProgress(CURRICULUM_UNITS[0], unit1Ids);
    const u2Progress = getUnitProgress(CURRICULUM_UNITS[1], unit1Ids);

    expect(u1Progress.isCompleted).toBe(true);
    expect(u1Progress.percent).toBe(100);
    expect(u2Progress.isUnlocked).toBe(true);
    expect(u2Progress.completed).toBe(0);
  });

  it('seeds Fear Ladder items matching selected Focus Areas sorted by SUDS ascending', () => {
    const seeded = seedFearLadderForFocusAreas([
      'everyday_public',
      'assertiveness',
    ]);
    expect(seeded.length).toBeGreaterThanOrEqual(6);
    expect(
      seeded.every(
        (item) =>
          item.focusArea === 'everyday_public' ||
          item.focusArea === 'assertiveness',
      ),
    ).toBe(true);

    for (let i = 1; i < seeded.length; i++) {
      expect(seeded[i].targetSuds).toBeGreaterThanOrEqual(
        seeded[i - 1].targetSuds,
      );
    }
  });
});
