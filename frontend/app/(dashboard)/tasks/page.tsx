'use client';

import { useState } from 'react';
import { Plus, Filter, LayoutList, Kanban as KanbanIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TaskForm } from '@/components/tasks/task-form';
import { TaskCard } from '@/components/tasks/task-card';
import { TaskKanban } from '@/components/tasks/task-kanban';
import { useTasks } from '@/hooks/use-tasks';
import { PRIORITIES, CATEGORIES, STATUSES, cn } from '@/lib/utils';
import type { Priority, Category, Status } from '@/types';

export default function TasksPage() {
  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const { tasks, refetch, filters, setFilters } = useTasks();

  const filtered = tasks.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Tasks</h1>
          <p className="text-muted-foreground">{tasks.length} total · {tasks.filter(t => t.status !== 'completed').length} open</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border bg-card p-1">
            <button
              onClick={() => setView('list')}
              className={cn(
                'flex items-center gap-1 rounded px-3 py-1 text-sm',
                view === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
              )}
            >
              <LayoutList className="h-3.5 w-3.5" />
              List
            </button>
            <button
              onClick={() => setView('kanban')}
              className={cn(
                'flex items-center gap-1 rounded px-3 py-1 text-sm',
                view === 'kanban' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
              )}
            >
              <KanbanIcon className="h-3.5 w-3.5" />
              Kanban
            </button>
          </div>
          <Button onClick={() => setOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
            <Filter className="h-4 w-4 text-muted-foreground" />
            <select
              className="h-10 rounded-md border bg-background px-3 text-sm"
              value={(filters.status as string) || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
            >
              <option value="">All status</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              className="h-10 rounded-md border bg-background px-3 text-sm"
              value={(filters.priority as string) || ''}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value || undefined })}
            >
              <option value="">All priority</option>
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select
              className="h-10 rounded-md border bg-background px-3 text-sm"
              value={(filters.category as string) || ''}
              onChange={(e) => setFilters({ ...filters, category: e.target.value || undefined })}
            >
              <option value="">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Content */}
      {view === 'kanban' ? (
        <TaskKanban tasks={filtered} onChange={refetch} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.length === 0 ? (
            <Card className="col-span-full">
              <CardContent className="py-12 text-center text-muted-foreground">
                No tasks match your filters.
              </CardContent>
            </Card>
          ) : (
            filtered.map((t) => <TaskCard key={t._id} task={t} />)
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create a new task</DialogTitle>
            <DialogDescription>
              Our AI will categorize and route it to the right moderator.
            </DialogDescription>
          </DialogHeader>
          <TaskForm
            onSuccess={() => {
              setOpen(false);
              refetch();
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
