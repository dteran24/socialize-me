import {
  ALL_PATH_NODES,
  CURRICULUM_UNITS,
  FEAR_LADDER_TEMPLATES,
  getNodeById,
} from '@/data/curriculum';
import { FOCUS_AREAS } from '@/types/models';

describe('Curriculum integrity', () => {
  it('contains exactly 6 units and 30 unique nodes in sequential order', () => {
    expect(CURRICULUM_UNITS).toHaveLength(6);
    expect(ALL_PATH_NODES).toHaveLength(30);

    const ids = new Set(ALL_PATH_NODES.map((n) => n.id));
    expect(ids.size).toBe(30);

    ALL_PATH_NODES.forEach((node, index) => {
      expect(node.globalOrder).toBe(index + 1);
      expect(getNodeById(node.id)).toBe(node);
    });
  });

  it('gives every lesson/drill interactive cards and every mission/boss safety shields + smaller step', () => {
    for (const node of ALL_PATH_NODES) {
      if (node.kind === 'lesson' || node.kind === 'drill') {
        expect(node.lessonCards?.length).toBeGreaterThanOrEqual(2);
      } else {
        expect(node.missionPrompt).toBeTruthy();
        expect(node.suggestedSafetyBehaviors?.length).toBeGreaterThanOrEqual(2);
        expect(node.smallerStep?.title).toBeTruthy();
        expect(node.smallerStep?.description).toBeTruthy();
      }
    }
  });

  it('provides Fear Ladder templates for all 5 Focus Areas', () => {
    for (const area of FOCUS_AREAS) {
      const matches = FEAR_LADDER_TEMPLATES.filter(
        (tpl) => tpl.focusArea === area.id,
      );
      expect(matches.length).toBeGreaterThanOrEqual(3);
    }
  });
});
