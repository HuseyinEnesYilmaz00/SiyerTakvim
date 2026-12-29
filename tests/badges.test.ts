import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type Day } from '../lib/planner';
import { badgeStats, badgeProgress, badgeDefinitions, earnedBadges, newlyEarnedBadges, upcomingBadges } from '../lib/badges';
import { journeyRuns, missedBefore } from '../lib/streak';
import { dayEncouragement } from '../lib/encouragement';

const start = '2026-12-28';
/** x: hepsi tamam, /: yarısı tamam, .: boş geçti, m: mola günü, p: koruma modu, boşluk: planda yok. */
const plan = (pattern: string): Day[] => [...pattern].flatMap((mark, index) => {
  if (mark === ' ') return [];
  const date = addDays(start, index);
  const task = (id: string, done: boolean) => ({ id: `${date}-${id}`, goal: 'kitap' as const, minutes: 5, done, pauseInMode: true });
  return [{ date, budget: 10, period: 'esnek' as const, cyclePaused: mark === 'p',
    tasks: mark === 'm' ? [] : [task('a', mark === 'x' || mark === '/'), task('b', mark === 'x')] }];
});
const last = (pattern: string) => addDays(start, pattern.length - 1);
const runs = (pattern: string) => journeyRuns(plan(pattern), last(pattern));

test('tek görev zinciri sürdürür; mola ve koruma günleri kırmaz', () => {
  assert.deepEqual(runs('x/mpx'), { current: 3, longest: 3, comebacks: 0 });
  assert.equal(runs('xx.').current, 2, 'bugün bitmeden zincir kırılmaz');
  assert.equal(runs('xx.x').current, 1);
  assert.equal(runs('xx x').current, 1, 'planda olmayan gün zinciri keser');
});

test('zincir kopunca kazanılmış rozet kaybolmaz', () => {
  const ids = (pattern: string) => earnedBadges(plan(pattern), last(pattern)).map(badge => badge.id);
  assert.ok(ids('xxx').includes('three-streak'));
  assert.ok(ids('xxx..').includes('three-streak'));
});

test('geri dönüş rozeti yalnızca başlamış birinin uzun arasından sonra gelir', () => {
  assert.equal(runs('...x').comebacks, 0);
  assert.equal(runs('x..x').comebacks, 0);
  const before = plan('x....'), after = plan('x.../');
  assert.ok(newlyEarnedBadges(before, after, last('x....')).some(badge => badge.id === 'comeback'));
});

test('sıradaki rozet en yakın olandır ve ara vermeye teşvik etmez', () => {
  const stats = badgeStats(plan('xx'), last('xx'));
  const next = upcomingBadges(stats);
  assert.ok(next.every(badge => badge.category !== 'comeback' && badgeProgress(badge, stats).share < 1));
  assert.equal(new Set(next.map(badge => badge.stat)).size, next.length);
  assert.equal(badgeProgress(next[0], stats).share, Math.max(...next.map(badge => badgeProgress(badge, stats).share)));
  assert.equal(new Set(badgeDefinitions.map(badge => badge.id)).size, badgeDefinitions.length);
});

test('aradan sonraki ilk gün yumuşak karşılanır', () => {
  assert.equal(missedBefore(plan('x..x'), last('x..x')), 2);
  assert.equal(missedBefore(plan('...'), last('...')), 0);
  assert.match(dayEncouragement({ done: 0, total: 3, streak: 0, missed: 2 }), /Ara vermek/);
  assert.match(dayEncouragement({ done: 2, total: 3, streak: 1, missed: 0 }), /Son bir adım/);
});
