import type { ReactNode } from 'react';

/** Sayfa başlığında miladi tarih ve hemen yanında hicri karşılığı. */
export function DualDate({ main, mainNote, hijri, hijriNote }: {
  main: string;
  mainNote: string;
  hijri: string;
  hijriNote: ReactNode;
}) {
  return (
    <h1 className="flex items-stretch gap-4 sm:gap-7 text-foreground">
      <span className="shrink-0">
        <span className="block text-[2.375rem] sm:text-6xl font-semibold leading-none tracking-tight">{main}</span>
        <span className="mt-2 block text-base sm:text-xl leading-6 font-normal text-muted-foreground">{mainNote}</span>
      </span>
      <span className="min-w-0 flex flex-col justify-end border-l border-foreground/20 pl-4 sm:pl-7">
        <span className="sr-only">Hicri: </span>
        <span className="block text-[1.375rem] sm:text-[2.75rem] font-medium leading-[1.1] tracking-tight text-[var(--gold-text)]">{hijri}</span>
        <span className="mt-2 flex items-center gap-1.5 text-base sm:text-xl leading-6 font-normal text-muted-foreground">{hijriNote}</span>
      </span>
    </h1>
  );
}
