import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  Clock, 
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StepIndicator } from '@/components/StepIndicator';
import { StepContent } from '@/components/StepContent';
import { mockModules } from '@/data/mockData';
import { toast } from 'sonner';

// Legacy imports for single-content modules (no steps)
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { VideoPlayer } from '@/components/VideoPlayer';
import { ModuleQuiz } from '@/components/ModuleQuiz';
import { ModuleForm } from '@/components/ModuleForm';
import {
  Play,
  HelpCircle,
  FileText,
  BookOpen,
  ClipboardList,
} from 'lucide-react';

export default function ModuleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const module = mockModules.find((m) => m.id === id);

  if (!module) {
    return (
      <AppLayout title="Module Not Found">
        <div className="flex items-center justify-center py-20">
          <p className="text-muted-foreground">Module not found</p>
        </div>
      </AppLayout>
    );
  }

  const hasSteps = module.steps && module.steps.length > 0;

  const headerLeft = (
    <Button variant="ghost" size="sm" onClick={() => navigate('/training')} className="-ml-2">
      <ArrowLeft className="w-5 h-5" />
      Back
    </Button>
  );

  return (
    <AppLayout title="" headerLeft={headerLeft}>
      <main className="px-3 py-4 md:px-6 lg:px-8 max-w-5xl mx-auto space-y-4 lg:space-y-6 overflow-hidden">
        {hasSteps ? (
          <MultiStepView module={module} />
        ) : (
          <LegacySingleView module={module} />
        )}
      </main>
    </AppLayout>
  );
}

// ─── Multi-Step View ────────────────────────────────────────────────

function MultiStepView({ module }: { module: typeof mockModules[0] }) {
  const steps = module.steps!.sort((a, b) => a.order - b.order);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());

  const currentStep = steps[currentStepIndex];
  const allComplete = completedSteps.size === steps.length;

  const handleStepComplete = useCallback(() => {
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      next.add(currentStep.id);
      return next;
    });

    // Auto advance to next step
    if (currentStepIndex < steps.length - 1) {
      setTimeout(() => {
        setCurrentStepIndex((prev) => prev + 1);
        toast.success('Step complete! Moving to next step.');
      }, 600);
    } else {
      toast.success('🎉 All steps complete! Module finished.');
    }
  }, [currentStep, currentStepIndex, steps.length]);

  return (
    <>
      {/* Module Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <Badge variant="secondary">{module.category}</Badge>
          <Badge variant="secondary" className="gap-1">
            <Clock className="w-3 h-3" />
            {module.duration}
          </Badge>
          <Badge variant="secondary">
            {steps.length} Steps
          </Badge>
        </div>
        <h2 className="text-xl md:text-2xl font-bold text-foreground mb-1">
          {module.title}
        </h2>
        <p className="text-muted-foreground text-sm">{module.description}</p>
      </motion.div>

      {/* Step Indicator */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <StepIndicator
          steps={steps}
          currentStepIndex={currentStepIndex}
          completedSteps={completedSteps}
          onStepClick={(index) => {
            // Linear: can only go to completed steps or current
            if (index <= currentStepIndex || completedSteps.has(steps[index].id)) {
              setCurrentStepIndex(index);
            }
          }}
        />
      </motion.div>

      {/* Current Step Title */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-muted-foreground">
          Step {currentStepIndex + 1} of {steps.length}
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-sm font-semibold text-foreground">{currentStep.title}</span>
      </div>

      {/* Step Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          className="max-w-3xl"
        >
          <StepContent step={currentStep} onStepComplete={handleStepComplete} />
        </motion.div>
      </AnimatePresence>

      {/* Module Complete State */}
      {allComplete && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card variant="glass">
            <CardContent className="p-6 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-success/20 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7 text-success" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Module Complete!</h3>
              <p className="text-sm text-muted-foreground">
                You've completed all {steps.length} steps of "{module.title}".
              </p>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </>
  );
}

// ─── Legacy Single-Content View (no steps) ──────────────────────────

function LegacySingleView({ module }: { module: typeof mockModules[0] }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [contentCompleted, setContentCompleted] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const handleStartTraining = () => {
    if (module.contentType === 'pdf') {
      toast.success('Opening PDF document...');
      const interval = setInterval(() => {
        setVideoProgress((prev) => {
          if (prev >= 100) { clearInterval(interval); setContentCompleted(true); return 100; }
          return prev + 10;
        });
      }, 800);
    } else {
      setIsPlaying(true);
      toast.success('Training started!');
      const interval = setInterval(() => {
        setVideoProgress((prev) => {
          if (prev >= 100) { clearInterval(interval); setIsPlaying(false); setContentCompleted(true); return 100; }
          return prev + 5;
        });
      }, 500);
    }
  };

  // Form modules
  if (module.contentType === 'form' && module.formDefinition) {
    return (
      <>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge variant="secondary">{module.category}</Badge>
            <Badge variant="secondary" className="gap-1"><ClipboardList className="w-3 h-3" />Form</Badge>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-foreground mb-2">{module.title}</h2>
          <p className="text-muted-foreground mb-4">{module.description}</p>
          <div className="flex flex-wrap gap-2 mb-6">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted">
              <Clock className="w-4 h-4 text-primary" /><span className="text-sm font-medium text-foreground">{module.duration}</span>
            </div>
          </div>
        </motion.div>
        {showForm ? (
          <div className="max-w-3xl">
            <ModuleForm formDefinition={module.formDefinition} onComplete={() => toast.success('Form submitted successfully!')} />
          </div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="max-w-3xl">
            <Button variant="hero" size="lg" className="w-full" onClick={() => setShowForm(true)}>
              <ClipboardList className="w-5 h-5" />{module.progress > 0 ? 'Continue Form' : 'Start Form'}
            </Button>
          </motion.div>
        )}
      </>
    );
  }

  // Video / PDF modules
  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:gap-8">
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="lg:col-span-3">
          <Card variant="elevated" className="overflow-hidden">
            {module.contentType === 'pdf' ? (
              <div className="aspect-video bg-secondary relative flex items-center justify-center">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20" />
                <motion.button whileTap={{ scale: 0.95 }} onClick={handleStartTraining} className="relative z-10 w-20 h-20 rounded-full flex items-center justify-center bg-gradient-to-br from-primary to-accent shadow-glow">
                  <BookOpen className="w-8 h-8 text-primary-foreground" />
                </motion.button>
                <div className="absolute top-4 left-4"><Badge variant="secondary" className="bg-background/80 backdrop-blur-sm"><FileText className="w-3 h-3 mr-1" />PDF Document</Badge></div>
                <div className="absolute bottom-4 right-4"><Badge variant="secondary" className="bg-background/80 backdrop-blur-sm"><Clock className="w-3 h-3 mr-1" />{module.duration}</Badge></div>
              </div>
            ) : (
              <VideoPlayer
                src={module.videoUrl}
                onProgress={(percent) => setVideoProgress(percent)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => { setIsPlaying(false); setContentCompleted(true); toast.success('Video completed! Take the quiz to finish the module.'); }}
              />
            )}
            {videoProgress > 0 && (
              <div className="px-4 py-2 bg-secondary/50"><Progress value={videoProgress} size="sm" status="gradient" /></div>
            )}
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-2 space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2"><Badge variant="secondary">{module.category}</Badge></div>
            <h2 className="text-xl md:text-2xl font-bold text-foreground mb-2">{module.title}</h2>
            <p className="text-muted-foreground">{module.description}</p>
          </div>
          <div className="flex flex-wrap gap-2 md:grid md:grid-cols-3 md:gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted md:hidden"><Clock className="w-4 h-4 text-primary" /><span className="text-sm font-medium text-foreground">{module.duration}</span></div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted md:hidden"><HelpCircle className="w-4 h-4 text-primary" /><span className="text-sm font-medium text-foreground">{module.questionsCount} Questions</span></div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted md:hidden"><CheckCircle2 className="w-4 h-4 text-primary" /><span className="text-sm font-medium text-foreground">{module.progress}%</span></div>
            <Card variant="glass" className="hidden md:block text-center p-4"><Clock className="w-5 h-5 mx-auto mb-1 text-primary" /><p className="text-lg font-semibold text-foreground">{module.duration}</p><p className="text-xs text-muted-foreground">Duration</p></Card>
            <Card variant="glass" className="hidden md:block text-center p-4"><HelpCircle className="w-5 h-5 mx-auto mb-1 text-primary" /><p className="text-lg font-semibold text-foreground">{module.questionsCount}</p><p className="text-xs text-muted-foreground">Questions</p></Card>
            <Card variant="glass" className="hidden md:block text-center p-4"><CheckCircle2 className="w-5 h-5 mx-auto mb-1 text-primary" /><p className="text-lg font-semibold text-foreground">{module.progress}%</p><p className="text-xs text-muted-foreground">Progress</p></Card>
          </div>
          <div className="space-y-3">
            {contentCompleted && module.questions && !showQuiz ? (
              <Button variant="hero" size="lg" className="w-full" onClick={() => setShowQuiz(true)}>
                <HelpCircle className="w-5 h-5" />Take Quiz ({module.questions.length} Questions)
              </Button>
            ) : !showQuiz ? (
              <Button variant="hero" size="lg" className="w-full" onClick={handleStartTraining}>
                {module.contentType === 'pdf' ? (<><BookOpen className="w-5 h-5" />{module.progress > 0 ? 'Continue Reading' : 'Start Reading'}</>) : (<><Play className="w-5 h-5" />{module.progress > 0 ? 'Continue Training' : 'Start Training'}</>)}
              </Button>
            ) : null}
          </div>
        </motion.div>
      </div>

      {showQuiz && module.questions && (
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="max-w-3xl">
          <h3 className="font-semibold text-foreground mb-3">Assessment</h3>
          <ModuleQuiz questions={module.questions} moduleTitle={module.title} onComplete={(score, total) => toast.success(`Quiz complete: ${score}/${total}`)} onRetry={() => {}} />
        </motion.section>
      )}

      {!showQuiz && (
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="max-w-3xl">
          <h3 className="font-semibold text-foreground mb-3">What You'll Learn</h3>
          <Card variant="glass">
            <CardContent className="p-4 md:p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {['Safety protocols and guidelines', 'Proper equipment operation techniques', 'Emergency procedures', 'Best practices for your role'].map((item, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0"><CheckCircle2 className="w-4 h-4 text-success" /></div>
                    <span className="text-sm text-foreground">{item}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.section>
      )}
    </>
  );
}
