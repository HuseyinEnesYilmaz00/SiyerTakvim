import Script from 'next/script';
import type { Metadata, Viewport } from 'next';
import { Toaster } from 'sonner';
import { ThemeChrome } from './components/theme-chrome';
import { PwaInstall } from './components/pwa-install';
import { RamadanEffects } from './components/ramadan-effects';
import './globals.css';

export const metadata: Metadata = {
  title: 'Siyer Takvim',
  applicationName: 'Siyer Takvim',
  manifest: '/manifest.webmanifest',
  description: 'Üç Aylar için kişisel manevi gelişim planı',
  icons: { icon: '/siyer-takvim-icon-192.png', apple: '/siyer-takvim-icon-192.png' },
  appleWebApp: { capable: true, title: 'Siyer Takvim', statusBarStyle: 'default' },
};
export const viewport: Viewport = { themeColor: [
  { media: '(prefers-color-scheme: light)', color: '#edf5fb' },
  { media: '(prefers-color-scheme: dark)', color: '#101b25' },
] };

const themeBoot = `(function(){try{var s=localStorage.getItem('siyer-color-mode');var d=s||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.colorMode=d;document.documentElement.style.colorScheme=d}catch(e){}})()`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="tr" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeBoot }} /></head><body suppressHydrationWarning>
      <ThemeChrome /><RamadanEffects /><div className="app-content">{children}</div><PwaInstall />
      <Toaster richColors position="top-center" />
      {process.env.NODE_ENV === 'development' && (
        <Script src="/_vibedit/overlay.js" strategy="beforeInteractive" />
      )}
      </body></html>;
}
