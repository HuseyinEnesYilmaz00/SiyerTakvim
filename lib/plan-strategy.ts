import { activityCatalog, type Goal } from './activity-catalog';
import type { PlanningInput } from './planning-input';
import type { ActivityStrategy, PlanStrategy } from './planner';

const goalIds = Object.keys(activityCatalog) as Goal[];
const goalSet = new Set<string>(goalIds);

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function buildRuleStrategy(input: PlanningInput): PlanStrategy {
  const routine = input.preferences.currentRoutine;
  const intention = input.preferences.intention;
  const startingPercent = routine === 'duzenli' ? (intention === 'devam' ? 1 : 0.75) : routine === 'ara-sira' ? 0.5 : 0.3;
  const weeklyIncreasePercent = intention === 'gelistir' ? 0.12 : intention === 'basla' ? 0.07 : 0.05;
  return {
    source: 'rules',
    summary: 'Mevcut düzenin ve yoğun günlerin dikkate alınarak küçük adımlarla başlayan bir plan hazırlandı.',
    activities: input.activities.map(({ id }, index) => {
      const definition = activityCatalog[id];
      return {
        id,
        priority: definition.cadence === 'daily' ? 100 - index : 70 - index,
        startingPercent,
        weeklyIncreasePercent,
      };
    }),
  };
}

export function normalizeAiStrategy(value: unknown, input: PlanningInput): PlanStrategy | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as { summary?: unknown; activities?: unknown };
  if (typeof raw.summary !== 'string' || !Array.isArray(raw.activities)) return null;
  const selected = new Set(input.activities.map(activity => activity.id));
  if (selected.size === 0) {
    return { source: 'ai', summary: raw.summary.slice(0, 400), activities: [] };
  }
  const seen = new Set<string>();
  const activities: ActivityStrategy[] = [];
  for (const entry of raw.activities) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    if (typeof item.id !== 'string' || !goalSet.has(item.id) || !selected.has(item.id as Goal) || seen.has(item.id)) continue;
    if (typeof item.priority !== 'number' || typeof item.startingPercent !== 'number' ||
      typeof item.weeklyIncreasePercent !== 'number') continue;
    seen.add(item.id);
    activities.push({
      id: item.id as Goal,
      priority: clamp(Math.round(item.priority), 1, 100),
      startingPercent: clamp(item.startingPercent, 0.1, 1),
      weeklyIncreasePercent: clamp(item.weeklyIncreasePercent, 0, 0.25),
    });
  }
  if (activities.length !== selected.size) return null;
  return { source: 'ai', summary: raw.summary.slice(0, 400), activities };
}

export const planStrategyJsonSchema = {
  type: 'object', additionalProperties: false,
  properties: {
    summary: { type: 'string' },
    activities: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          id: { type: 'string', enum: goalIds },
          priority: { type: 'integer', minimum: 1, maximum: 100 },
          startingPercent: { type: 'number', minimum: 0.1, maximum: 1 },
          weeklyIncreasePercent: { type: 'number', minimum: 0, maximum: 0.25 },
        },
        required: ['id', 'priority', 'startingPercent', 'weeklyIncreasePercent'],
      },
    },
  },
  required: ['summary', 'activities'],
} as const;
