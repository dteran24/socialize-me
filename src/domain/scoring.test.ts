import {
  calculateMiniSpinTotal,
  evaluateExpectancyViolation,
  getMiniSpinTrend,
  interpretMiniSpin,
} from '@/domain/scoring';
import { MiniSpinEntry } from '@/types/models';

describe('scoring domain', () => {
  describe('Mini-SPIN Confidence Check-In', () => {
    it('sums item answers accurately and classifies bands non-diagnostically', () => {
      expect(calculateMiniSpinTotal(0, 1, 1)).toBe(2);
      expect(interpretMiniSpin(2).band).toBe('steady');
      expect(interpretMiniSpin(2).suggestExtraSupport).toBe(false);

      expect(interpretMiniSpin(5).band).toBe('building');
      expect(interpretMiniSpin(5).suggestExtraSupport).toBe(false);

      expect(interpretMiniSpin(6).band).toBe('high_tension');
      expect(interpretMiniSpin(6).suggestExtraSupport).toBe(true);
      expect(interpretMiniSpin(12).total).toBe(12);
    });

    it('computes trend delta between baseline and latest check-in', () => {
      const history: MiniSpinEntry[] = [
        { id: '1', q1: 3, q2: 3, q3: 3, total: 9, takenAt: '2026-01-01T00:00:00Z' },
        { id: '2', q1: 2, q2: 2, q3: 2, total: 6, takenAt: '2026-02-01T00:00:00Z' },
      ];
      expect(getMiniSpinTrend([history[0]])).toBeNull();
      expect(getMiniSpinTrend(history)).toEqual({
        baseline: 9,
        latest: 6,
        delta: -3,
        improved: true,
      });
    });
  });

  describe('Expectancy Violation evaluation', () => {
    it('celebrates when reality is significantly kinder than predicted', () => {
      const result = evaluateExpectancyViolation({
        expectedSuds: 70,
        actualSuds: 35,
        beliefBefore: 80,
        beliefAfter: 30,
        usedSmallerStep: false,
      });
      expect(result.sudsGap).toBe(35);
      expect(result.beliefDrop).toBe(50);
      expect(result.wentBetterThanExpected).toBe(true);
      expect(result.pipMood).toBe('celebrating');
    });

    it('still celebrates courage when anxiety stays high during a mission', () => {
      const result = evaluateExpectancyViolation({
        expectedSuds: 60,
        actualSuds: 70,
        beliefBefore: 60,
        beliefAfter: 55,
        usedSmallerStep: false,
      });
      expect(result.wentBetterThanExpected).toBe(false);
      expect(result.pipMood).toBe('proud');
      expect(result.headline.toLowerCase()).toContain('courage');
    });
  });
});
