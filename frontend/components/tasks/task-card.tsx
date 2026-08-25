'use client';

import Link from 'next/link';
import { Sparkles, Clock, User, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { PriorityBadge, CategoryBadge, SkillBadge } from './skill-badge';
import { timeAgo } from '@/lib/utils';
import type { Task } from '@/types';

export function TaskCard({ task, compact = false }: { task: Task; compact?: boolean }) {
  return (
    <Link href={`/tasks/${task._id}`} className="block">
      <Card className="transition-all hover:border-primary/50 hover:shadow-md">
        <CardContent className={compact ? 'p-3' : 'p-4'}>
          <div className="mb-2 flex items-start justify-between gap-2">
            <h3 className={compact ? 'text-sm font-medium line-clamp-2' : 'text-base font-semibold leading-tight'}>
              {task.title}
            </h3>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </div>

          {!compact && (
            <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">{task.description}</p>
          )}

          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <PriorityBadge priority={task.priority} />
            <CategoryBadge category={task.category} />
            {task.matchScore > 0 && (
              <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {task.matchScore}% match
              </span>
            )}
          </div>

          {task.suggestedSkills.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1">
              {task.suggestedSkills.slice(0, 4).map((skill) => (
                <SkillBadge key={skill} skill={skill} />
              ))}
              {task.suggestedSkills.length > 4 && (
                <span className="text-xs text-muted-foreground">+{task.suggestedSkills.length - 4}</span>
              )}
            </div>
          )}

          {task.aiNotes && !compact && (
            <div className="mt-3 flex gap-2 rounded-md bg-amber-500/5 p-2 text-xs text-amber-900 dark:text-amber-200">
              <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <p className="line-clamp-2">{task.aiNotes}</p>
            </div>
          )}

          <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-3">
              {task.assignedTo && (
                <span className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {task.assignedTo.name}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {timeAgo(task.createdAt)}
              </span>
            </div>
            {task.aiConfidenceScore > 0 && (
              <span className="flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                {Math.round(task.aiConfidenceScore * 100)}%
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
