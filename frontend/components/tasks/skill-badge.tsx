import { cn } from '@/lib/utils';
import type { Priority, Category, Status } from '@/types';

const PRIORITY_STYLES: Record<Priority, string> = {
  low: 'priority-low',
  medium: 'priority-medium',
  high: 'priority-high',
  critical: 'priority-critical',
};

const CATEGORY_STYLES: Record<Category, string> = {
  bug: 'cat-bug',
  feature: 'cat-feature',
  support: 'cat-support',
  documentation: 'cat-documentation',
  other: 'cat-other',
};

const CATEGORY_ICONS: Record<Category, string> = {
  bug: '🐛',
  feature: '✨',
  support: '💬',
  documentation: '📚',
  other: '📋',
};

export function PriorityBadge({ priority, className }: { priority: Priority; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium uppercase tracking-wide',
        PRIORITY_STYLES[priority],
        className,
      )}
    >
      {priority}
    </span>
  );
}

export function CategoryBadge({ category, className }: { category: Category; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium capitalize',
        CATEGORY_STYLES[category],
        className,
      )}
    >
      <span aria-hidden>{CATEGORY_ICONS[category]}</span>
      {category}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium capitalize text-secondary-foreground',
        className,
      )}
    >
      {status.replace('-', ' ')}
    </span>
  );
}

export function SkillBadge({ skill, className }: { skill: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary',
        className,
      )}
    >
      {skill}
    </span>
  );
}
