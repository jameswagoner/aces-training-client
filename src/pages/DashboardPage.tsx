import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, TrendingUp } from 'lucide-react';
import { Header } from '@/components/Header';
import { BottomNavigation } from '@/components/BottomNavigation';
import { ModuleCard } from '@/components/ModuleCard';
import { ProgressRing } from '@/components/ProgressRing';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { mockUser, mockModules } from '@/data/mockData';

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

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header isOffline={isOffline} />

      <main className="px-4 py-6 max-w-lg mx-auto space-y-6">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-1"
        >
          <h1 className="text-2xl font-bold text-foreground">
            Hey, {mockUser.name.split(' ')[0]}! 👋
          </h1>
          <p className="text-muted-foreground">
            {mockUser.role} at {mockUser.company}
          </p>
        </motion.div>

        {/* Progress Overview Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card variant="gradient" className="overflow-hidden">
            <CardContent className="p-5">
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

          <div className="space-y-3">
            {activeModules.slice(0, 3).map((module, index) => (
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
      </main>

      <BottomNavigation />
    </div>
  );
}
