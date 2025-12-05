import { ReactNode } from 'react';
import { BottomNavigation } from './BottomNavigation';
import { DesktopSidebar } from './DesktopSidebar';
import { Header } from './Header';

interface AppLayoutProps {
  children: ReactNode;
  title?: string;
  showHeader?: boolean;
  isOffline?: boolean;
  headerLeft?: ReactNode;
}

export function AppLayout({ 
  children, 
  title = 'ACES', 
  showHeader = true,
  isOffline = false,
  headerLeft
}: AppLayoutProps) {
  return (
    <div className="flex min-h-screen w-full bg-background">
      <DesktopSidebar />
      
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Mobile Header - hidden on desktop */}
        {showHeader && (
          <div className="md:hidden">
            <Header title={title} isOffline={isOffline} headerLeft={headerLeft} />
          </div>
        )}
        
        {/* Desktop Header */}
        <header className="hidden md:flex items-center justify-between h-16 px-6 lg:px-8 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-30">
          <div className="flex items-center gap-2">
            {headerLeft}
            <h1 className="text-xl font-semibold text-foreground">{title}</h1>
          </div>
          <div className="flex items-center gap-4">
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
                isOffline
                  ? 'bg-warning/20 text-warning'
                  : 'bg-success/20 text-success'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isOffline ? 'bg-warning' : 'bg-success'}`} />
              {isOffline ? 'Offline' : 'Online'}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 pb-20 md:pb-8 overflow-x-hidden">
          {children}
        </main>
      </div>
      
      <BottomNavigation />
    </div>
  );
}
