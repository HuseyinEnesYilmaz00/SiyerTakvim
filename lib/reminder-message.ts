// Metinler yılın her günü geçerlidir; özel günler takvimden gelir.
const everyday = [
  'Bugünkü görevlerini işaretle ve gününe kısa bir not bırak.',
  'Günün nasıl geçti? Yaptıklarını işaretlemek bir dakikanı alır.',
  'Az da olsa devam eden kıymetlidir. Bugünkü adımını işaretle.',
  'Bugünü kapatmadan planına bir göz at.',
  'Ara verdiysen sorun değil. Bugün tek bir görevle yeniden başlayabilirsin.',
];

/** Profildeki sınav bilgileri; veritabanından geldiği gibi, doğrulanmamış olabilir. */
export type ExamInfo = { role?: unknown; finalsStart?: unknown; examDates?: unknown };

/** Akşam hatırlatmasında yarınki, sabah erken gelende bugünkü sınav için dua ve moral. */
export function examMessage(exams: ExamInfo | undefined, today: string, tomorrow: string, hour: number) {
  if (exams?.role !== 'ogrenci' && exams?.role !== 'ikisi') return null;
  const dates = Array.isArray(exams.examDates) ? exams.examDates : [];
  if (hour < 9 && (dates.includes(today) || exams.finalsStart === today)) return {
    title: exams.finalsStart === today ? 'Finallerin bugün başlıyor' : 'Bugün sınavın var',
    body: 'Besmeleyle başla, sükûnetle ilerle. Allah zihnine açıklık, kalbine ferahlık versin.',
  };
  if (exams.finalsStart === tomorrow) return {
    title: 'Finallerin yarın başlıyor',
    body: 'Rabbim yolunu kolaylaştırsın, ilmini bereketlendirsin, emeğini hayırla neticelendirsin.',
  };
  if (dates.includes(tomorrow)) return {
    title: 'Yarın sınavın var',
    body: 'Emeğin zayi olmaz, gönlün ferah olsun. Allah zihnine açıklık, kalemine kuvvet versin.',
  };
  return null;
}

export function reminderMessage(date: string, todayTitle?: string, tomorrowTitle?: string, personal?: { title: string; body: string } | null) {
  if (personal) {
    const special = todayTitle ? ` Bugün: ${todayTitle}.` : tomorrowTitle ? ` Yarın: ${tomorrowTitle}.` : '';
    return { title: personal.title, body: personal.body + special, url: '/' };
  }
  if (todayTitle) return { title: todayTitle, body: 'Bugünün planına göz at ve günün izini bırak.', url: '/' };
  if (tomorrowTitle) return { title: `Yarın: ${tomorrowTitle}`, body: 'Bugünkü görevlerini işaretle, yarına hazırlan.', url: '/' };
  const dayNumber = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  return { title: 'Siyer Takvim', body: everyday[dayNumber % everyday.length], url: '/' };
}
