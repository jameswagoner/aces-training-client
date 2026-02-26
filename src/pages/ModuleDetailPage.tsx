import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Clock,
  Play,
  CheckCircle2,
  HelpCircle,
  FileText,
  BookOpen,
  ClipboardList,
  Loader2,
} from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { ModuleDetailSkeleton } from '@/components/skeletons/ModuleDetailSkeleton';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { VideoPlayer } from '@/components/video-player';
import { ModuleQuiz } from '@/components/ModuleQuiz';
import { ModuleForm } from '@/components/ModuleForm';
import { useModuleDetail } from '@/hooks/use-module-detail';
import { useSignedUrl } from '@/hooks/use-signed-url';
import { useStartModule, useReportProgress, useSubmitQuiz, useCompleteModule } from '@/hooks/use-module-mutations';
import { toast } from 'sonner';

export default function ModuleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [, setIsPlaying] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [contentCompleted, setContentCompleted] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const { data: module, isLoading, isError, refetch: refetchModule } = useModuleDetail(id!);
  const { data: videoUrl, refetch: fetchVideoUrl } = useSignedUrl(id!, 'video');
  const { refetch: fetchPdfUrl } = useSignedUrl(id!, 'pdf');
  const startModule = useStartModule(id!);
  const reportProgress = useReportProgress(id!);
  const submitQuiz = useSubmitQuiz(id!);
  const completeModule = useCompleteModule(id!);

  const handleStartTraining = async () => {
    // Start module lifecycle if pending
    if (module?.status === 'pending') {
      await startModule.mutateAsync();
    }

    if (module?.contentType === 'pdf') {
      const { data: url } = await fetchPdfUrl();
      if (url) {
        window.open(url, '_blank');
      }
    } else if (module?.contentType === 'video') {
      await fetchVideoUrl();
      // videoUrl will be populated from useSignedUrl data after refetch
    }
  };

  const handleStartForm = async () => {
    if (module?.status === 'pending') {
      await startModule.mutateAsync();
    }
    setShowForm(true);
  };

  if (isLoading) {
    return (
      <AppLayout title="Module">
        <ModuleDetailSkeleton />
      </AppLayout>
    );
  }

  if (isError || !module) {
    return (
      <AppLayout title="Module">
        <ErrorState
          message="Failed to load module"
          onRetry={() => refetchModule()}
        />
      </AppLayout>
    );
  }

  const headerLeft = (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => navigate('/training')}
      className="-ml-2"
    >
      <ArrowLeft className="w-5 h-5" />
      Back
    </Button>
  );

  return (
    <AppLayout title="" headerLeft={headerLeft}>

      <main className="px-3 py-4 md:px-6 lg:px-8 max-w-5xl mx-auto space-y-4 lg:space-y-6 overflow-hidden">
        {/* Form modules get a different layout */}
        {module.contentType === 'form' && module.formDefinition ? (
          <>
            {/* Form Header */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-3xl"
            >
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge variant="secondary">{module.category}</Badge>
                <Badge variant="secondary" className="gap-1">
                  <ClipboardList className="w-3 h-3" />
                  Form
                </Badge>
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-foreground mb-2">
                {module.title}
              </h2>
              <p className="text-muted-foreground mb-4">{module.description}</p>

              <div className="flex flex-wrap gap-2 mb-6">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted">
                  <Clock className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium text-foreground">{module.duration}</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted">
                  <ClipboardList className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium text-foreground">{module.formDefinition.fields.filter(f => f.type === 'section').length} Sections</span>
                </div>
              </div>
            </motion.div>

            {/* Form Content */}
            {showForm ? (
              <div className="max-w-3xl">
                <ModuleForm
                  formDefinition={module.formDefinition}
                  moduleId={id!}
                  onComplete={async () => {
                    await completeModule.mutateAsync();
                    toast.success('Form submitted successfully!');
                  }}
                />
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="max-w-3xl"
              >
                <Button
                  variant="hero"
                  size="lg"
                  className="w-full"
                  onClick={handleStartForm}
                  disabled={startModule.isPending}
                >
                  {startModule.isPending ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <ClipboardList className="w-5 h-5" />
                      {module.progress > 0 ? 'Continue Form' : 'Start Form'}
                    </>
                  )}
                </Button>
              </motion.div>
            )}
          </>
        ) : (
          <>
            {/* Two Column Layout on Desktop for video/pdf */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:gap-8">
              {/* Video Player - Larger on Desktop */}
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="lg:col-span-3"
              >
                <Card variant="elevated" className="overflow-hidden">
                  {module.contentType === 'pdf' ? (
                    <div className="aspect-video bg-secondary relative flex items-center justify-center">
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20" />
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={handleStartTraining}
                        disabled={startModule.isPending}
                        className="relative z-10 w-20 h-20 rounded-full flex items-center justify-center bg-gradient-to-br from-primary to-accent shadow-glow"
                      >
                        {startModule.isPending ? (
                          <Loader2 className="w-8 h-8 text-primary-foreground animate-spin" />
                        ) : (
                          <BookOpen className="w-8 h-8 text-primary-foreground" />
                        )}
                      </motion.button>
                      <div className="absolute top-4 left-4">
                        <Badge variant="secondary" className="bg-background/80 backdrop-blur-sm">
                          <FileText className="w-3 h-3 mr-1" />
                          PDF Document
                        </Badge>
                      </div>
                      <div className="absolute bottom-4 right-4">
                        <Badge variant="secondary" className="bg-background/80 backdrop-blur-sm">
                          <Clock className="w-3 h-3 mr-1" />
                          {module.duration}
                        </Badge>
                      </div>
                    </div>
                  ) : (
                    videoUrl ? (
                      <VideoPlayer
                        src={videoUrl}
                        title={module.title}
                        onProgress={(percent) => {
                          setVideoProgress(percent);
                          reportProgress('video', percent);
                        }}
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                        onEnded={() => {
                          setIsPlaying(false);
                          setContentCompleted(true);
                          toast.success('Video completed! Take the quiz to finish the module.');
                        }}
                      />
                    ) : (
                      <div className="aspect-video bg-secondary relative flex items-center justify-center">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20" />
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={handleStartTraining}
                          disabled={startModule.isPending}
                          className="relative z-10 w-20 h-20 rounded-full flex items-center justify-center bg-gradient-to-br from-primary to-accent shadow-glow"
                        >
                          {startModule.isPending ? (
                            <Loader2 className="w-8 h-8 text-primary-foreground animate-spin" />
                          ) : (
                            <Play className="w-8 h-8 text-primary-foreground" />
                          )}
                        </motion.button>
                      </div>
                    )
                  )}

                  {videoProgress > 0 && (
                    <div className="px-4 py-2 bg-secondary/50">
                      <Progress value={videoProgress} size="sm" status="gradient" />
                    </div>
                  )}
                </Card>
              </motion.div>

              {/* Module Info - Sidebar on Desktop */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="lg:col-span-2 space-y-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Badge variant="secondary">{module.category}</Badge>
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-foreground mb-2">
                    {module.title}
                  </h2>
                  <p className="text-muted-foreground">{module.description}</p>
                </div>

                <div className="flex flex-wrap gap-2 md:grid md:grid-cols-3 md:gap-3">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted md:hidden">
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-foreground">{module.duration}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted md:hidden">
                    <HelpCircle className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-foreground">{module.questionsCount} Questions</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted md:hidden">
                    <CheckCircle2 className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-foreground">{module.progress}%</span>
                  </div>

                  <Card variant="glass" className="hidden md:block text-center p-4">
                    <Clock className="w-5 h-5 mx-auto mb-1 text-primary" />
                    <p className="text-lg font-semibold text-foreground">{module.duration}</p>
                    <p className="text-xs text-muted-foreground">Duration</p>
                  </Card>
                  <Card variant="glass" className="hidden md:block text-center p-4">
                    <HelpCircle className="w-5 h-5 mx-auto mb-1 text-primary" />
                    <p className="text-lg font-semibold text-foreground">{module.questionsCount}</p>
                    <p className="text-xs text-muted-foreground">Questions</p>
                  </Card>
                  <Card variant="glass" className="hidden md:block text-center p-4">
                    <CheckCircle2 className="w-5 h-5 mx-auto mb-1 text-primary" />
                    <p className="text-lg font-semibold text-foreground">{module.progress}%</p>
                    <p className="text-xs text-muted-foreground">Progress</p>
                  </Card>
                </div>

                <div className="space-y-3">
                  {contentCompleted && module.questions && !showQuiz ? (
                    <Button
                      variant="hero"
                      size="lg"
                      className="w-full"
                      onClick={() => setShowQuiz(true)}
                    >
                      <HelpCircle className="w-5 h-5" />
                      Take Quiz ({module.questions.length} Questions)
                    </Button>
                  ) : !showQuiz ? (
                    <Button
                      variant="hero"
                      size="lg"
                      className="w-full"
                      onClick={handleStartTraining}
                      disabled={startModule.isPending}
                    >
                      {startModule.isPending ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Starting...
                        </>
                      ) : module.contentType === 'pdf' ? (
                        <>
                          <BookOpen className="w-5 h-5" />
                          {module.progress > 0 ? 'Continue Reading' : 'Start Reading'}
                        </>
                      ) : (
                        <>
                          <Play className="w-5 h-5" />
                          {module.progress > 0 ? 'Continue Training' : 'Start Training'}
                        </>
                      )}
                    </Button>
                  ) : null}
                </div>
              </motion.div>
            </div>

            {/* Quiz Section */}
            {showQuiz && module.questions && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="max-w-3xl"
              >
                <h3 className="font-semibold text-foreground mb-3">Assessment</h3>
                <ModuleQuiz
                  questions={module.questions}
                  moduleTitle={module.title}
                  onComplete={async (passed: boolean, score: number, total: number) => {
                    if (passed) {
                      await completeModule.mutateAsync();
                      toast.success(`Quiz passed! ${score}/${total}`);
                    }
                  }}
                  onRetry={() => {}}
                  onSubmit={async (answers: Record<string, number>) => {
                    const result = await submitQuiz.mutateAsync(answers);
                    return result;
                  }}
                  isSubmitting={submitQuiz.isPending}
                />
              </motion.section>
            )}

            {/* What You'll Learn */}
            {!showQuiz && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="max-w-3xl"
              >
                <h3 className="font-semibold text-foreground mb-3">What You'll Learn</h3>
                <Card variant="glass">
                  <CardContent className="p-4 md:p-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        'Safety protocols and guidelines',
                        'Proper equipment operation techniques',
                        'Emergency procedures',
                        'Best practices for your role',
                      ].map((item, index) => (
                        <div key={index} className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0">
                            <CheckCircle2 className="w-4 h-4 text-success" />
                          </div>
                          <span className="text-sm text-foreground">{item}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.section>
            )}
          </>
        )}
      </main>
    </AppLayout>
  );
}
