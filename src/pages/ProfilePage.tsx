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
  Briefcase,
  Loader2,
} from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProgressRing } from '@/components/ProgressRing';
import { useProfile } from '@/hooks/use-profile';
import { usePaginatedCertificates } from '@/hooks/use-certificates';
import { useAuth } from '@/contexts/AuthContext';
import { ProfileSkeleton } from '@/components/skeletons/ProfileSkeleton';
import { ErrorState } from '@/components/ErrorState';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const profileQuery = useProfile();
  const certificatesQuery = usePaginatedCertificates();

  const profile = profileQuery.data;
  const allCertificates = certificatesQuery.data?.pages.flatMap((p) => p.certificates) ?? [];

  if (profileQuery.isPending) {
    return (
      <AppLayout title="Profile">
        <ProfileSkeleton />
      </AppLayout>
    );
  }

  if (profileQuery.isError) {
    return (
      <AppLayout title="Profile">
        <ErrorState
          message="Failed to load profile"
          onRetry={() => profileQuery.refetch()}
        />
      </AppLayout>
    );
  }

  const displayName = profile?.name ?? user?.name ?? '';
  const displayRole = profile?.role ?? user?.role ?? '';
  const displayCompany = profile?.company ?? user?.company ?? '';
  const completedModules = profile?.completedModules ?? user?.completedModules ?? 0;
  const totalModules = profile?.totalModules ?? user?.totalModules ?? 1;

  const progressPercent = Math.round((completedModules / totalModules) * 100);

  const handleLogout = () => {
    logout();
  };

  const menuItems = [
    { icon: Award, label: 'My Certificates', count: allCertificates.length },
    { icon: Download, label: 'Downloaded Content', count: 3 },
    { icon: Settings, label: 'Settings' },
    { icon: HelpCircle, label: 'Help & Support' },
  ];

  return (
    <AppLayout title="Profile">
      <div className="px-4 py-6 md:px-6 lg:px-8 max-w-5xl mx-auto w-full space-y-6">
        {/* Two Column Layout on Desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Profile Header - Takes full width on mobile, 2 cols on desktop */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-2"
          >
            <Card variant="gradient">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                  {/* Avatar with Progress Ring */}
                  <ProgressRing progress={progressPercent} size={100} strokeWidth={4}>
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                      <User className="w-10 h-10 text-primary-foreground" />
                    </div>
                  </ProgressRing>

                  <div className="flex-1 text-center sm:text-left">
                    <h1 className="text-xl md:text-2xl font-bold text-foreground">{displayName}</h1>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-sm text-muted-foreground mt-2">
                      <span className="flex items-center justify-center sm:justify-start gap-2">
                        <Briefcase className="w-4 h-4" />
                        {displayRole}
                      </span>
                      <span className="hidden sm:inline">&#8226;</span>
                      <span className="flex items-center justify-center sm:justify-start gap-2">
                        <Building className="w-4 h-4" />
                        {displayCompany}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-border">
                  <div className="text-center">
                    <p className="text-2xl md:text-3xl font-bold text-foreground">{completedModules}</p>
                    <p className="text-xs md:text-sm text-muted-foreground">Completed</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl md:text-3xl font-bold text-foreground">{totalModules - completedModules}</p>
                    <p className="text-xs md:text-sm text-muted-foreground">Remaining</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl md:text-3xl font-bold text-primary">{progressPercent}%</p>
                    <p className="text-xs md:text-sm text-muted-foreground">Progress</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Menu Items - Desktop Sidebar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-2"
          >
            {menuItems.map((item) => (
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

            {/* Logout - Mobile only (desktop has it in sidebar) */}
            <div className="md:hidden pt-4">
              <Button
                variant="outline"
                size="lg"
                className="w-full text-danger border-danger/50 hover:bg-danger/10"
                onClick={handleLogout}
              >
                <LogOut className="w-5 h-5" />
                Sign Out
              </Button>
            </div>
          </motion.div>
        </div>

        {/* Recent Certificates */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-3"
        >
          <h2 className="text-lg font-semibold text-foreground">Recent Certificates</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {allCertificates.map((cert, index) => (
              <motion.div
                key={cert.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.05 }}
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
          </div>

          {certificatesQuery.hasNextPage && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                onClick={() => certificatesQuery.fetchNextPage()}
                disabled={certificatesQuery.isFetchingNextPage}
              >
                {certificatesQuery.isFetchingNextPage ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  'Load More Certificates'
                )}
              </Button>
            </div>
          )}
        </motion.section>
      </div>
    </AppLayout>
  );
}
