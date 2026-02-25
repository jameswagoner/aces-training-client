import { useState, useRef, useEffect } from 'react';
import { Settings, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QualitySelectorProps {
  quality: string;
  qualities: string[];
  onQualityChange: (quality: string) => void;
}

export function QualitySelector({ quality, qualities, onQualityChange }: QualitySelectorProps) {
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

  const handleQualitySelect = (q: string) => {
    onQualityChange(q);
    setIsOpen(false);
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "player-control-btn gap-1.5 px-4 min-w-[80px]",
          isOpen && "bg-white/10"
        )}
        aria-label="Quality settings"
        aria-expanded={isOpen}
      >
        <Settings className={cn("w-5 h-5 transition-transform duration-300", isOpen && "rotate-90")} />
        <span className="text-xs font-medium">{quality}</span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className="absolute bottom-full right-0 mb-2 py-2 min-w-[140px] rounded-lg 
                     bg-black/95 backdrop-blur-sm border border-white/10 shadow-xl
                     animate-scale-in origin-bottom-right"
        >
          <div className="px-3 py-1.5 text-xs font-medium text-white/50 uppercase tracking-wide">
            Quality
          </div>
          
          {qualities.map((q) => (
            <button
              key={q}
              onClick={() => handleQualitySelect(q)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 text-sm",
                "text-white/90 hover:bg-white/10 transition-colors",
                quality === q && "text-primary"
              )}
            >
              <span className="font-medium">{q}</span>
              {quality === q && <Check className="w-4 h-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
