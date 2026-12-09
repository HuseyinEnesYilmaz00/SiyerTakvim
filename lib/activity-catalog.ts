export type TargetUnit = 'completion' | 'count' | 'pages' | 'minutes' | 'glasses' | 'prayers' | 'time';
export type ActivityCadence = 'daily' | 'weekly' | 'fixed-weekdays' | 'hijri-days';

export type ActivityTarget = {
  unit: TargetUnit;
  amount?: number;
  time?: string;
  frequencyPerWeek?: number;
  weekdays?: number[];
};

export type ActivityDefinition = {
  title: string;
  cadence: ActivityCadence;
  allowedUnits: readonly TargetUnit[];
  defaultTarget: ActivityTarget;
  preferredPeriod: 'sabah' | 'ogle' | 'aksam' | 'esnek';
  pauseInCycleMode: boolean;
  /** Başlangıç hedefi için yaklaşık süre. Planlama adet sayısıyla değil bu yükle yapılır. */
  estimatedMinutes: number;
  /** Aynı sürede daha zorlayıcı olan etkinlikleri dengeleyen yük katsayısı. */
  loadWeight: number;
};

export const activityCatalog = {
  farz_namaz: {
    title: 'Beş vakit farz namaz', cadence: 'daily', allowedUnits: ['prayers'],
    defaultTarget: { unit: 'prayers', amount: 5 }, preferredPeriod: 'esnek', pauseInCycleMode: true,
    estimatedMinutes: 35, loadWeight: 1.25,
  },
  evvabin: {
    title: 'Evvâbin namazı', cadence: 'weekly', allowedUnits: ['completion'],
    defaultTarget: { unit: 'completion', amount: 1, frequencyPerWeek: 2 }, preferredPeriod: 'aksam', pauseInCycleMode: true,
    estimatedMinutes: 10, loadWeight: 1,
  },
  duha: {
    title: 'Duha namazı', cadence: 'weekly', allowedUnits: ['completion'],
    defaultTarget: { unit: 'completion', amount: 1, frequencyPerWeek: 2 }, preferredPeriod: 'sabah', pauseInCycleMode: true,
    estimatedMinutes: 10, loadWeight: 1,
  },
  teheccud: {
    title: 'Teheccüd namazı', cadence: 'weekly', allowedUnits: ['completion'],
    defaultTarget: { unit: 'completion', amount: 1, frequencyPerWeek: 1 }, preferredPeriod: 'sabah', pauseInCycleMode: true,
    estimatedMinutes: 15, loadWeight: 1.2,
  },
  kuran: {
    title: "Kur'an-ı Kerim okuma", cadence: 'daily', allowedUnits: ['pages', 'minutes'],
    defaultTarget: { unit: 'pages', amount: 2 }, preferredPeriod: 'esnek', pauseInCycleMode: true,
    estimatedMinutes: 8, loadWeight: 1.1,
  },
  ezber_tekrari: {
    title: 'Ezber tekrarı', cadence: 'weekly', allowedUnits: ['minutes', 'count'],
    defaultTarget: { unit: 'minutes', amount: 10, frequencyPerWeek: 3 }, preferredPeriod: 'esnek', pauseInCycleMode: true,
    estimatedMinutes: 10, loadWeight: 1,
  },
  tefsir: {
    title: 'Tefsir okuma', cadence: 'weekly', allowedUnits: ['pages', 'minutes'],
    defaultTarget: { unit: 'pages', amount: 3, frequencyPerWeek: 3 }, preferredPeriod: 'esnek', pauseInCycleMode: false,
    estimatedMinutes: 12, loadWeight: 1.05,
  },
  delail: {
    title: "Delâilü'l-Hayrât okuma", cadence: 'daily', allowedUnits: ['pages', 'minutes'],
    defaultTarget: { unit: 'pages', amount: 3 }, preferredPeriod: 'sabah', pauseInCycleMode: false,
    estimatedMinutes: 10, loadWeight: 1,
  },
  istigfar: {
    title: 'İstiğfar', cadence: 'daily', allowedUnits: ['count'],
    defaultTarget: { unit: 'count', amount: 100 }, preferredPeriod: 'esnek', pauseInCycleMode: false,
    estimatedMinutes: 6, loadWeight: 0.75,
  },
  vakia: {
    title: 'Günlük Vâkıa sûresi', cadence: 'daily', allowedUnits: ['completion'],
    defaultTarget: { unit: 'completion', amount: 1 }, preferredPeriod: 'aksam', pauseInCycleMode: true,
    estimatedMinutes: 12, loadWeight: 1,
  },
  mulk: {
    title: 'Yatmadan önce Mülk sûresi', cadence: 'daily', allowedUnits: ['completion'],
    defaultTarget: { unit: 'completion', amount: 1 }, preferredPeriod: 'aksam', pauseInCycleMode: true,
    estimatedMinutes: 8, loadWeight: 0.9,
  },
  kehf: {
    title: 'Cuma günü Kehf sûresi', cadence: 'fixed-weekdays', allowedUnits: ['completion'],
    defaultTarget: { unit: 'completion', amount: 1, weekdays: [5] }, preferredPeriod: 'sabah', pauseInCycleMode: true,
    estimatedMinutes: 25, loadWeight: 1.15,
  },
  kitap: {
    title: 'Kitap okuma', cadence: 'daily', allowedUnits: ['pages', 'minutes'],
    defaultTarget: { unit: 'pages', amount: 5 }, preferredPeriod: 'esnek', pauseInCycleMode: false,
    estimatedMinutes: 10, loadWeight: 0.8,
  },
  sohbet: {
    title: 'Sohbet', cadence: 'weekly', allowedUnits: ['minutes', 'completion'],
    defaultTarget: { unit: 'minutes', amount: 20, frequencyPerWeek: 1 }, preferredPeriod: 'esnek', pauseInCycleMode: false,
    estimatedMinutes: 20, loadWeight: 0.8,
  },
  egzersiz: {
    title: 'Egzersiz', cadence: 'weekly', allowedUnits: ['minutes'],
    defaultTarget: { unit: 'minutes', amount: 15, frequencyPerWeek: 3 }, preferredPeriod: 'esnek', pauseInCycleMode: false,
    estimatedMinutes: 15, loadWeight: 0.9,
  },
  su: {
    title: 'Su içme', cadence: 'daily', allowedUnits: ['glasses'],
    defaultTarget: { unit: 'glasses', amount: 8 }, preferredPeriod: 'esnek', pauseInCycleMode: false,
    estimatedMinutes: 1, loadWeight: 0.2,
  },
  erken_yatma: {
    title: 'Erken yatma', cadence: 'daily', allowedUnits: ['time'],
    defaultTarget: { unit: 'time', time: '23:00' }, preferredPeriod: 'aksam', pauseInCycleMode: false,
    estimatedMinutes: 1, loadWeight: 0.25,
  },
  pazartesi_persembe_orucu: {
    title: 'Pazartesi–Perşembe orucu', cadence: 'fixed-weekdays', allowedUnits: ['completion'],
    defaultTarget: { unit: 'completion', amount: 1, weekdays: [1, 4] }, preferredPeriod: 'esnek', pauseInCycleMode: true,
    estimatedMinutes: 30, loadWeight: 1.5,
  },
  eyyami_biyd_orucu: {
    title: 'Kamerî ayların 13, 14 ve 15. günleri orucu', cadence: 'hijri-days', allowedUnits: ['completion'],
    defaultTarget: { unit: 'completion', amount: 1 }, preferredPeriod: 'esnek', pauseInCycleMode: true,
    estimatedMinutes: 30, loadWeight: 1.5,
  },
} as const satisfies Record<string, ActivityDefinition>;

export type Goal = keyof typeof activityCatalog;

export const targetUnitLabels: Record<TargetUnit, string> = {
  completion: 'kez', count: 'adet', pages: 'sayfa', minutes: 'dk', glasses: 'bardak', prayers: 'vakit', time: '',
};
