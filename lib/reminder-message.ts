// Metinler yılın her günü geçerlidir; özel günler takvimden gelir.
const everyday = [
  'Bugünkü görevlerini işaretle ve gününe kısa bir not bırak.',
  'Günün nasıl geçti? Yaptıklarını işaretlemek bir dakikanı alır.',
  'Az da olsa devam eden kıymetlidir. Bugünkü adımını işaretle.',
  'Bugünü kapatmadan planına bir göz at.',
  'Ara verdiysen sorun değil. Bugün tek bir görevle yeniden başlayabilirsin.',
];

export function reminderMessage(date: string, todayTitle?: string, tomorrowTitle?: string) {
  if (todayTitle) return { title: todayTitle, body: 'Bugünün planına göz at ve günün izini bırak.', url: '/' };
  if (tomorrowTitle) return { title: `Yarın: ${tomorrowTitle}`, body: 'Bugünkü görevlerini işaretle, yarına hazırlan.', url: '/' };
  const dayNumber = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  return { title: 'Siyer Takvim', body: everyday[dayNumber % everyday.length], url: '/' };
}
