import { cn } from '@/lib/utils';
import { CheckCircle2, Play, FileText, ClipboardList } from 'lucide-react';
import { ContentType } from '@/types/training';

interface Step {
  id: string;
  title: string;
  contentType: ContentType;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStepIndex: number;
  completedSteps: Set<string>;
  onStepClick?: (index: number) => void;
}

const stepIcon = (type: ContentType) => {
  switch (type) {
    case 'video': return Play;
    case 'pdf': return FileText;
    case 'form': return ClipboardList;
  }
};

export function StepIndicator({ steps, currentStepIndex, completedSteps, onStepClick }: StepIndicatorProps) {
  return (
    <div className="flex items-center gap-1 w-full overflow-x-auto hide-scrollbar py-1">
      {steps.map((step, index) => {
        const isCompleted = completedSteps.has(step.id);
        const isCurrent = index === currentStepIndex;
        const isAccessible = index <= currentStepIndex || isCompleted;
        const Icon = stepIcon(step.contentType);

        return (
          <div key={step.id} className="flex items-center flex-1 min-w-0">
            {/* Step dot/icon */}
            <button
              type="button"
              disabled={!isAccessible}
              onClick={() => isAccessible && onStepClick?.(index)}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-lg transition-all w-full min-w-0',
                isCurrent && 'bg-primary/10 border border-primary/30',
                !isCurrent && isCompleted && 'bg-success/10',
                !isCurrent && !isCompleted && 'opacity-50',
                isAccessible && 'cursor-pointer hover:bg-primary/5',
                !isAccessible && 'cursor-not-allowed'
              )}
            >
              <div
                className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-colors',
                  isCurrent && 'bg-primary text-primary-foreground',
                  !isCurrent && isCompleted && 'bg-success text-success-foreground',
                  !isCurrent && !isCompleted && 'bg-muted text-muted-foreground'
                )}
              >
                {isCompleted && !isCurrent ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Icon className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="min-w-0 text-left hidden sm:block">
                <p className={cn(
                  'text-xs font-medium truncate',
                  isCurrent ? 'text-primary' : isCompleted ? 'text-success' : 'text-muted-foreground'
                )}>
                  Step {index + 1}
                </p>
                <p className="text-xs text-muted-foreground truncate">{step.title}</p>
              </div>
            </button>

            {/* Connector line */}
            {index < steps.length - 1 && (
              <div
                className={cn(
                  'h-0.5 w-4 flex-shrink-0 mx-0.5',
                  isCompleted ? 'bg-success' : 'bg-border'
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
