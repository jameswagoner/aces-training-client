import { useState, useRef } from 'react';
import { Volume2, VolumeX, Volume1 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VolumeControlProps {
  volume: number;
  isMuted: boolean;
  onVolumeChange: (volume: number) => void;
  onMuteToggle: () => void;
}

export function VolumeControl({ volume, isMuted, onVolumeChange, onMuteToggle }: VolumeControlProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  const displayVolume = isMuted ? 0 : volume;

  const VolumeIcon = isMuted || volume === 0 
    ? VolumeX 
    : volume < 0.5 
      ? Volume1 
      : Volume2;

  const getVolumeFromPosition = (clientX: number) => {
    if (!sliderRef.current) return volume;
    const rect = sliderRef.current.getBoundingClientRect();
    const position = (clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(1, position));
  };

  const handleSliderMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    const newVolume = getVolumeFromPosition(e.clientX);
    onVolumeChange(newVolume);
  };

  const handleSliderMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      const newVolume = getVolumeFromPosition(e.clientX);
      onVolumeChange(newVolume);
    }
  };

  const handleSliderMouseUp = () => {
    setIsDragging(false);
  };

  const handleSliderMouseLeave = () => {
    if (!isDragging) {
      setIsHovered(false);
    }
  };

  const handleSliderTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setIsHovered(true);
    const newVolume = getVolumeFromPosition(e.touches[0].clientX);
    onVolumeChange(newVolume);
  };

  const handleSliderTouchMove = (e: React.TouchEvent) => {
    if (isDragging) {
      e.preventDefault();
      const newVolume = getVolumeFromPosition(e.touches[0].clientX);
      onVolumeChange(newVolume);
    }
  };

  const handleSliderTouchEnd = () => {
    setIsDragging(false);
  };

  return (
    <div
      className="flex items-center gap-1"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => !isDragging && setIsHovered(false)}
    >
      <button
        onClick={onMuteToggle}
        className="player-control-btn"
        aria-label={isMuted ? "Unmute" : "Mute"}
      >
        <VolumeIcon className="w-5 h-5" />
      </button>

      {/* Volume Slider */}
      <div
        className={cn(
          "overflow-hidden transition-all duration-200 ease-out",
          isHovered || isDragging ? "w-20 opacity-100" : "w-0 opacity-0"
        )}
      >
        <div
          ref={sliderRef}
          className="relative h-1 w-20 rounded-full bg-white/20 cursor-pointer group"
          onMouseDown={handleSliderMouseDown}
          onMouseMove={handleSliderMouseMove}
          onMouseUp={handleSliderMouseUp}
          onMouseLeave={handleSliderMouseLeave}
          onTouchStart={handleSliderTouchStart}
          onTouchMove={handleSliderTouchMove}
          onTouchEnd={handleSliderTouchEnd}
        >
          {/* Volume Fill */}
          <div
            className="absolute h-full rounded-full bg-white transition-all"
            style={{ width: `${displayVolume * 100}%` }}
          />

          {/* Thumb */}
          <div
            className={cn(
              "absolute top-1/2 -translate-y-1/2 -translate-x-1/2",
              "w-3 h-3 rounded-full bg-white shadow-md",
              "opacity-0 group-hover:opacity-100 transition-opacity",
              isDragging && "opacity-100"
            )}
            style={{ left: `${displayVolume * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
