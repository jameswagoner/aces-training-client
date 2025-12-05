import { ReactNode } from 'react';
import { Bell, Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface HeaderProps {
  title?: string;
  showNotifications?: boolean;
  isOffline?: boolean;
  headerLeft?: ReactNode;
}

export function Header({ title = 'ACES', showNotifications = true, isOffline = false, headerLeft }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border safe-top">
      <div className="flex items-center justify-between h-14 px-4 max-w-lg mx-auto">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {headerLeft}
          {!headerLeft && (
            <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center flex-shrink-0">
              <span className="text-primary-foreground font-bold text-sm">A</span>
            </div>
          )}
          <span className="font-bold text-lg text-foreground">
            {title.length > 16 ? `${title.slice(0, 16)}...` : title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Offline indicator */}
          <div
            className={cn(
              'flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-all',
              isOffline
                ? 'bg-warning/20 text-warning'
                : 'bg-success/20 text-success'
            )}
          >
            {isOffline ? (
              <>
                <WifiOff className="w-3 h-3" />
                <span>Offline</span>
              </>
            ) : (
              <>
                <Wifi className="w-3 h-3" />
                <span>Online</span>
              </>
            )}
          </div>

          {showNotifications && (
            <Button variant="ghost" size="icon-sm" className="relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-danger rounded-full" />
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
