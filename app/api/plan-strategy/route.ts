import { createClient } from '@supabase/supabase-js';
import { activityCatalog, type ActivityTarget, type Goal, type TargetUnit } from '@/lib/activity-catalog';
import { consentState, readConsents } from '@/lib/consent';
import { buildPlanningInput } from '@/lib/planning-input';
import { buildRuleStrategy, normalizeAiStrategy, planStrategyJsonSchema } from '@/lib/plan-strategy';
import type { Profile, TimeBlock } from '@/lib/planner';

export const runtime = 'nodejs';

const roles = new Set<Profile['role']>(['ogrenci', 'calisan', 'ikisi', 'diger']);
const periods = new Set<Profile['period']>(['sabah', 'ogle', 'aksam', 'esnek']);
const goalIds = new Set<string>(Object.keys(activityCatalog));
const targetUnits = new Set<TargetUnit>(['completion', 'count', 'pages', 'minutes', 'glasses', 'prayers', 'time']);

function safeTarget(value: unknown): ActivityTarget | undefined | null {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.unit !== 'string' || !targetUnits.has(raw.unit as TargetUnit)) return null;
  if (raw.amount !== undefined && (typeof raw.amount !== 'number' || !Number.isFinite(raw.amount) || raw.amount < 1 || raw.amount > 100000)) return null;
  if (raw.time !== undefined && (typeof raw.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time))) return null;
  if (raw.frequencyPerWeek !== undefined && (!Number.isInteger(raw.frequencyPerWeek) || Number(raw.frequencyPerWeek) < 1 || Number(raw.frequencyPerWeek) > 7)) return null;
  if (raw.weekdays !== undefined && (!Array.isArray(raw.weekdays) || raw.weekdays.some(day => !Number.isInteger(day) || day < 0 || day > 6))) return null;
  return {
    unit: raw.unit as TargetUnit,
    ...(raw.amount === undefined ? {} : { amount: raw.amount }),
    ...(raw.time === undefined ? {} : { time: raw.time }),
    ...(raw.frequencyPerWeek === undefined ? {} : { frequencyPerWeek: Number(raw.frequencyPerWeek) }),
    ...(raw.weekdays === undefined ? {} : { weekdays: [...new Set(raw.weekdays as number[])] }),
  };
}

function blocks(value: unknown): TimeBlock[] | undefined {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 60) return;
  const parsed: TimeBlock[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') return;
    const block = item as Record<string, unknown>;
    if (!Number.isInteger(block.weekday) || Number(block.weekday) < 0 || Number(block.weekday) > 6 ||
      typeof block.start !== 'string' || typeof block.end !== 'string' ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(block.start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(block.end)) return;
    parsed.push({ weekday: Number(block.weekday), start: block.start, end: block.end });
  }
  return parsed;
}

const dateText = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
const timeText = (value: unknown) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : undefined;

function safeProfile(value: unknown): Profile | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.role !== 'string' || !roles.has(raw.role as Profile['role']) ||
    typeof raw.period !== 'string' || !periods.has(raw.period as Profile['period']) || !Array.isArray(raw.goals)) return null;
  const goals = raw.goals.filter((goal): goal is Goal => typeof goal === 'string' && goalIds.has(goal));
  if (goals.length !== raw.goals.length || new Set(goals).size !== goals.length || goals.length > goalIds.size) return null;
  const classes = blocks(raw.classes); const workHours = blocks(raw.workHours); const commitments = blocks(raw.commitments);
  if (!classes || !workHours || !commitments) return null;
  const rawTargets = raw.targets && typeof raw.targets === 'object' ? raw.targets as Record<string, unknown> : {};
  const targets: Profile['targets'] = {};
  for (const goal of goals) {
    const parsed = safeTarget(rawTargets[goal]);
    if (parsed === null) return null;
    if (parsed) targets[goal] = parsed;
  }
  const habits: NonNullable<Profile['habits']> = [];
  if (raw.habits !== undefined && !Array.isArray(raw.habits)) return null;
  for (const [index, value] of (raw.habits ?? []).slice(0, 12).entries()) {
    if (!value || typeof value !== 'object') return null;
    const habit = value as Record<string, unknown>;
    if (typeof habit.title !== 'string' || !habit.title.trim() || habit.title.length > 70) return null;
    const parsed = safeTarget(habit.target);
    if (parsed === null) return null;
    habits.push({
      id: `custom-${index}`, title: habit.title.trim(), pauseInMode: Boolean(habit.pauseInMode),
      ...(parsed ? { target: parsed } : {}),
    });
  }
  return {
    role: raw.role as Profile['role'], period: raw.period as Profile['period'], goals, targets, habits,
    minutes: 30, busyMinutes: 30, busyDays: Array.isArray(raw.busyDays) ? [0, 1, 2, 3, 4, 5, 6].filter(day => (raw.busyDays as unknown[]).includes(day)) : [],
    exam: Boolean(raw.exam), classes, workHours, commitments,
    education: raw.education === 'universite' || raw.education === 'lise' || raw.education === 'diger' ? raw.education : undefined,
    workPattern: raw.workPattern === 'duzenli' || raw.workPattern === 'vardiyali' || raw.workPattern === 'degisken' ? raw.workPattern : undefined,
    finalsStart: dateText(raw.finalsStart),
    finalsEnd: dateText(raw.finalsEnd),
    termEnd: dateText(raw.termEnd),
    examDates: Array.isArray(raw.examDates) ? raw.examDates.flatMap(date => dateText(date) ?? []).slice(0, 30) : [],
    sleepTime: timeText(raw.sleepTime),
    wakeTime: timeText(raw.wakeTime),
    currentRoutine: raw.currentRoutine === 'yeni' || raw.currentRoutine === 'ara-sira' || raw.currentRoutine === 'duzenli' ? raw.currentRoutine : undefined,
    intention: raw.intention === 'basla' || raw.intention === 'devam' || raw.intention === 'gelistir' ? raw.intention : undefined,
  };
}

function outputText(response: unknown) {
  if (!response || typeof response !== 'object') return;
  const root = response as Record<string, unknown>;
  if (typeof root.output_text === 'string') return root.output_text;
  if (root.interaction && typeof root.interaction === 'object' &&
    typeof (root.interaction as Record<string, unknown>).output_text === 'string') {
    return (root.interaction as { output_text: string }).output_text;
  }
  const steps = Array.isArray(root.steps) ? root.steps : [];
  for (const item of steps) {
    const content = item && typeof item === 'object' ? (item as { content?: unknown }).content : undefined;
    if (!Array.isArray(content)) continue;
    for (const part of content) {
      if (part && typeof part === 'object' && typeof (part as { text?: unknown }).text === 'string') {
        return (part as { text: string }).text;
      }
    }
  }
}

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!url || !publishableKey || !token) return Response.json({ error: 'Oturum gerekli.' }, { status: 401 });
  const auth = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: 'Geçersiz istek.' }, { status: 400 }); }
  const profile = safeProfile((body as { profile?: unknown })?.profile);
  if (!profile) return Response.json({ error: 'Planlama verisi geçersiz.' }, { status: 400 });
  const input = buildPlanningInput(profile);
  const fallback = buildRuleStrategy(input);
  // Gemini'ye yalnızca açık rızayla gidilir. Google'ın şartları 18 yaş altına izin vermediği için lise öğrencilerinde hiç kullanılmaz.
  const consented = profile.education !== 'lise' && await readConsents(createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } },
  })).then(rows => consentState(rows).ai).catch(() => false);
  if (!consented) return Response.json({ strategy: fallback, usedAi: false });
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) return Response.json({ strategy: fallback, usedAi: false });

  // Hak, çağrıdan önce kullanıcının kendi oturumuyla düşülür. Sayaç okunamazsa da Gemini'ye gidilmez.
  const slot = await createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } },
  }).rpc('claim_ai_plan_slot');
  if (slot.error) console.error('ai plan limit failed', slot.error.message);
  if (slot.data !== true) return Response.json({ strategy: fallback, usedAi: false, limited: slot.data === false });

  const selectedIds = input.activities.map((a) => a.id);
  const schema =
    selectedIds.length > 0
      ? {
          ...planStrategyJsonSchema,
          properties: {
            ...planStrategyJsonSchema.properties,
            activities: {
              ...planStrategyJsonSchema.properties.activities,
              items: {
                ...planStrategyJsonSchema.properties.activities.items,
                properties: {
                  ...planStrategyJsonSchema.properties.activities.items.properties,
                  id: { type: 'string', enum: selectedIds },
                },
              },
            },
          },
        }
      : planStrategyJsonSchema;

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST', signal: AbortSignal.timeout(20_000),
      headers: { 'x-goog-api-key': apiKey, 'content-type': 'application/json', 'Api-Revision': '2026-05-20' },
      body: JSON.stringify({
        model,
        input: `Siyer Takvim için yalnızca öncelik, başlangıç yoğunluğu ve haftalık artış önerisi üret. Takvim gününü, sıklığı veya saat dilimini sen belirleme; bunlar uygulamanın değişmez kurallarıdır. Yalnızca şu aktivite kimliklerinin her biri için bir kayıt üret: ${selectedIds.join(', ') || 'yok'}. Günlük görevler her gün, cuma görevi yalnız cuma, pazartesi-perşembe orucu yalnız o günler ve eyyâm-ı biyd yalnız kamerî 13-14-15 günlerinde uygulama tarafından yerleştirilir. Dinî hüküm üretme, yeni ibadet veya hedef ekleme. priority 1-100, startingPercent 0.1-1, weeklyIncreasePercent 0-0.25 aralığında olsun. Yoğun akademik ve iş dönemlerinde başlangıç yoğunluğunu azalt.\n\nKimliksiz planlama verisi:\n${JSON.stringify(input)}`,
        response_format: { type: 'text', mime_type: 'application/json', schema },
      }),
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.warn('Gemini plan-strategy HTTP hatası:', response.status, errText);
      return Response.json({ strategy: fallback, usedAi: false });
    }
    const rawText = outputText(await response.json());
    const cleaned = rawText?.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const strategy = cleaned ? normalizeAiStrategy(JSON.parse(cleaned), input) : null;
    if (!strategy) {
      console.warn('Gemini plan-strategy normalize edilemedi:', cleaned);
    }
    return Response.json({ strategy: strategy ?? fallback, usedAi: Boolean(strategy) });
  } catch (err) {
    console.warn('Gemini plan-strategy istisnası:', err);
    return Response.json({ strategy: fallback, usedAi: false });
  }
}
