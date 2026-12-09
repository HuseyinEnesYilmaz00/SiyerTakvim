'use client';

import { motion } from 'framer-motion';
import { gecisProps } from '@/lib/glass';

export function BrandVideo({ className = '' }: { className?: string }) {
  return (
    <div className={`brand-video ${className}`} aria-label="Siyer Takvim">
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        onLoadedMetadata={(event) => { event.currentTarget.playbackRate = 1.35; }}
      >
        <source src="/intro-loader.webm" type="video/webm" />
      </video>
      <img src="/siyer-takvim-logo.svg" alt="Siyer Takvim" />
    </div>
  );
}

export function LoadingVideo({ message = 'Yolculuğun hazırlanıyor…' }: { message?: string }) {
  return (
    <motion.section
      {...gecisProps}
      className="min-h-[60svh] flex flex-col items-center justify-center text-center gap-3 px-4"
      role="status"
      aria-live="polite"
    >
      <BrandVideo className="brand-video-loading" />
      <p className="text-sm font-medium text-muted-foreground">{message}</p>
    </motion.section>
  );
}
