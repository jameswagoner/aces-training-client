import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  User, 
  Award, 
  Download, 
  Settings, 
  HelpCircle, 
  LogOut,
  ChevronRight,
  Building,
  Briefcase
} from 'lucide-react';
import { Header } from '@/components/Header';
import { BottomNavigation } from '@/components/BottomNavigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProgressRing } from '@/components/ProgressRing';
import { mockUser, mockCertificates } from '@/data/mockData';
import { toast } from 'sonner';

export default function ProfilePage() {
  const navigate = useNavigate();

  const progressPercent = Math.round(
    (mockUser.completedModules / mockUser.totalModules) * 100
  );

  const handleLogout = () => {
    toast.success('Logged out successfully');
    navigate('/');
  };

  const menuItems = [
    { icon: Award, label: 'My Certificates', count: mockCertificates.length },
    { icon: Download, label: 'Downloaded Content', count: 3 },
    { icon: Settings, label: 'Settings' },
    { icon: HelpCircle, label: 'Help & Support' },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header title="Profile" showNotifications={false} />

      <main className="px-4 py-6 max-w-lg mx-auto space-y-6">
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card variant="gradient">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                {/* Avatar with Progress Ring */}
                <ProgressRing progress={progressPercent} size={88} strokeWidth={4}>
                  <div className="w-16 h-16 rounded-full bg-gradient-primary flex items-center justify-center">
                    <User className="w-8 h-8 text-primary-foreground" />
                  </div>
                </ProgressRing>

                <div className="flex-1">
                  <h1 className="text-xl font-bold text-foreground">{mockUser.name}</h1>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                    <Briefcase className="w-4 h-4" />
                    <span>{mockUser.role}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5">
                    <Building className="w-4 h-4" />
                    <span>{mockUser.company}</span>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-border">
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground">{mockUser.completedModules}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground">{mockUser.totalModules - mockUser.completedModules}</p>
                  <p className="text-xs text-muted-foreground">Remaining</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">{progressPercent}%</p>
                  <p className="text-xs text-muted-foreground">Progress</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Certificates */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-3"
        >
          <h2 className="text-lg font-semibold text-foreground">Recent Certificates</h2>
          
          {mockCertificates.slice(0, 2).map((cert, index) => (
            <motion.div
              key={cert.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
            >
              <Card variant="interactive">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center flex-shrink-0">
                    <Award className="w-6 h-6 text-success" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground truncate">
                      {cert.moduleName}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Completed {new Date(cert.completedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="success" size="sm">Valid</Badge>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.section>

        {/* Menu Items */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-2"
        >
          {menuItems.map((item, index) => (
            <Card key={item.label} variant="interactive">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-5 h-5 text-foreground" />
                </div>
                <span className="flex-1 font-medium text-foreground">{item.label}</span>
                {item.count !== undefined && (
                  <Badge variant="secondary">{item.count}</Badge>
                )}
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </CardContent>
            </Card>
          ))}
        </motion.section>

        {/* Logout */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Button
            variant="outline"
            size="lg"
            className="w-full text-danger border-danger/50 hover:bg-danger/10"
            onClick={handleLogout}
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </Button>
        </motion.div>
      </main>

      <BottomNavigation />
    </div>
  );
}
