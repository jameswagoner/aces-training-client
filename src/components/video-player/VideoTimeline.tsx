import { useState, useRef, useCallback } from 'react';
import { cn } from '@/lib/utils';

interface VideoTimelineProps {
  currentTime: number;
  duration: number;
  buffered: number;
  onSeek: (time: number) => void;
}

export function VideoTimeline({ currentTime, duration, buffered, onSeek }: VideoTimelineProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPosition, setHoverPosition] = useState(0);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferProgress = duration > 0 ? (buffered / duration) * 100 : 0;

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getTimeFromPosition = useCallback((clientX: number) => {
    if (!trackRef.current || duration === 0) return 0;
    const rect = trackRef.current.getBoundingClientRect();
    const position = (clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(1, position)) * duration;
  }, [duration]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    const time = getTimeFromPosition(e.clientX);
    onSeek(time);
  };

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!trackRef.current) return;
    
    const rect = trackRef.current.getBoundingClientRect();
    const position = (e.clientX - rect.left) / rect.width;
    const clampedPosition = Math.max(0, Math.min(1, position));
    
    setHoverPosition(clampedPosition * 100);
    setHoverTime(clampedPosition * duration);

    if (isDragging) {
      const time = getTimeFromPosition(e.clientX);
      onSeek(time);
    }
  }, [isDragging, duration, getTimeFromPosition, onSeek]);

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setHoverTime(null);
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    setIsDragging(true);
    const time = getTimeFromPosition(e.touches[0].clientX);
    onSeek(time);
  };

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!trackRef.current) return;
    e.preventDefault();

    const rect = trackRef.current.getBoundingClientRect();
    const position = (e.touches[0].clientX - rect.left) / rect.width;
    const clampedPosition = Math.max(0, Math.min(1, position));

    setHoverPosition(clampedPosition * 100);
    setHoverTime(clampedPosition * duration);

    if (isDragging) {
      const time = getTimeFromPosition(e.touches[0].clientX);
      onSeek(time);
    }
  }, [isDragging, duration, getTimeFromPosition, onSeek]);

  const handleTouchEnd = () => {
    setIsDragging(false);
    setHoverTime(null);
  };

  return (
    <div
      ref={trackRef}
      className="group relative h-1.5 cursor-pointer py-2 -my-2"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Track background */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-white/20 
                      group-hover:h-1.5 transition-all duration-150">
        {/* Buffered progress */}
        <div
          className="absolute h-full rounded-full bg-white/30 transition-all"
          style={{ width: `${bufferProgress}%` }}
        />

        {/* Current progress */}
        <div
          className="absolute h-full rounded-full bg-primary transition-all"
          style={{ width: `${progress}%` }}
        />

        {/* Hover indicator */}
        {hoverTime !== null && (
          <div
            className="absolute h-full rounded-full bg-white/20"
            style={{ width: `${hoverPosition}%` }}
          />
        )}
      </div>

      {/* Thumb */}
      <div
        className={cn(
          "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full",
          "bg-white shadow-md transition-all duration-150",
          "opacity-0 group-hover:opacity-100 scale-75 group-hover:scale-100",
          isDragging && "opacity-100 scale-110"
        )}
        style={{ left: `${progress}%` }}
      />

      {/* Hover time tooltip */}
      {hoverTime !== null && (
        <div
          className="absolute bottom-full mb-2 -translate-x-1/2 px-2 py-1 rounded 
                     bg-black/90 text-white text-xs font-medium animate-fade-in"
          style={{ left: `${hoverPosition}%` }}
        >
          {formatTime(hoverTime)}
        </div>
      )}
    </div>
  );
}
