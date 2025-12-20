import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, TrendingUp, Award, Clock, Trophy, Users } from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { ModuleCard } from '@/components/ModuleCard';
import { ProgressRing } from '@/components/ProgressRing';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { mockUser, mockModules, mockCertificates } from '@/data/mockData';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [isOffline] = useState(false);

  const progressPercent = Math.round(
    (mockUser.completedModules / mockUser.totalModules) * 100
  );

  const activeModules = mockModules.filter(
    (m) => m.status === 'in_progress' || m.status === 'overdue' || m.status === 'pending'
  );

  const nextModule = activeModules.find((m) => m.status === 'in_progress') || activeModules[0];

  // Mock ranking data
  const userVideosWatched = 20;
  const teamRanking = {
    position: 1,
    totalTeammates: 8,
  };

  return (
    <AppLayout title="Dashboard" isOffline={isOffline}>
      <div className="px-4 py-6 md:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-6 lg:space-y-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-1"
        >
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            Hey, {mockUser.name.split(' ')[0]}! 👋
          </h1>
          <p className="text-muted-foreground">
            {mockUser.role} at {mockUser.company}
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
                      {mockUser.completedModules} of {mockUser.totalModules} modules completed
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
                        #{teamRanking.position}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        of {teamRanking.totalTeammates}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      You completed <span className="font-semibold text-foreground">{userVideosWatched} modules</span> this month
                      {teamRanking.position === 1 && (
                        <span className="text-success"> — you're in first place! 🎉</span>
                      )}
                      {teamRanking.position === teamRanking.totalTeammates && (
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
                  {mockCertificates.map((cert) => (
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
