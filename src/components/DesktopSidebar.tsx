import { NavLink } from 'react-router-dom';
import { Home, BookOpen, Shield, User, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import logoIconColor from '@/assets/logo_icon_color.png';

const navItems = [
  { to: '/dashboard', icon: Home, label: 'Home' },
  { to: '/training', icon: BookOpen, label: 'Training' },
  { to: '/safety', icon: Shield, label: 'Safety' },
  { to: '/profile', icon: User, label: 'Profile' },
];

export function DesktopSidebar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    toast.success('Logged out successfully');
    navigate('/');
  };

  return (
    <aside className="hidden md:flex flex-col w-64 lg:w-72 bg-card border-r border-border h-screen sticky top-0">
      {/* Logo */}
      <div className="flex items-center gap-3 p-6 border-b border-border">
        <img src={logoIconColor} alt="ACES Logo" className="w-10 h-10" />
        <div>
          <h1 className="text-xl font-bold text-foreground">ACES</h1>
          <p className="text-xs text-muted-foreground">Training Group</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map(({ to, icon: Icon, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-md'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )
                }
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-danger"
          onClick={handleLogout}
        >
          <LogOut className="w-5 h-5 mr-3" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
