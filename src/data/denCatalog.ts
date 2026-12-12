import { DenItemLevel, DenSlotId, DenState, PipOutfitId } from '@/types/models';

export interface DenSlotLevelMeta {
  level: 1 | 2 | 3;
  name: string;
  description: string;
  cost: number;
}

export interface DenSlotMeta {
  id: DenSlotId;
  label: string;
  emoji: string;
  levels: [DenSlotLevelMeta, DenSlotLevelMeta, DenSlotLevelMeta];
}

export const INITIAL_DEN_STATE: DenState = {
  rug: 0,
  plant: 0,
  lamp: 0,
  window: 0,
  bed: 0,
};

export const DEN_SLOTS: DenSlotMeta[] = [
  {
    id: 'rug',
    label: 'Cozy Rug',
    emoji: '🧶',
    levels: [
      {
        level: 1,
        name: 'Woven Oat Mat',
        description: 'A soft hand-woven circle mat for Pip’s paws.',
        cost: 20,
      },
      {
        level: 2,
        name: 'Sage Patchwork Rug',
        description: 'Warm emerald & cream stripes with stitched trim.',
        cost: 45,
      },
      {
        level: 3,
        name: 'Starlight Meadow Rug',
        description: 'Plush golden-bordered rug with tiny woven stars.',
        cost: 80,
      },
    ],
  },
  {
    id: 'plant',
    label: 'Corner Plant',
    emoji: '🪴',
    levels: [
      {
        level: 1,
        name: 'Clay Sprout Pot',
        description: 'A cheerful terracotta pot with two fresh leaves.',
        cost: 25,
      },
      {
        level: 2,
        name: 'Lush Monstera',
        description: 'Tall thriving greenery that brightens the den.',
        cost: 50,
      },
      {
        level: 3,
        name: 'Blooming Sun Tree',
        description: 'A flourishing indoor tree with warm golden blossoms.',
        cost: 90,
      },
    ],
  },
  {
    id: 'lamp',
    label: 'Warm Lamp',
    emoji: '💡',
    levels: [
      {
        level: 1,
        name: 'Amber Nightlight',
        description: 'A gentle bedside glow for calm evenings.',
        cost: 30,
      },
      {
        level: 2,
        name: 'Wooden Floor Lamp',
        description: 'Soft linen shade casting a cozy warm halo.',
        cost: 60,
      },
      {
        level: 3,
        name: 'Firefly Fairy Lanterns',
        description: 'Glowing lanterns and warm string lights across the den.',
        cost: 100,
      },
    ],
  },
  {
    id: 'window',
    label: 'Window View',
    emoji: '🪟',
    levels: [
      {
        level: 1,
        name: 'Morning Sky Frame',
        description: 'A round wooden window looking out at soft clouds.',
        cost: 35,
      },
      {
        level: 2,
        name: 'Sunlit Hilltop View',
        description: 'Rolling sage hills and warm golden sunlight.',
        cost: 70,
      },
      {
        level: 3,
        name: 'Golden Hour Panorama',
        description: 'Wide arched window with sunset glow & drifting stars.',
        cost: 115,
      },
    ],
  },
  {
    id: 'bed',
    label: 'Cozy Nook',
    emoji: '🛋️',
    levels: [
      {
        level: 1,
        name: 'Plush Floor Cushion',
        description: 'A soft lavender pillow for peaceful naps.',
        cost: 30,
      },
      {
        level: 2,
        name: 'Quilted Fox Basket',
        description: 'A snug woven nest lined with a warm blanket.',
        cost: 65,
      },
      {
        level: 3,
        name: 'Reading Armchair',
        description: 'An oversized velvet nook with a tiny storybook.',
        cost: 110,
      },
    ],
  },
];

export interface PipOutfitMeta {
  id: PipOutfitId;
  name: string;
  description: string;
  cost: number;
}

export const PIP_OUTFITS: PipOutfitMeta[] = [
  {
    id: 'none',
    name: 'Natural Fur',
    description: 'Pip’s classic cozy fox look.',
    cost: 0,
  },
  {
    id: 'beanie',
    name: 'Cozy Beanie',
    description: 'A warm knit emerald beanie for chilly mornings.',
    cost: 35,
  },
  {
    id: 'glasses',
    name: 'Curious Specs',
    description: 'Round gold-rimmed glasses for spotting silver linings.',
    cost: 45,
  },
  {
    id: 'scarf',
    name: 'Autumn Scarf',
    description: 'A snug striped teal & cream scarf.',
    cost: 55,
  },
  {
    id: 'flower_crown',
    name: 'Meadow Crown',
    description: 'A cheerful ring of little oat & lavender blossoms.',
    cost: 75,
  },
];

export function getDenSlotMeta(slotId: DenSlotId): DenSlotMeta {
  const found = DEN_SLOTS.find((s) => s.id === slotId);
  if (!found) {
    throw new Error(`Unknown den slot: ${slotId}`);
  }
  return found;
}

export function getNextDenUpgrade(
  slotId: DenSlotId,
  currentLevel: DenItemLevel,
): DenSlotLevelMeta | null {
  if (currentLevel === 3) return null;
  const slot = getDenSlotMeta(slotId);
  return slot.levels[currentLevel] ?? null;
}
