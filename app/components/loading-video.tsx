'use client';

import { motion } from 'framer-motion';
import { Sky } from './sky';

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
      initial={false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[55] [&>.sky]:!m-0 [&>.sky]:h-full"
      role="status"
      aria-live="polite"
    >
      <Sky className="h-full flex flex-col items-center justify-center text-center gap-4">
        <BrandVideo className="brand-video-loading" />
        <p className="text-base">{message}</p>
      </Sky>
    </motion.section>
  );
}
