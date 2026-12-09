export const glass = {
  card: "bg-card/95 backdrop-blur-xl rounded-2xl border border-border shadow-[0_4px_24px_-8px_rgba(0,0,0,0.08)] overflow-hidden",
  cardHead: "flex items-center justify-between px-5 py-3.5 border-b border-border",
  btnPrimary: "rounded-xl text-sm font-medium bg-primary text-primary-foreground shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_4px_14px_-4px_rgba(0,0,0,0.25)] transition-all duration-200 hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:active:scale-100 disabled:hover:brightness-100 cursor-pointer",
  btnSecondary: "rounded-xl text-sm font-medium text-secondary-foreground bg-secondary hover:brightness-95 border border-border shadow-sm transition-all duration-200 active:scale-95 disabled:opacity-50 cursor-pointer",
  input: "w-full border border-border bg-card rounded-xl px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 transition",
  overlay: "fixed inset-0 bg-black/30 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-overlay",
  modal: "bg-card rounded-2xl border border-border shadow-2xl w-full max-w-sm p-6 animate-modal",
} as const;

export const gecisProps = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.18, ease: [0.32, 0.72, 0, 1] as const },
};
