import { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Maximize, Minimize } from 'lucide-react';
import Hls from 'hls.js';
import { VideoTimeline } from './VideoTimeline';
import { VolumeControl } from './VolumeControl';
import { QualitySelector } from './QualitySelector';
import { cn } from '@/lib/utils';

interface VideoPlayerProps {
  src?: string;
  poster?: string;
  title?: string;
  className?: string;
  onProgress?: (percent: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
}

export function VideoPlayer({
  src = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
  poster,
  title = "Safety Training Video",
  className,
  onProgress,
  onPlay,
  onPause,
  onEnded,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [quality, setQuality] = useState('Auto');
  const [qualities, setQualities] = useState<string[]>(['Auto']);
  const [isBuffering, setIsBuffering] = useState(true); // Start as true for initial load
  const hlsRef = useRef<Hls | null>(null);

  // Controls always visible in Phase 2 (auto-hide added in Phase 3)
  const showControls = true;

  // Initialize HLS
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    const isHlsSource = src.includes('.m3u8');

    if (isHlsSource) {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 30,
        });

        hlsRef.current = hls;
        hls.loadSource(src);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
          const levels = data.levels.map((level) => `${level.height}p`);
          setQualities(['Auto', ...levels]);
        });

        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                console.error('HLS network error, trying to recover...');
                hls.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                console.error('HLS media error, trying to recover...');
                hls.recoverMediaError();
                break;
              default:
                console.error('Unrecoverable HLS error');
                hls.destroy();
                break;
            }
          }
        });

        return () => {
          hls.destroy();
          hlsRef.current = null;
        };
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        // Safari native HLS support
        video.src = src;
        setQualities(['Auto']);
      }
    } else {
      // Non-HLS source (regular video file)
      video.src = src;
      setQualities(['Auto']);
    }
  }, [src]);

  // Handle quality change
  const handleQualityChange = useCallback((newQuality: string) => {
    setQuality(newQuality);

    if (hlsRef.current) {
      if (newQuality === 'Auto') {
        hlsRef.current.currentLevel = -1; // Auto
      } else {
        const levelIndex = hlsRef.current.levels.findIndex(
          (level) => `${level.height}p` === newQuality
        );
        if (levelIndex !== -1) {
          hlsRef.current.currentLevel = levelIndex;
        }
      }
    }
  }, []);

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handlePlayPause = useCallback(() => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  }, [isPlaying]);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      const dur = videoRef.current.duration || 0;
      const cur = videoRef.current.currentTime || 0;
      if (dur > 0) {
        onProgress?.((cur / dur) * 100);
      }
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleProgress = () => {
    if (videoRef.current && videoRef.current.buffered.length > 0) {
      const bufferedEnd = videoRef.current.buffered.end(videoRef.current.buffered.length - 1);
      setBuffered(bufferedEnd);
    }
  };

  const handleSeek = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
      setIsMuted(newVolume === 0);
    }
  };

  const handleMuteToggle = () => {
    if (videoRef.current) {
      const newMuted = !isMuted;
      videoRef.current.muted = newMuted;
      setIsMuted(newMuted);
    }
  };

  const handleFullscreen = async () => {
    if (!containerRef.current) return;

    if (!isFullscreen) {
      if (containerRef.current.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full bg-player-bg rounded-xl overflow-hidden shadow-lg group",
        isFullscreen && "rounded-none",
        className
      )}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        poster={poster}
        className="w-full aspect-video object-contain bg-black"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onProgress={handleProgress}
        onPlay={() => {
          setIsPlaying(true);
          setIsBuffering(false);
          onPlay?.();
        }}
        onPause={() => {
          setIsPlaying(false);
          onPause?.();
        }}
        onEnded={() => {
          setIsPlaying(false);
          onEnded?.();
        }}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onClick={handlePlayPause}
      />

      {/* Loading Spinner */}
      {isBuffering && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <div className="w-12 h-12 border-4 border-white/20 border-t-primary rounded-full animate-spin" />
        </div>
      )}

      {/* Large Center Play Button (shown when paused and not buffering) */}
      {!isPlaying && !isBuffering && (
        <button
          onClick={handlePlayPause}
          className="absolute inset-0 flex items-center justify-center bg-black/20
                     transition-opacity duration-300 hover:bg-black/30"
        >
          <div className="w-20 h-20 flex items-center justify-center rounded-full
                          bg-primary/90 hover:bg-primary transition-all duration-200
                          hover:scale-105 shadow-primary-lg">
            <Play className="w-8 h-8 text-primary-foreground ml-1" fill="currentColor" />
          </div>
        </button>
      )}

      {/* Controls Overlay */}
      <div
        className={cn(
          "absolute bottom-0 left-0 right-0 player-gradient-overlay pt-20 pb-4 px-4",
          "transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        {/* Video Title */}
        {title && (
          <div className="mb-3">
            <h3 className="text-white font-medium text-sm truncate">{title}</h3>
          </div>
        )}

        {/* Timeline */}
        <VideoTimeline
          currentTime={currentTime}
          duration={duration}
          buffered={buffered}
          onSeek={handleSeek}
        />

        {/* Control Buttons */}
        <div className="flex items-center justify-between mt-3">
          {/* Left Controls */}
          <div className="flex items-center gap-1">
            <button
              onClick={handlePlayPause}
              className="player-control-btn"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 ml-0.5" />
              )}
            </button>

            <VolumeControl
              volume={volume}
              isMuted={isMuted}
              onVolumeChange={handleVolumeChange}
              onMuteToggle={handleMuteToggle}
            />

            <span className="text-white/80 text-sm font-medium ml-2 tabular-nums">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1">
            <QualitySelector
              quality={quality}
              qualities={qualities}
              onQualityChange={handleQualityChange}
            />

            <button
              onClick={handleFullscreen}
              className="player-control-btn"
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFullscreen ? (
                <Minimize className="w-5 h-5" />
              ) : (
                <Maximize className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
