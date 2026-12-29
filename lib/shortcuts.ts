/** Simgeye basılı tutunca çıkan kısayollar; adresleri public/manifest.webmanifest içindedir. */
export const shortcuts = ['bugun', 'takvim', 'etkinlik'] as const;
export type Shortcut = typeof shortcuts[number];

export const shortcutFrom = (search: string): Shortcut | undefined => {
  const value = new URLSearchParams(search).get('ac');
  return shortcuts.find((shortcut) => shortcut === value);
};

/** Kısayolu bir kez okur ve adresten siler; sayfa yenilenince yeniden açılmaz. */
export function takeShortcut() {
  const shortcut = shortcutFrom(window.location.search);
  if (shortcut) {
    const url = new URL(window.location.href);
    url.searchParams.delete('ac');
    window.history.replaceState(null, '', url);
  }
  return shortcut;
}
