import { Clock, Download, CheckCircle2, AlertCircle, PlayCircle, FileText, ClipboardList } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { TrainingModule } from '@/types/training';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface ModuleCardProps {
  module: TrainingModule;
  onClick?: () => void;
}

const statusConfig = {
  pending: { badge: 'pending', label: 'Not Started', icon: PlayCircle },
  in_progress: { badge: 'progress', label: 'In Progress', icon: PlayCircle },
  complete: { badge: 'complete', label: 'Complete', icon: CheckCircle2 },
  overdue: { badge: 'overdue', label: 'Overdue', icon: AlertCircle },
} as const;

export function ModuleCard({ module, onClick }: ModuleCardProps) {
  const status = statusConfig[module.status];
  const StatusIcon = status.icon;
  
  // Use contextual icon based on content type
  const DisplayIcon = module.contentType === 'form' && module.status !== 'complete'
    ? ClipboardList
    : module.contentType === 'pdf' && module.status !== 'complete' 
      ? FileText 
      : StatusIcon;

  return (
    <Card
      variant="interactive"
      onClick={onClick}
      className={cn(
        'border-l-4 h-full',
        module.status === 'complete' && 'border-l-success',
        module.status === 'in_progress' && 'border-l-warning',
        module.status === 'overdue' && 'border-l-danger',
        module.status === 'pending' && 'border-l-muted-foreground'
      )}
    >
      <CardContent className="p-4 h-full flex flex-col">
        {/* Top section: Icon + Title/Category */}
        <div className="flex items-start gap-4 mb-3">
          {/* Status Icon */}
          <div
            className={cn(
              'flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center',
              module.status === 'complete' && 'bg-success/20',
              module.status === 'in_progress' && 'bg-warning/20',
              module.status === 'overdue' && 'bg-danger/20',
              module.status === 'pending' && 'bg-muted'
            )}
          >
            <DisplayIcon
              className={cn(
                'w-6 h-6',
                module.status === 'complete' && 'text-success',
                module.status === 'in_progress' && 'text-warning',
                module.status === 'overdue' && 'text-danger',
                module.status === 'pending' && 'text-muted-foreground'
              )}
            />
          </div>

          {/* Title & Category */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-semibold text-foreground leading-tight line-clamp-2">
                {module.title}
              </h3>
              {module.isDownloaded && (
                <Download className="w-4 h-4 text-success flex-shrink-0" />
              )}
            </div>
            <p className="text-sm text-muted-foreground line-clamp-1">
              {module.category}
            </p>
          </div>
        </div>

        {/* Progress bar section - fixed height for consistency */}
        <div className="h-10 mb-3">
          {module.status === 'in_progress' && (
            <>
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>Progress</span>
                <span>{module.progress}%</span>
              </div>
              <Progress value={module.progress} size="sm" status="warning" />
            </>
          )}
        </div>

        {/* Footer - full width, pushed to bottom */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-auto">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              {module.contentType === 'form' ? (
                <ClipboardList className="w-4 h-4" />
              ) : module.contentType === 'pdf' ? (
                <FileText className="w-4 h-4" />
              ) : (
                <Clock className="w-4 h-4" />
              )}
              {module.duration}
            </span>
            {module.dueDate && module.status !== 'complete' && (
              <span className={cn(module.status === 'overdue' && 'text-danger')}>
                Due {new Date(module.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>
            )}
          </div>
          <Badge variant={status.badge as any} size="sm">
            {status.label}
          </Badge>
        </div>
      </CardContent>
      </Card>
  );
}
