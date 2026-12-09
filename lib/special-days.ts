export type SpecialDay = {
  title: string;
  kind: 'kandil' | 'baslangic' | 'bayram' | 'arefe';
};

// 1448 hicri yılı Üç Aylar dönemi dini günleri.
export const specialDays: Record<string, SpecialDay> = {
  '2026-12-10': { title: 'Üç Ayların Başlangıcı · Regaib Kandili', kind: 'kandil' },
  '2027-01-04': { title: 'Miraç Kandili', kind: 'kandil' },
  '2027-01-22': { title: 'Berat Kandili', kind: 'kandil' },
  '2027-02-08': { title: 'Ramazan Başlangıcı', kind: 'baslangic' },
  '2027-03-05': { title: 'Kadir Gecesi', kind: 'kandil' },
  '2027-03-08': { title: 'Arefe Günü', kind: 'arefe' },
  '2027-03-09': { title: 'Ramazan Bayramı 1. Gün', kind: 'bayram' },
  '2027-03-10': { title: 'Ramazan Bayramı 2. Gün', kind: 'bayram' },
  '2027-03-11': { title: 'Ramazan Bayramı 3. Gün', kind: 'bayram' },
};

export const specialDayFor = (date: string) => specialDays[date];
