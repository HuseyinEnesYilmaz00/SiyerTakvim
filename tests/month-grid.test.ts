import test from 'node:test';
import assert from 'node:assert/strict';
import { hijriSpan, monthGrid, monthOf, shiftMonth } from '../lib/month-grid';
import { marksFor } from '../lib/public-holidays';

test('ay geçişleri yıl sınırını aşar', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2027-01', -1), '2026-12');
  assert.equal(shiftMonth('2026-12', 14), '2028-02');
});

test('ay ızgarası pazartesi başlar, tam haftalardan oluşur ve ayın her gününü bir kez içerir', () => {
  for (let i = 0; i < 36; i += 1) {
    const month = shiftMonth('2026-01', i);
    const grid = monthGrid(month);
    const [year, index] = month.split('-').map(Number);
    assert.equal(grid.length % 7, 0);
    assert.equal(new Date(`${grid[0]}T12:00:00Z`).getUTCDay(), 1);
    assert.equal(new Set(grid).size, grid.length);
    assert.equal(grid.filter((key) => monthOf(key) === month).length, new Date(Date.UTC(year, index, 0)).getUTCDate());
  }
});

test('resmî tatil ve dinî günler aynı takvimde görünür', () => {
  assert.deepEqual(marksFor('2027-10-29'), [{ title: 'Cumhuriyet Bayramı', kind: 'resmi' }]);
  assert.deepEqual(marksFor('2027-02-08'), [{ title: 'Ramazan Başlangıcı', kind: 'dini' }]);
  assert.deepEqual(marksFor('2027-02-20'), []);
});

test('miladi aya denk gelen Hicrî aylar yazılır', () => {
  assert.equal(hijriSpan('2027-02'), 'Şaban – Ramazan 1448');
});
