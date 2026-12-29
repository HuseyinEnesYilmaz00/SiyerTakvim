import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { CONSENT_VERSION } from '../lib/consent';
import { POST } from '../app/api/plan-strategy/route';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://supabase.test';
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
process.env.GEMINI_API_KEY = 'test';
process.env.GEMINI_MODEL = 'test';

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } });

/** Ağa çıkmadan uç noktayı çalıştırır; Gemini'ye giden istekleri döndürür. */
async function ask(slot: () => Response, patch: object = {}, consent = () => json([{ kind: 'ai', version: CONSENT_VERSION, granted: true }])) {
  const sent: string[] = [];
  const claims: (string | null)[] = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes('/auth/v1/user')) return json({ id: 'u', aud: 'authenticated' });
    if (url.includes('/rest/v1/consents')) return consent();
    if (url.includes('/rpc/claim_ai_plan_slot')) {
      claims.push(new Headers(init?.headers).get('authorization'));
      return slot();
    }
    if (url.includes('generativelanguage')) {
      sent.push(String(init?.body));
      return json({ output_text: JSON.stringify({
        summary: 'Özet', activities: [{ id: 'kuran', priority: 50, startingPercent: 0.5, weeklyIncreasePercent: 0.1 }],
      }) });
    }
    throw new Error(`Beklenmeyen istek: ${url}`);
  };
  const response = await POST(new Request('http://app.test/api/plan-strategy', {
    method: 'POST', headers: { authorization: 'Bearer user-token' },
    body: JSON.stringify({ profile: { role: 'ogrenci', period: 'esnek', goals: ['kuran'], ...patch } }),
  }));
  return { status: response.status, result: await response.json(), sent, claims };
}

test('hak varken öneri Gemini’den gelir ve hak kullanıcının kendi oturumuyla düşülür', async () => {
  const { result, sent, claims } = await ask(() => json(true));
  assert.equal(sent.length, 1);
  assert.equal(result.usedAi, true);
  assert.deepEqual(claims, ['Bearer user-token']);
});

test('hak dolunca veya sayılamayınca Gemini’ye gidilmez, yerleşik planlayıcı devreye girer', async () => {
  const full = await ask(() => json(false));
  assert.equal(full.status, 200);
  assert.equal(full.sent.length, 0);
  assert.equal(full.result.limited, true);
  assert.equal(full.result.strategy.source, 'rules');
  const broken = await ask(() => json({ message: 'yok' }, 404));
  assert.equal(broken.sent.length, 0);
  assert.equal(broken.result.limited, false);
  assert.equal(broken.result.strategy.source, 'rules');
});

test('tarih ve saat alanlarına uzun metin konarak istek şişirilemez', async () => {
  const long = 'x'.repeat(5000);
  const { sent } = await ask(() => json(true), {
    finalsStart: long, finalsEnd: long, termEnd: '2027-01-22', sleepTime: long, wakeTime: '07:00', examDates: [long, '2027-01-10'],
    busyDays: Array.from({ length: 5000 }, () => 1),
  });
  assert.ok(!sent[0].includes('xxxx'));
  assert.ok(sent[0].length < 10_000, String(sent[0].length));
  for (const kept of ['2027-01-22', '07:00', '2027-01-10']) assert.ok(sent[0].includes(kept), kept);
});

test('rıza yoksa, okunamıyorsa veya kullanıcı lise öğrencisiyse Gemini’ye gidilmez ve hak düşülmez', async () => {
  const refused = [{ kind: 'ai', version: CONSENT_VERSION, granted: false }, { kind: 'ai', version: CONSENT_VERSION, granted: true }];
  for (const answer of [
    await ask(() => json(true), {}, () => json([])),
    await ask(() => json(true), {}, () => json(refused)),
    await ask(() => json(true), {}, () => json({ message: 'yok' }, 404)),
    await ask(() => json(true), { education: 'lise' }),
  ]) {
    assert.equal(answer.sent.length, 0);
    assert.equal(answer.claims.length, 0);
    assert.equal(answer.result.strategy.source, 'rules');
  }
});
