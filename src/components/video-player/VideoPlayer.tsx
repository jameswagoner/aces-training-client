import { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Maximize, Minimize } from 'lucide-react';
import Hls from 'hls.js';
import { VideoTimeline } from './VideoTimeline';
import { VolumeControl } from './VolumeControl';
import { QualitySelector } from './QualitySelector';
import { SpeedSelector } from './SpeedSelector';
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
  const [speed, setSpeed] = useState(1);
  const [isSafariNative, setIsSafariNative] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true); // Start as true for initial load
  const [showControls, setShowControls] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const hlsRef = useRef<Hls | null>(null);
  const hideControlsTimeoutRef = useRef<NodeJS.Timeout>();
  const networkRetryCountRef = useRef(0);
  const mediaRetryCountRef = useRef(0);
  const [retryKey, setRetryKey] = useState(0);

  // Initialize HLS
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    networkRetryCountRef.current = 0;
    mediaRetryCountRef.current = 0;

    const isHlsSource = src.includes('.m3u8');

    if (isHlsSource) {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 30,
        });

        hlsRef.current = hls;
        setIsSafariNative(false);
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
                if (networkRetryCountRef.current < 3) {
                  networkRetryCountRef.current++;
                  console.warn(`HLS network error, retry ${networkRetryCountRef.current}/3...`);
                  hls.startLoad();
                } else {
                  console.error('HLS network error: max retries exceeded');
                  setIsError(true);
                  setErrorMessage('Network error. Check your connection and try again.');
                }
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                if (mediaRetryCountRef.current < 2) {
                  mediaRetryCountRef.current++;
                  console.warn(`HLS media error, retry ${mediaRetryCountRef.current}/2...`);
                  if (mediaRetryCountRef.current === 1) {
                    hls.recoverMediaError();
                  } else {
                    hls.swapAudioCodec();
                    hls.recoverMediaError();
                  }
                } else {
                  console.error('HLS media error: max retries exceeded');
                  setIsError(true);
                  setErrorMessage('Media error. The video could not be played.');
                }
                break;
              default:
                console.error('Unrecoverable HLS error');
                hls.destroy();
                setIsError(true);
                setErrorMessage('An unexpected error occurred.');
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
        setIsSafariNative(true);
      }
    } else {
      // Non-HLS source (regular video file)
      video.src = src;
      setQualities(['Auto']);
    }
  }, [src, retryKey]);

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

  const handleSpeedChange = useCallback((newSpeed: number) => {
    setSpeed(newSpeed);
    if (videoRef.current) {
      videoRef.current.playbackRate = newSpeed;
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

  const handleMuteToggle = useCallback(() => {
    if (videoRef.current) {
      const newMuted = !isMuted;
      videoRef.current.muted = newMuted;
      setIsMuted(newMuted);
    }
  }, [isMuted]);

  const handleFullscreen = useCallback(async () => {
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
  }, [isFullscreen]);

  const handleMouseMove = () => {
    setShowControls(true);

    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }

    if (isPlaying) {
      hideControlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  };

  const handleMouseLeave = () => {
    if (isPlaying) {
      hideControlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 1000);
    }
  };

  const handleTouchStart = () => {
    setShowControls(true);

    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }

    if (isPlaying) {
      hideControlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  };

  const handleRetry = useCallback(() => {
    setIsError(false);
    setErrorMessage('');
    setIsBuffering(true);
    setRetryKey(k => k + 1);
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
      }
    };
  }, []);

  // Keyboard shortcuts with focus guard
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl) {
        const tag = activeEl.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if ((activeEl as HTMLElement).contentEditable === 'true') return;
      }

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          handlePlayPause();
          break;
        case 'KeyM':
          handleMuteToggle();
          break;
        case 'KeyF':
          handleFullscreen();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
          }
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [handlePlayPause, handleMuteToggle, handleFullscreen, duration]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full bg-player-bg rounded-xl overflow-hidden shadow-lg group",
        isFullscreen && "rounded-none",
        !showControls && isPlaying && "cursor-none",
        className
      )}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        poster={poster}
        playsInline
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

      {/* Error Overlay */}
      {isError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 z-10">
          <div className="text-white/80 text-sm mb-4 text-center px-4">{errorMessage}</div>
          <button
            onClick={handleRetry}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium
                       hover:bg-primary/90 transition-colors"
          >
            Try Again
          </button>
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
            {!isSafariNative && (
              <QualitySelector
                quality={quality}
                qualities={qualities}
                onQualityChange={handleQualityChange}
              />
            )}

            <SpeedSelector
              speed={speed}
              onSpeedChange={handleSpeedChange}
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
