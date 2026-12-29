import type { Profile } from './planner';

export type PlanningInput = ReturnType<typeof buildPlanningInput>;

/**
 * AI planlama servisine gidebilecek alanların tek izin listesidir.
 * Bu nesneye hitap adı, e-posta, cinsiyet, Seri Koruma Modu bilgisi, Google Takvim etkinliği,
 * Supabase kullanıcı kimliği veya auth verisi eklenmez. Liste değişirse /gizlilik sayfasını da güncelle.
 */
export function buildPlanningInput(profile: Profile) {
  return {
    schemaVersion: 1 as const,
    life: {
      role: profile.role,
      education: profile.education,
      finalsStart: profile.finalsStart,
      finalsEnd: profile.finalsEnd,
      termEnd: profile.termEnd,
      examDates: profile.examDates ?? [],
      workPattern: profile.workPattern,
      sleepTime: profile.sleepTime,
      wakeTime: profile.wakeTime,
    },
    availability: {
      classes: profile.classes ?? [],
      workHours: profile.workHours ?? [],
      commitments: profile.commitments ?? [],
      busyDays: profile.busyDays,
    },
    preferences: {
      currentRoutine: profile.currentRoutine,
      intention: profile.intention,
      preferredPeriod: profile.period,
    },
    activities: profile.goals.map(id => ({
      id,
      target: profile.targets?.[id],
    })),
    customActivities: (profile.habits ?? []).map(habit => ({
      title: habit.title,
      target: habit.target,
    })),
  };
}
