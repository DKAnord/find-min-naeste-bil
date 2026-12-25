import { useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';

export interface UndoToastProps {
  messageDa: string | null;
  onUndo: () => void;
  onDismiss: () => void;
  durationMs?: number;
}

export function UndoToast({
  messageDa,
  onUndo,
  onDismiss,
  durationMs = 8000,
}: UndoToastProps) {
  const [paused, setPaused] = useState(false);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    setPaused(false);
  }, [messageDa]);

  useEffect(() => {
    if (!messageDa || paused) return;
    const timer = window.setTimeout(() => {
      onDismissRef.current();
    }, durationMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [messageDa, paused, durationMs]);

  if (!messageDa) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 lg:bottom-6"
    >
      <div className="flex items-center justify-between gap-3 rounded-[14px] border border-white/15 bg-[#0B0F14]/95 px-4 py-3 text-white shadow-[0_16px_40px_rgba(11,15,20,0.35)] backdrop-blur-md">
        <p className="min-w-0 text-xs sm:text-[13px] font-medium leading-snug text-slate-100">
          {messageDa}
        </p>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] bg-[#10B981] px-3 text-xs font-bold text-[#052E16] hover:bg-[#34D399] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span>Fortryd</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Luk besked"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
}
