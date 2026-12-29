/**
 * Ortak yüzey dili: içerik kutuya alınmaz, doğrudan zeminde durur.
 * Sayfa başlıkları gökyüzünde (components/sky.tsx) yer alır.
 * Yalnızca sayfanın üstünde yüzen öğeler (dock, pencere) yüzey rengi taşır.
 */
export const glass = {
  card: "relative",
  cardHead: "flex items-end justify-between gap-3 pb-4",
  title: "text-2xl font-semibold tracking-tight text-foreground",
  btnPrimary: "rounded-full text-sm font-medium bg-primary text-primary-foreground transition duration-200 hover:opacity-90 active:scale-[.98] disabled:opacity-50 disabled:active:scale-100 cursor-pointer disabled:cursor-default",
  btnSecondary: "rounded-full text-sm font-medium text-secondary-foreground bg-primary/10 transition duration-200 hover:bg-primary/16 active:scale-[.98] disabled:opacity-50 cursor-pointer disabled:cursor-default",
  btnQuiet: "rounded-full text-sm font-medium text-primary transition duration-200 hover:bg-primary/10 disabled:opacity-40 cursor-pointer disabled:cursor-default",
  input: "field-line",
  notice: "flex items-start gap-2 text-sm text-destructive",
  overlay: "fixed inset-0 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-[60] p-4 animate-overlay",
  modal: "bg-card rounded-3xl shadow-2xl w-full max-w-sm p-6 animate-modal",
} as const;

export const gecisProps = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.18, ease: [0.32, 0.72, 0, 1] as const },
};
