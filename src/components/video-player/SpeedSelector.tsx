import { useState, useRef, useEffect } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SpeedSelectorProps {
  speed: number;
  onSpeedChange: (speed: number) => void;
}

const SPEEDS = [0.5, 1, 1.25, 1.5, 2];

export function SpeedSelector({ speed, onSpeedChange }: SpeedSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSpeedSelect = (s: number) => {
    onSpeedChange(s);
    setIsOpen(false);
  };

  const formatSpeed = (s: number) => (s === 1 ? '1x' : `${s}x`);

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "player-control-btn gap-1 px-3 min-w-[60px]",
          isOpen && "bg-white/10"
        )}
        aria-label="Playback speed"
        aria-expanded={isOpen}
      >
        <span className="text-xs font-medium">{formatSpeed(speed)}</span>
      </button>

      {isOpen && (
        <div
          className="absolute bottom-full right-0 mb-2 py-2 min-w-[120px] rounded-lg
                     bg-black/95 backdrop-blur-sm border border-white/10 shadow-xl
                     animate-scale-in origin-bottom-right"
        >
          <div className="px-3 py-1.5 text-xs font-medium text-white/50 uppercase tracking-wide">
            Speed
          </div>

          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => handleSpeedSelect(s)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 text-sm",
                "text-white/90 hover:bg-white/10 transition-colors",
                speed === s && "text-primary"
              )}
            >
              <span className="font-medium">{formatSpeed(s)}</span>
              {speed === s && <Check className="w-4 h-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
