'use client';

import { ExternalLink } from 'lucide-react';
import { timeLabel, type CalendarEvent } from '@/lib/events';

export const eventColor = (event: CalendarEvent) => event.color ?? 'var(--mark-event)';

/** Bir günün etkinlikleri. Kendi etkinliğin düzenlemeye, Google'dan gelen Google Takvim'e açılır. */
export function EventList({ events, date, onEdit }: {
  events: CalendarEvent[]; date: string; onEdit: (event: CalendarEvent) => void;
}) {
  const row = 'w-full py-2 flex items-start gap-3 text-left rounded-lg cursor-pointer';
  return (
    <ul>
      {events.map((event) => {
        const content = <>
          <span className="mt-2 size-2 shrink-0 rounded-full" style={{ backgroundColor: eventColor(event) }} />
          <span className="min-w-0 flex-1">
            <span className="block text-base leading-snug text-foreground break-words">{event.title}</span>
            <span className="block text-[13px] text-muted-foreground">
              {timeLabel(event, date)}{event.source === 'google' && event.calendar ? ` · ${event.calendar}` : ''}
            </span>
            {event.note && <span className="block mt-0.5 text-sm text-muted-foreground whitespace-pre-wrap break-words">{event.note}</span>}
          </span>
        </>;
        return (
          <li key={event.id}>
            {event.source === 'own'
              ? <button type="button" onClick={() => onEdit(event)} className={row}>{content}</button>
              : <a href={event.link} target="_blank" rel="noreferrer" className={row}>
                  {content}<ExternalLink aria-label="Google Takvim’de aç" className="mt-1 size-4 shrink-0 text-muted-foreground" />
                </a>}
          </li>
        );
      })}
    </ul>
  );
}
