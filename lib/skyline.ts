/** Sayfa başlarındaki silüet tercihi. Yalnızca bu cihazda saklanır. */
export const skylines = [
  { id: 'istanbul', title: 'İstanbul' },
  { id: 'medine', title: 'Medine' },
  { id: 'aksa', title: 'Mescid-i Aksa' },
  { id: 'yok', title: 'Silüetsiz' },
] as const;

export type Skyline = (typeof skylines)[number]['id'];
export const skylineKey = 'siyer-skyline';
export const defaultSkyline: Skyline = 'istanbul';

/** Kaydedilen değer bozuksa varsayılana döner. layout.tsx içindeki ilk boyama betiği de bunu kullanır. */
export const skylineBoot = `var k='${defaultSkyline}';try{var v=localStorage.getItem('${skylineKey}');if(${JSON.stringify(skylines.map(({ id }) => id))}.indexOf(v)>-1)k=v}catch(e){}document.documentElement.dataset.skyline=k;`;
