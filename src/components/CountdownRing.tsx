import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EVENT_META } from '../data/defaults';
import { EventType } from '../types/emergency';

interface CountdownRingProps {
  eventType: EventType;
  onConfirm: () => void;
  onCancel: () => void;
}

const DURATION_MS = 3000;

export function CountdownRing({ eventType, onConfirm, onCancel }: CountdownRingProps) {
  const [remainingMs, setRemainingMs] = useState(DURATION_MS);
  const meta = EVENT_META[eventType];

  useEffect(() => {
    const start = performance.now();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.([80, 40, 80]);
    }

    const interval = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const left = Math.max(0, DURATION_MS - elapsed);
      setRemainingMs(left);
      if (left <= 0) {
        window.clearInterval(interval);
        onConfirm();
      }
    }, 30);

    return () => window.clearInterval(interval);
  }, [onConfirm]);

  const secondsLeft = Math.max(1, Math.ceil(remainingMs / 1000));
  const progress = remainingMs / DURATION_MS;
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Sending ${meta.label} alert in ${secondsLeft} seconds. Tap to cancel.`}
      onClick={onCancel}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-zinc-950/95 px-6 text-center backdrop-blur-md cursor-pointer select-none"
    >
      <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 px-4 py-1.5 text-sm font-semibold uppercase tracking-wider text-zinc-200">
        {meta.label}
      </div>

      <div className="relative flex h-52 w-52 items-center justify-center">
        <svg className="h-52 w-52 -rotate-90 transform" viewBox="0 0 200 200">
          <circle
            cx="100"
            cy="100"
            r={radius}
            stroke="#27272a"
            strokeWidth="12"
            fill="transparent"
          />
          <circle
            cx="100"
            cy="100"
            r={radius}
            stroke={meta.ringColor}
            strokeWidth="12"
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-6xl font-black tabular-nums text-white">{secondsLeft}s</span>
          <span className="mt-1 text-xs font-semibold uppercase tracking-widest text-zinc-400">
            Activating
          </span>
        </div>
      </div>

      <p className="mt-6 text-xl font-bold text-white">
        Sending in {secondsLeft}s... Tap to Cancel
      </p>
      <p className="mt-2 max-w-xs text-sm text-zinc-400">
        Tap anywhere on screen to abort before SOS is broadcast.
      </p>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onCancel();
        }}
        className="mt-8 inline-flex items-center gap-2 rounded-2xl border-2 border-zinc-600 bg-zinc-900 px-8 py-4 text-lg font-bold text-white shadow-lg transition hover:bg-zinc-800 active:scale-95"
      >
        <X className="h-6 w-6 text-red-400" />
        Cancel SOS
      </button>
    </div>
  );
}

