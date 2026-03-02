import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, ArrowRight, RotateCcw, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { QuizQuestion } from '@/types/training';
import { cn } from '@/lib/utils';

interface ModuleQuizProps {
  questions: QuizQuestion[];
  moduleTitle: string;
  onComplete: (score: number, total: number) => void;
  onRetry: () => void;
}

export function ModuleQuiz({ questions, moduleTitle, onComplete, onRetry }: ModuleQuizProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [showResults, setShowResults] = useState(false);

  const question = questions[currentIndex];
  const progressPercent = ((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100;
  const isCorrect = selectedAnswer === question?.correctAnswer;
  const passed = correctCount >= Math.ceil(questions.length * 0.8);

  const handleSelect = (index: number) => {
    if (isAnswered) return;
    setSelectedAnswer(index);
  };

  const handleConfirm = () => {
    if (selectedAnswer === null) return;
    setIsAnswered(true);
    if (selectedAnswer === question.correctAnswer) {
      setCorrectCount((prev) => prev + 1);
    }
    // Auto-advance after 1 second
    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex((prev) => prev + 1);
        setSelectedAnswer(null);
        setIsAnswered(false);
      } else {
        const finalScore = selectedAnswer === question.correctAnswer ? correctCount + 1 : correctCount;
        setShowResults(true);
        onComplete(finalScore, questions.length);
      }
    }, 1000);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setIsAnswered(false);
    } else {
      const finalScore = correctCount + (isCorrect ? 0 : 0); // already counted
      setShowResults(true);
      onComplete(finalScore, questions.length);
    }
  };

  const handleRetry = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setIsAnswered(false);
    setCorrectCount(0);
    setShowResults(false);
    onRetry();
  };

  if (showResults) {
    const scorePercent = Math.round((correctCount / questions.length) * 100);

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
              {correctCount} of {questions.length} correct
            </p>

            <div className="pt-2 space-y-2">
              {!passed && (
                <Button variant="hero" size="lg" className="w-full" onClick={handleRetry}>
                  <RotateCcw className="w-5 h-5" />
                  Try Again
                </Button>
              )}
              {passed && (
                <Button variant="hero" size="lg" className="w-full" onClick={() => onComplete(correctCount, questions.length)}>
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
                  const isCorrectOption = index === question.correctAnswer;

                  let optionStyle = 'border-border bg-background hover:border-primary/50 hover:bg-primary/5';
                  if (isAnswered) {
                    if (isCorrectOption) {
                      optionStyle = 'border-success bg-success/10';
                    } else if (isSelected && !isCorrectOption) {
                      optionStyle = 'border-danger bg-danger/10';
                    } else {
                      optionStyle = 'border-border bg-background opacity-50';
                    }
                  } else if (isSelected) {
                    optionStyle = 'border-primary bg-primary/10 ring-2 ring-primary/20';
                  }

                  return (
                    <motion.button
                      key={index}
                      type="button"
                      whileTap={!isAnswered ? { scale: 0.98 } : {}}
                      onClick={() => handleSelect(index)}
                      disabled={isAnswered}
                      className={cn(
                        'w-full text-left p-3 md:p-4 rounded-xl border-2 transition-all flex items-center gap-3',
                        optionStyle
                      )}
                    >
                      <span className={cn(
                        'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 border-2',
                        isAnswered && isCorrectOption
                          ? 'border-success bg-success text-success-foreground'
                          : isAnswered && isSelected && !isCorrectOption
                          ? 'border-danger bg-danger text-danger-foreground'
                          : isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-muted-foreground/30 text-muted-foreground'
                      )}>
                        {isAnswered && isCorrectOption ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : isAnswered && isSelected && !isCorrectOption ? (
                          <XCircle className="w-4 h-4" />
                        ) : (
                          String.fromCharCode(65 + index)
                        )}
                      </span>
                      <span className={cn(
                        'text-sm font-medium',
                        isAnswered && isCorrectOption ? 'text-success' : 'text-foreground'
                      )}>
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
        {!isAnswered ? (
          <Button
            variant="hero"
            size="lg"
            className="w-full"
            disabled={selectedAnswer === null}
            onClick={handleConfirm}
          >
            Confirm Answer
          </Button>
        ) : (
          <Button
            variant="hero"
            size="lg"
            className="w-full"
            onClick={handleNext}
          >
            {currentIndex < questions.length - 1 ? (
              <>
                Next Question
                <ArrowRight className="w-5 h-5" />
              </>
            ) : (
              'See Results'
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
