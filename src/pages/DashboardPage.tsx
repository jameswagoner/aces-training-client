import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, TrendingUp, Award, Trophy } from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { ModuleCard } from '@/components/ModuleCard';
import { ProgressRing } from '@/components/ProgressRing';
import { DashboardSkeleton } from '@/components/skeletons/DashboardSkeleton';
import { ErrorState } from '@/components/ErrorState';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/use-profile';
import { useTeamRanking } from '@/hooks/use-team-ranking';
import { useDashboardModules } from '@/hooks/use-modules';
import { useCertificates } from '@/hooks/use-certificates';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const profileQuery = useProfile();
  const rankingQuery = useTeamRanking();
  const modulesQuery = useDashboardModules();
  const certificatesQuery = useCertificates();

  const profile = profileQuery.data;
  const ranking = rankingQuery.data;
  const modulesData = modulesQuery.data;
  const certificates = certificatesQuery.data;
  const profilePending = profileQuery.isPending;
  const rankingPending = rankingQuery.isPending;
  const modulesPending = modulesQuery.isPending;

  // Use profile for fresh stats, fall back to auth context user
  const displayName = profile?.name ?? user?.name ?? '';
  const completedModules = profile?.completedModules ?? user?.completedModules ?? 0;
  const totalModules = profile?.totalModules ?? user?.totalModules ?? 0;
  const userRole = profile?.role ?? user?.role ?? '';
  const userCompany = profile?.company ?? user?.company ?? '';

  const progressPercent = totalModules > 0
    ? Math.round((completedModules / totalModules) * 100)
    : 0;

  // Active modules: filter the first page of modules for non-complete statuses
  const allModules = modulesData?.modules ?? [];
  const activeModules = allModules.filter(
    (m) => m.status === 'in_progress' || m.status === 'overdue' || m.status === 'pending'
  );
  const nextModule = activeModules.find((m) => m.status === 'in_progress') || activeModules[0];

  // Team ranking
  const teamRanking = ranking ? {
    position: ranking.position,
    totalTeammates: ranking.totalTeamMembers,
  } : { position: 0, totalTeammates: 0 };
  const userVideosWatched = ranking?.completedModules ?? 0;

  const isInitialLoad = profilePending && modulesPending;
  const isError = profileQuery.isError || modulesQuery.isError;

  if (isInitialLoad) {
    return (
      <AppLayout title="Dashboard">
        <DashboardSkeleton />
      </AppLayout>
    );
  }

  if (isError) {
    return (
      <AppLayout title="Dashboard">
        <ErrorState
          message="Failed to load dashboard"
          onRetry={() => {
            profileQuery.refetch();
            modulesQuery.refetch();
            rankingQuery.refetch();
            certificatesQuery.refetch();
          }}
        />
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Dashboard">
      <div className="px-4 py-6 md:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-6 lg:space-y-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-1"
        >
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            Hey, {displayName.split(' ')[0]}! 👋
          </h1>
          <p className="text-muted-foreground">
            {userRole} at {userCompany}
          </p>
        </motion.div>

        {/* Stats Grid - Responsive */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
          {/* Progress Overview Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card variant="gradient" className="h-full">
              <CardContent className="p-5 lg:p-6">
                <div className="flex items-center gap-5">
                  <ProgressRing progress={progressPercent} size={100} strokeWidth={8}>
                    <div className="text-center">
                      <span className="text-2xl font-bold text-foreground">{progressPercent}%</span>
                    </div>
                  </ProgressRing>

                  <div className="flex-1">
                    <h2 className="font-semibold text-foreground mb-1">Your Progress</h2>
                    <p className="text-sm text-muted-foreground mb-3">
                      {completedModules} of {totalModules} modules completed
                    </p>
                    <div className="flex items-center gap-2 text-sm text-success">
                      <TrendingUp className="w-4 h-4" />
                      <span>Keep it up!</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Team Ranking Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card variant="gradient" className="h-full">
              <CardContent className="p-5 lg:p-6">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
                    teamRanking.position === 1
                      ? 'bg-gradient-to-br from-yellow-400 to-amber-500'
                      : teamRanking.position === teamRanking.totalTeammates
                        ? 'bg-muted'
                        : 'bg-primary/20'
                  }`}>
                    <Trophy className={`w-7 h-7 ${
                      teamRanking.position === 1
                        ? 'text-white'
                        : teamRanking.position === teamRanking.totalTeammates
                          ? 'text-muted-foreground'
                          : 'text-primary'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-2xl font-bold text-foreground">
                        {rankingPending ? '--' : `#${teamRanking.position}`}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        of {rankingPending ? '--' : teamRanking.totalTeammates}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      You completed <span className="font-semibold text-foreground">{userVideosWatched} modules</span> this month
                      {teamRanking.position === 1 && !rankingPending && (
                        <span className="text-success"> — you're in first place! 🎉</span>
                      )}
                      {teamRanking.position === teamRanking.totalTeammates && teamRanking.totalTeammates > 0 && !rankingPending && (
                        <span className="text-warning"> — time to catch up!</span>
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Two Column Layout on Desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Continue Training */}
            {nextModule && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-foreground">Continue Training</h2>
                </div>
                <ModuleCard
                  module={nextModule}
                  onClick={() => navigate(`/module/${nextModule.id}`)}
                />
              </motion.section>
            )}

            {/* Assigned Training */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-foreground">Assigned Training</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/training')}
                  className="text-primary"
                >
                  View All
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:gap-4">
                {activeModules.slice(0, 4).map((module, index) => (
                  <motion.div
                    key={module.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                  >
                    <ModuleCard
                      module={module}
                      onClick={() => navigate(`/module/${module.id}`)}
                    />
                  </motion.div>
                ))}
              </div>
            </motion.section>
          </div>

          {/* Sidebar Content - Desktop Only */}
          <motion.aside
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="hidden lg:block space-y-6"
          >
            {/* Recent Certificates */}
            <Card variant="glass">
              <CardContent className="p-5">
                <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Award className="w-5 h-5 text-primary" />
                  Recent Certificates
                </h3>
                <div className="space-y-3">
                  {(certificates ?? []).map((cert) => (
                    <div
                      key={cert.id}
                      className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50"
                    >
                      <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
                        <Award className="w-5 h-5 text-success" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {cert.moduleName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(cert.completedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Links */}
            <Card variant="glass">
              <CardContent className="p-5">
                <h3 className="font-semibold text-foreground mb-4">Quick Links</h3>
                <div className="space-y-2">
                  <Button
                    variant="secondary"
                    className="w-full justify-start"
                    onClick={() => navigate('/safety')}
                  >
                    🛡️ Safety Reference
                  </Button>
                  <Button
                    variant="secondary"
                    className="w-full justify-start"
                    onClick={() => navigate('/profile')}
                  >
                    👤 My Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.aside>
        </div>
      </div>
    </AppLayout>
  );
}
