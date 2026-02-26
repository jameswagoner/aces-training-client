import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, ArrowRight, RotateCcw, Trophy, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { QuizQuestion } from '@/types/training';
import { cn } from '@/lib/utils';

interface ModuleQuizProps {
  questions: QuizQuestion[];
  moduleTitle: string;
  onComplete: (passed: boolean, score: number, total: number) => void;
  onRetry: () => void;
  onSubmit: (answers: Record<string, number>) => Promise<{ passed: boolean; score: number; total_questions: number; correct_answers: number }>;
  isSubmitting: boolean;
}

export function ModuleQuiz({ questions, moduleTitle, onComplete, onRetry, onSubmit, isSubmitting }: ModuleQuizProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showResults, setShowResults] = useState(false);
  const [quizResult, setQuizResult] = useState<{ passed: boolean; score: number; total_questions: number; correct_answers: number } | null>(null);

  const question = questions[currentIndex];
  const progressPercent = showResults ? 100 : (currentIndex / questions.length) * 100;
  const isLastQuestion = currentIndex === questions.length - 1;

  const handleSelect = (index: number) => {
    setSelectedAnswer(index);
  };

  const handleSubmitQuiz = async (finalAnswers: Record<string, number>) => {
    const result = await onSubmit(finalAnswers);
    setQuizResult(result);
    setShowResults(true);
    onComplete(result.passed, result.correct_answers, result.total_questions);
  };

  const handleNext = () => {
    if (selectedAnswer === null) return;

    const updatedAnswers = { ...answers, [question.id]: selectedAnswer };
    setAnswers(updatedAnswers);

    if (!isLastQuestion) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAnswer(null);
    } else {
      handleSubmitQuiz(updatedAnswers);
    }
  };

  const handleRetry = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setAnswers({});
    setShowResults(false);
    setQuizResult(null);
    onRetry();
  };

  if (showResults && quizResult) {
    const scorePercent = quizResult.score;
    const passed = quizResult.passed;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card variant="elevated">
          <CardContent className="p-6 text-center space-y-4">
            <div className={cn(
              'w-16 h-16 mx-auto rounded-full flex items-center justify-center',
              passed ? 'bg-success/20' : 'bg-danger/20'
            )}>
              {passed ? (
                <Trophy className="w-8 h-8 text-success" />
              ) : (
                <XCircle className="w-8 h-8 text-danger" />
              )}
            </div>

            <div>
              <h3 className="text-xl font-bold text-foreground">
                {passed ? 'Great job!' : 'Not quite'}
              </h3>
              <p className="text-muted-foreground text-sm mt-1">
                {passed
                  ? 'You passed the assessment!'
                  : 'You need 80% to pass. Review the material and try again.'}
              </p>
            </div>

            <div className="text-4xl font-bold text-foreground">
              {scorePercent}%
            </div>
            <p className="text-sm text-muted-foreground">
              {quizResult.correct_answers} of {quizResult.total_questions} correct
            </p>

            <div className="pt-2 space-y-2">
              {!passed && (
                <Button variant="hero" size="lg" className="w-full" onClick={handleRetry}>
                  <RotateCcw className="w-5 h-5" />
                  Try Again
                </Button>
              )}
              {passed && (
                <Button variant="hero" size="lg" className="w-full" onClick={() => onComplete(quizResult.passed, quizResult.correct_answers, quizResult.total_questions)}>
                  <CheckCircle2 className="w-5 h-5" />
                  Complete Module
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Progress header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">
            Question {currentIndex + 1} of {questions.length}
          </p>
          <p className="text-sm font-medium text-muted-foreground">
            {Math.round(progressPercent)}%
          </p>
        </div>
        <Progress value={progressPercent} size="sm" status="gradient" />
      </div>

      {/* Question card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={question.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          <Card variant="elevated">
            <CardContent className="p-4 md:p-6 space-y-4">
              <h3 className="font-semibold text-foreground text-base md:text-lg leading-snug">
                {question.question}
              </h3>

              {/* Options */}
              <div className="space-y-2">
                {question.options.map((option, index) => {
                  const isSelected = selectedAnswer === index;

                  let optionStyle = 'border-border bg-background hover:border-primary/50 hover:bg-primary/5';
                  if (isSelected) {
                    optionStyle = 'border-primary bg-primary/10 ring-2 ring-primary/20';
                  }

                  return (
                    <motion.button
                      key={index}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSelect(index)}
                      className={cn(
                        'w-full text-left p-3 md:p-4 rounded-xl border-2 transition-all flex items-center gap-3',
                        optionStyle
                      )}
                    >
                      <span className={cn(
                        'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 border-2',
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-muted-foreground/30 text-muted-foreground'
                      )}>
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {option}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Action button */}
      <div>
        <Button
          variant="hero"
          size="lg"
          className="w-full"
          disabled={selectedAnswer === null || isSubmitting}
          onClick={handleNext}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Submitting...
            </>
          ) : isLastQuestion ? (
            'Submit Quiz'
          ) : (
            <>
              Next Question
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
