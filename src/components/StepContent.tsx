import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  BookOpen,
  FileText,
  Clock,
  ClipboardList,
  HelpCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { VideoPlayer } from '@/components/VideoPlayer';
import { ModuleQuiz } from '@/components/ModuleQuiz';
import { ModuleForm } from '@/components/ModuleForm';
import { ModuleStep } from '@/types/training';
import { toast } from 'sonner';

interface StepContentProps {
  step: ModuleStep;
  onStepComplete: () => void;
}

export function StepContent({ step, onStepComplete }: StepContentProps) {
  const [videoProgress, setVideoProgress] = useState(0);
  const [contentCompleted, setContentCompleted] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [quizResults, setQuizResults] = useState<{ score: number; total: number } | null>(null);

  const hasQuiz = step.questions && step.questions.length > 0;

  const handleContentFinished = () => {
    setContentCompleted(true);
    if (!hasQuiz) {
      // No quiz, step is done
    }
  };

  const handleStartReading = () => {
    toast.success('Opening PDF document...');
    const interval = setInterval(() => {
      setVideoProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          handleContentFinished();
          return 100;
        }
        return prev + 10;
      });
    }, 800);
  };

  const handleStartTraining = () => {
    setIsPlaying(true);
    toast.success('Training started!');
    const interval = setInterval(() => {
      setVideoProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsPlaying(false);
          handleContentFinished();
          return 100;
        }
        return prev + 5;
      });
    }, 500);
  };

  const handleQuizComplete = (score: number, total: number) => {
    const passed = score >= Math.ceil(total * 0.8);
    if (passed) {
      setQuizResults({ score, total });
    }
  };

  const handleFormComplete = () => {
    toast.success('Form submitted successfully!');
    onStepComplete();
  };

  // --- Form step ---
  if (step.contentType === 'form' && step.formDefinition) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Badge variant="secondary" className="gap-1">
            <ClipboardList className="w-3 h-3" />
            Form
          </Badge>
          {step.duration && (
            <Badge variant="secondary" className="gap-1">
              <Clock className="w-3 h-3" />
              {step.duration}
            </Badge>
          )}
        </div>

        {showForm ? (
          <ModuleForm formDefinition={step.formDefinition} onComplete={handleFormComplete} />
        ) : (
          <Button variant="hero" size="lg" className="w-full" onClick={() => setShowForm(true)}>
            <ClipboardList className="w-5 h-5" />
            Start Form
          </Button>
        )}
      </div>
    );
  }

  // --- Video / PDF step ---
  return (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
        <Card variant="elevated" className="overflow-hidden">
          {step.contentType === 'pdf' ? (
            <div className="aspect-video bg-secondary relative flex items-center justify-center">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20" />
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleStartReading}
                className="relative z-10 w-20 h-20 rounded-full flex items-center justify-center bg-gradient-to-br from-primary to-accent shadow-glow"
              >
                <BookOpen className="w-8 h-8 text-primary-foreground" />
              </motion.button>
              <div className="absolute top-4 left-4">
                <Badge variant="secondary" className="bg-background/80 backdrop-blur-sm">
                  <FileText className="w-3 h-3 mr-1" />
                  PDF Document
                </Badge>
              </div>
            </div>
          ) : (
            <VideoPlayer
              src={step.videoUrl}
              onProgress={(percent) => setVideoProgress(percent)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => {
                setIsPlaying(false);
                handleContentFinished();
                if (hasQuiz) {
                  toast.success('Video completed! Take the quiz to continue.');
                }
              }}
            />
          )}

          {videoProgress > 0 && step.contentType !== 'pdf' && (
            <div className="px-4 py-2 bg-secondary/50">
              <Progress value={videoProgress} size="sm" status="gradient" />
            </div>
          )}
        </Card>
      </motion.div>

      {/* Action buttons */}
      {contentCompleted && hasQuiz && !showQuiz && (
        <Button variant="hero" size="lg" className="w-full" onClick={() => setShowQuiz(true)}>
          <HelpCircle className="w-5 h-5" />
          Take Quiz ({step.questions!.length} Questions)
        </Button>
      )}

      {contentCompleted && !hasQuiz && (
        <Button variant="hero" size="lg" className="w-full" onClick={onStepComplete}>
          <CheckCircle2 className="w-5 h-5" />
          Mark Complete & Continue
        </Button>
      )}

      {!contentCompleted && !isPlaying && step.contentType === 'pdf' && (
        <Button variant="hero" size="lg" className="w-full" onClick={handleStartReading}>
          <BookOpen className="w-5 h-5" />
          Start Reading
        </Button>
      )}

      {!contentCompleted && !isPlaying && step.contentType === 'video' && (
        <Button variant="hero" size="lg" className="w-full" onClick={handleStartTraining}>
          <Play className="w-5 h-5" />
          Start Video
        </Button>
      )}

      {/* Quiz */}
      {showQuiz && !quizResults && step.questions && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h3 className="font-semibold text-foreground mb-3">Assessment</h3>
          <ModuleQuiz
            questions={step.questions}
            moduleTitle={step.title}
            onComplete={handleQuizComplete}
            onRetry={() => {}}
          />
        </motion.div>
      )}

      {/* Step Completion */}
      {quizResults && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card variant="elevated">
            <CardContent className="p-6 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-success/20 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-success" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-foreground">Step Complete!</h3>
                <p className="text-muted-foreground text-sm mt-1">
                  You scored {quizResults.score} out of {quizResults.total} ({Math.round((quizResults.score / quizResults.total) * 100)}%)
                </p>
              </div>
              <Button variant="hero" size="lg" className="w-full" onClick={onStepComplete}>
                Continue to Next Step
                <ArrowRight className="w-5 h-5" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
