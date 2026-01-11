import { useEffect, useRef } from 'react';
import videojs from 'video.js';
import Player from 'video.js/dist/types/player';
import 'video.js/dist/video-js.css';
import { cn } from '@/lib/utils';

interface VideoPlayerProps {
  src?: string;
  poster?: string;
  onProgress?: (percent: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  className?: string;
}

export function VideoPlayer({
  src,
  poster,
  onProgress,
  onPlay,
  onPause,
  onEnded,
  className,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Player | null>(null);

  useEffect(() => {
    if (!videoRef.current) return;

    // Create video element
    const videoElement = document.createElement('video-js');
    videoElement.classList.add('vjs-big-play-centered', 'vjs-fluid');
    videoRef.current.appendChild(videoElement);

    // Initialize player
    const player = videojs(videoElement, {
      controls: true,
      responsive: true,
      fluid: true,
      playbackRates: [0.5, 1, 1.25, 1.5, 2],
      sources: src ? [{ src, type: 'video/mp4' }] : [],
      poster,
      controlBar: {
        // Explicitly define controls so hidden/extra buttons don't reserve space
        children: [
          'playToggle',
          'currentTimeDisplay',
          'timeDivider',
          'durationDisplay',
          'spacer',
          'volumePanel',
          'playbackRateMenuButton',
          'fullscreenToggle',
        ],
      },
    });

    playerRef.current = player;

    // Event handlers
    player.on('play', () => onPlay?.());
    player.on('pause', () => onPause?.());
    player.on('ended', () => onEnded?.());
    player.on('timeupdate', () => {
      const duration = player.duration() || 0;
      const currentTime = player.currentTime() || 0;
      if (duration > 0) {
        onProgress?.((currentTime / duration) * 100);
      }
    });

    return () => {
      if (playerRef.current && !playerRef.current.isDisposed()) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
    };
  }, [src, poster]);

  return (
    <div className={cn('video-player-wrapper', className)}>
      <div ref={videoRef} className="w-full" />
    </div>
  );
}
