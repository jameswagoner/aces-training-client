import { ReactNode } from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import logoIconColor from '@/assets/logo_icon_color.png';
import logoFullColor from '@/assets/logo_full_color.png';

interface HeaderProps {
  title?: string;
  showNotifications?: boolean;
  headerLeft?: ReactNode;
}

export function Header({ title = 'ACES', showNotifications = true, headerLeft }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border safe-top">
      <div className="flex items-center justify-between h-14 px-4 max-w-lg mx-auto">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {headerLeft}
          {!headerLeft && (
            <>
              <img src={logoIconColor} alt="ACES Logo" className="w-8 h-8 flex-shrink-0 md:hidden" />
              <img src={logoFullColor} alt="ACES Training Group" className="h-8 flex-shrink-0 hidden md:block" />
            </>
          )}
          <span className="font-bold text-lg text-foreground md:hidden">
            {title.length > 16 ? `${title.slice(0, 16)}...` : title}
          </span>
        </div>

        <div className="flex items-center gap-2">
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
