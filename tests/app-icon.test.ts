import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { badgeCounts } from '../lib/app-badge';
import { shortcutFrom, shortcuts } from '../lib/shortcuts';
import type { Day, Task } from '../lib/planner';

const task = (goal: Task['goal'], done = false): Task => ({ id: goal, goal, minutes: 10, done });
const day = (date: string, tasks: Task[], cyclePaused = false): Day => ({ date, budget: 30, period: 'esnek', tasks, cyclePaused });

test('simgedeki sayı bugünden başlar ve yalnızca kalan görevleri sayar', () => {
  assert.deepEqual(badgeCounts([
    day('2026-12-28', [task('kitap')]),
    day('2026-12-29', [task('kitap', true), task('kuran'), task('farz_namaz')]),
    day('2026-12-30', [task('kitap')]),
  ], '2026-12-29'), { '2026-12-29': 2, '2026-12-30': 1 });
});

test('Seri Koruma Modu’nda duraklatılan görevler sayılmaz', () => {
  assert.deepEqual(badgeCounts([day('2026-12-29', [task('kuran'), task('kitap')], true)], '2026-12-29'), { '2026-12-29': 1 });
});

test('manifestteki her kısayol uygulamada tanınır ve simgesi vardır', () => {
  const file = (path: string) => new URL(`../public${path}`, import.meta.url);
  const manifest = JSON.parse(readFileSync(file('/manifest.webmanifest'), 'utf8')) as {
    shortcuts: { url: string; icons: { src: string }[] }[];
  };
  assert.deepEqual(manifest.shortcuts.map(({ url }) => shortcutFrom(url.slice(1))), [...shortcuts]);
  manifest.shortcuts.forEach(({ icons }) => assert.ok(existsSync(file(icons[0].src))));
  assert.equal(shortcutFrom('?ac=baska'), undefined);
});
