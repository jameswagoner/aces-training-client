import { cn } from '@/lib/utils';
import { CheckCircle2, Play, FileText, ClipboardList } from 'lucide-react';
import { ContentType } from '@/types/training';
import { Progress } from '@/components/ui/progress';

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

export function StepIndicator({ steps, currentStepIndex, completedSteps }: StepIndicatorProps) {
  const completedCount = completedSteps.size;
  const progressPercent = steps.length > 0 ? (completedCount / steps.length) * 100 : 0;
  const currentStep = steps[currentStepIndex];
  const Icon = currentStep ? stepIcon(currentStep.contentType) : Play;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={cn(
            'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0',
            'bg-primary text-primary-foreground'
          )}>
            <Icon className="w-3.5 h-3.5" />
          </div>
          <span className="text-sm font-medium text-foreground">
            Step {currentStepIndex + 1} of {steps.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-success" />
          <span className="text-xs text-muted-foreground">
            {completedCount} completed
          </span>
        </div>
      </div>
      <Progress value={progressPercent} size="sm" status="gradient" />
    </div>
  );
}
