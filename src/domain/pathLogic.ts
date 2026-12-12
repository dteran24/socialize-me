import {
  ALL_PATH_NODES,
  CURRICULUM_UNITS,
  FEAR_LADDER_TEMPLATES,
} from '@/data/curriculum';
import {
  CurriculumUnit,
  FearLadderItem,
  FocusArea,
  PathNode,
} from '@/types/models';

export type NodeStatus = 'completed' | 'current' | 'locked';

export function getNextRecommendedNode(completedNodeIds: string[]): PathNode {
  const completedSet = new Set(completedNodeIds);
  const firstUncompleted = ALL_PATH_NODES.find(
    (node) => !completedSet.has(node.id),
  );
  return firstUncompleted ?? ALL_PATH_NODES[ALL_PATH_NODES.length - 1];
}

export function getNodeStatus(
  nodeId: string,
  completedNodeIds: string[],
): NodeStatus {
  const completedSet = new Set(completedNodeIds);
  if (completedSet.has(nodeId)) return 'completed';

  const nextNode = getNextRecommendedNode(completedNodeIds);
  if (nextNode.id === nodeId) return 'current';

  return 'locked';
}

export interface UnitProgress {
  completed: number;
  total: number;
  percent: number;
  isUnlocked: boolean;
  isCompleted: boolean;
}

export function getUnitProgress(
  unit: CurriculumUnit,
  completedNodeIds: string[],
): UnitProgress {
  const completedSet = new Set(completedNodeIds);
  const total = unit.nodes.length;
  const completed = unit.nodes.filter((node) => completedSet.has(node.id)).length;
  const firstNodeStatus =
    unit.nodes.length > 0
      ? getNodeStatus(unit.nodes[0].id, completedNodeIds)
      : 'locked';

  return {
    completed,
    total,
    percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    isUnlocked: firstNodeStatus !== 'locked' || completed > 0,
    isCompleted: total > 0 && completed === total,
  };
}

export function getOverallPathProgress(completedNodeIds: string[]): {
  completed: number;
  total: number;
  percent: number;
} {
  const completedSet = new Set(completedNodeIds);
  const total = ALL_PATH_NODES.length;
  const completed = ALL_PATH_NODES.filter((n) => completedSet.has(n.id)).length;
  return {
    completed,
    total,
    percent: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

export function seedFearLadderForFocusAreas(
  focusAreas: FocusArea[],
  nowIso: string = new Date().toISOString(),
): FearLadderItem[] {
  const selectedAreas =
    focusAreas.length > 0
      ? new Set<FocusArea>(focusAreas)
      : new Set<FocusArea>(['everyday_public', 'small_talk']);

  const matching = FEAR_LADDER_TEMPLATES.filter((tpl) =>
    selectedAreas.has(tpl.focusArea),
  );

  return matching
    .sort((a, b) => a.targetSuds - b.targetSuds)
    .map((tpl) => ({
      id: `ladder-${tpl.id}`,
      title: tpl.title,
      description: tpl.description,
      focusArea: tpl.focusArea,
      targetSuds: tpl.targetSuds,
      isCustom: false,
      attempts: 0,
      createdAt: nowIso,
    }));
}

export function getUnitsWithProgress(completedNodeIds: string[]) {
  return CURRICULUM_UNITS.map((unit) => ({
    unit,
    progress: getUnitProgress(unit, completedNodeIds),
  }));
}
