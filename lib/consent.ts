import type { SupabaseClient } from '@supabase/supabase-js';

/** Aydınlatma veya rıza metninin anlamı değişince artır; herkese yeniden sorulur. */
export const CONSENT_VERSION = '2026-12-29';

export type ConsentKind = 'notice' | 'special' | 'ai';
export type ConsentRow = { kind: ConsentKind; version: string; granted: boolean };
/** Kayıt sırasında hesap bilgisinde taşınır; oturum açılınca tabloya yazılır. */
export type SignupConsent = { version: string; ai: boolean };

/** Satırlar yeniden eskiye sıralı gelir; her türün yalnızca en yenisi geçerlidir. */
export function consentState(rows: ConsentRow[]) {
  const holds = (kind: ConsentKind) => {
    const latest = rows.find((row) => row.kind === kind);
    return Boolean(latest?.granted && latest.version === CONSENT_VERSION);
  };
  return { required: holds('notice') && holds('special'), ai: holds('ai') };
}

export function signupConsent(metadata: Record<string, unknown> | undefined): SignupConsent | null {
  const value = metadata?.consent as Partial<SignupConsent> | null | undefined;
  return value?.version === CONSENT_VERSION ? { version: value.version, ai: value.ai === true } : null;
}

export async function readConsents(client: SupabaseClient): Promise<ConsentRow[]> {
  const { data, error } = await client.from('consents').select('kind, version, granted')
    .order('id', { ascending: false }).limit(50);
  if (error) throw error;
  return data as ConsentRow[];
}

export async function writeConsents(client: SupabaseClient, answers: Partial<Record<ConsentKind, boolean>>) {
  const { error } = await client.from('consents').insert(
    Object.entries(answers).map(([kind, granted]) => ({ kind, granted, version: CONSENT_VERSION })));
  if (error) throw error;
}
