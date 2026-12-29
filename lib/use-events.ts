'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { eventColumns, fromRow, toRow, type CalendarEvent, type EventDraft, type EventRow } from './events';
import { addDays, dateKey } from './hijri';
import { monthGrid, monthOf } from './month-grid';
import { PLAN_DAYS } from './planner';
import { supabase } from './supabase';

type GoogleResult = {
  configured: boolean; connected: boolean; email?: string; expired?: boolean; partial?: boolean; events: CalendarEvent[];
};
export type GoogleLink = {
  state: 'loading' | 'unavailable' | 'off' | 'expired' | 'on' | 'error';
  email?: string;
  partial?: boolean;
};

const refreshMs = 5 * 60_000;
/** Planın uzandığı aylar; Google etkinliklerinin planda dolu sayılması için okunur. */
const planMonths = () => [...new Set([0, 28, PLAN_DAYS].map((days) => monthOf(addDays(dateKey(new Date()), days))))];

async function google<T>(path: string, method = 'GET'): Promise<T> {
  const { data } = await supabase!.auth.getSession();
  if (!data.session) throw new Error('Oturum sona ermiş. Tekrar giriş yapmalısın.');
  const response = await fetch(`/api/google-calendar/${path}`, {
    method, headers: { Authorization: `Bearer ${data.session.access_token}` },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Google Takvim’e ulaşılamadı.');
  return result as T;
}

async function readOwnEvents() {
  const found: CalendarEvent[] = [];
  // Supabase bir sorguda en fazla 1000 satır döndürür.
  for (;;) {
    const { data, error } = await supabase!.from('events').select(eventColumns)
      .order('start_date').order('id').range(found.length, found.length + 999);
    if (error) throw error;
    found.push(...(data as EventRow[]).map(fromRow));
    if (data.length < 1000) return found;
  }
}

/** Kullanıcının kendi etkinlikleri ile Google Takvim'den okunanlar. */
export function useEvents(userId: string) {
  const [own, setOwn] = useState<CalendarEvent[]>([]);
  const [ownFailed, setOwnFailed] = useState(false);
  const [ownLoaded, setOwnLoaded] = useState(false);
  const [byMonth, setByMonth] = useState<Record<string, CalendarEvent[]>>({});
  const [link, setLink] = useState<GoogleLink>({ state: 'loading' });
  const month = useRef(monthOf(dateKey(new Date())));
  const loadedAt = useRef(new Map<string, number>());
  // Bağlantı değişince yoldaki eski yanıtlar yok sayılır.
  const generation = useRef(0);

  const loadOwn = useCallback(async () => {
    try {
      setOwn(await readOwnEvents());
      setOwnFailed(false);
      setOwnLoaded(true);
    } catch { setOwnFailed(true); }
  }, []);

  const loadGoogle = useCallback(async (target: string, force = false) => {
    if (!force && Date.now() - (loadedAt.current.get(target) ?? 0) < refreshMs) return;
    loadedAt.current.set(target, Date.now());
    const started = generation.current;
    const grid = monthGrid(target);
    try {
      const result = await google<GoogleResult>(`events?from=${grid[0]}&to=${grid.at(-1)}`);
      if (started !== generation.current) return;
      if (result.connected) {
        setByMonth((previous) => ({ ...previous, [target]: result.events }));
        setLink({ state: 'on', email: result.email, partial: result.partial });
      } else {
        setByMonth({});
        setLink((previous) => ({
          state: !result.configured ? 'unavailable' : result.expired || previous.state === 'expired' ? 'expired' : 'off',
        }));
      }
    } catch {
      if (started !== generation.current) return;
      loadedAt.current.delete(target);
      setLink((previous) => ({ ...previous, state: 'error' }));
    }
  }, []);

  /** Takvimde açılan ayın etkinliklerini getirir. */
  const showMonth = useCallback((target: string) => {
    month.current = target;
    void loadGoogle(target);
  }, [loadGoogle]);

  useEffect(() => {
    void loadOwn();
    void loadGoogle(month.current);
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      void loadOwn();
      void loadGoogle(month.current);
    };
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(refresh, refreshMs);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.clearInterval(timer);
    };
  }, [userId, loadOwn, loadGoogle]);

  const connected = link.state === 'on';
  useEffect(() => {
    if (!connected) return;
    const load = () => {
      if (document.visibilityState === 'visible') planMonths().forEach((target) => void loadGoogle(target));
    };
    load();
    document.addEventListener('visibilitychange', load);
    return () => document.removeEventListener('visibilitychange', load);
  }, [connected, loadGoogle]);

  // Google izin ekranından dönüşte sonucu bir kez bildirir.
  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get('google');
    if (!result) return;
    url.searchParams.delete('google');
    window.history.replaceState(null, '', url);
    if (result === 'bagli') toast.success('Google Takvim bağlandı. Etkinliklerin takvimde görünecek.');
    else if (result === 'vazgecildi') toast.error('Google Takvim izni verilmediği için bağlantı kurulmadı.');
    else toast.error('Google Takvim bağlanamadı. Tekrar dene.');
  }, []);

  async function save(draft: EventDraft, id?: string) {
    const table = supabase!.from('events');
    const { data, error } = await (id ? table.update(toRow(draft)).eq('id', id) : table.insert(toRow(draft)))
      .select(eventColumns).single();
    if (error) throw error;
    const saved = fromRow(data as EventRow);
    setOwn((previous) => [...previous.filter((event) => event.id !== saved.id), saved]);
  }

  async function remove(id: string) {
    const { error } = await supabase!.from('events').delete().eq('id', id);
    if (error) throw error;
    setOwn((previous) => previous.filter((event) => event.id !== id));
  }

  async function connect() {
    const { url } = await google<{ url: string }>('connect', 'POST');
    window.location.assign(url);
  }

  async function disconnect() {
    await google('events', 'DELETE');
    generation.current += 1;
    loadedAt.current.clear();
    setByMonth({});
    setLink({ state: 'off' });
  }

  // Ay ızgaraları birbirine taştığı için aynı etkinlik iki ayda da gelebilir.
  const events = useMemo(() => [
    ...own, ...new Map(Object.values(byMonth).flat().map((event) => [event.id, event])).values(),
  ], [own, byMonth]);
  return {
    events, ownFailed, settled: ownLoaded || ownFailed, link, showMonth, save, remove, connect, disconnect,
    retry: () => { void loadOwn(); void loadGoogle(month.current, true); },
  };
}
