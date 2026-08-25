'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Sparkles, Clock, User, CheckCircle2, Play, RotateCw, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { PriorityBadge, CategoryBadge, StatusBadge, SkillBadge } from '@/components/tasks/skill-badge';
import { useTask } from '@/hooks/use-tasks';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { timeAgo, formatDate, STATUSES, STATUS_LABELS } from '@/lib/utils';

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { task, loading, setTask } = useTask(id);
  const { user } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-6">
        <p>Task not found.</p>
        <Button variant="link" onClick={() => router.push('/tasks')}>
          ← Back to tasks
        </Button>
      </div>
    );
  }

  const isAssignee = task.assignedTo?._id === user?._id;
  const isAdmin = user?.role === 'admin';

  const updateStatus = async (status: string) => {
    setBusy(status);
    try {
      const updated = await api.patch(`/tasks/${task._id}/status`, { status });
      setTask(updated);
      toast.success(`Status updated to ${STATUS_LABELS[status as keyof typeof STATUS_LABELS]}`);
    } catch (err: any) {
      toast.error('Failed to update status');
    } finally {
      setBusy(null);
    }
  };

  const recategorize = async () => {
    setBusy('recategorize');
    try {
      await api.post(`/tasks/${task._id}/recategorize`);
      toast.success('Re-running AI categorization...');
    } catch (err: any) {
      toast.error('Failed to recategorize');
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!confirm('Delete this task?')) return;
    await api.delete(`/tasks/${task._id}`);
    toast.success('Task deleted');
    router.push('/tasks');
  };

  return (
    <div className="space-y-6 p-6 max-w-5xl">
      <div>
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back
        </Button>
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <PriorityBadge priority={task.priority} />
          <CategoryBadge category={task.category} />
          <StatusBadge status={task.status} />
          {task.matchScore > 0 && (
            <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {task.matchScore}% match
            </span>
          )}
        </div>
        <h1 className="text-3xl font-bold">{task.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Created {timeAgo(task.createdAt)} by {task.createdBy?.name}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm">{task.description}</p>
            </CardContent>
          </Card>

          {task.aiNotes && (
            <Card className="border-amber-500/30 bg-amber-500/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  AI Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="text-amber-900 dark:text-amber-200">{task.aiNotes}</p>
                {task.aiConfidenceScore > 0 && (
                  <p className="text-xs text-muted-foreground">
                    AI confidence: {Math.round(task.aiConfidenceScore * 100)}%
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {task.matchReason && (
            <Card className="border-emerald-500/30 bg-emerald-500/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  🎯 Why this moderator?
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm">{task.matchReason}</CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-sm">
                {task.history.map((h, i) => (
                  <li key={i} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="h-2 w-2 rounded-full bg-primary" />
                      {i < task.history.length - 1 && <div className="w-px flex-1 bg-border" />}
                    </div>
                    <div className="flex-1 -mt-0.5">
                      <p className="font-medium capitalize">{h.status.replace('-', ' ')}</p>
                      <p className="text-xs text-muted-foreground">{timeAgo(h.at)} {h.note ? `· ${h.note}` : ''}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {task.assignedTo ? (
                <div className="flex items-center gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {task.assignedTo.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{task.assignedTo.name}</p>
                    <p className="text-xs text-muted-foreground">{task.assignedTo.email}</p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Unassigned</p>
              )}

              {task.dueDate && (
                <div>
                  <p className="text-xs text-muted-foreground">Due</p>
                  <p className="font-medium">{formatDate(task.dueDate)}</p>
                </div>
              )}

              {task.suggestedSkills.length > 0 && (
                <div>
                  <p className="mb-1 text-xs text-muted-foreground">Required skills</p>
                  <div className="flex flex-wrap gap-1">
                    {task.suggestedSkills.map((s) => <SkillBadge key={s} skill={s} />)}
                  </div>
                </div>
              )}

              {task.assignedTo?.skills && task.assignedTo.skills.length > 0 && (
                <div>
                  <p className="mb-1 text-xs text-muted-foreground">Assignee skills</p>
                  <div className="flex flex-wrap gap-1">
                    {task.assignedTo.skills.map((s: string) => (
                      <span key={s} className="rounded-md bg-secondary px-2 py-0.5 text-xs">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {task.status === 'assigned' && (isAssignee || isAdmin) && (
                <Button onClick={() => updateStatus('in-progress')} className="w-full" disabled={busy === 'in-progress'}>
                  {busy === 'in-progress' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
                  Start work
                </Button>
              )}
              {task.status === 'in-progress' && (isAssignee || isAdmin) && (
                <Button onClick={() => updateStatus('completed')} className="w-full" disabled={busy === 'completed'}>
                  {busy === 'completed' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                  Mark completed
                </Button>
              )}
              {isAdmin && (
                <>
                  <Button variant="outline" onClick={recategorize} className="w-full" disabled={busy === 'recategorize'}>
                    {busy === 'recategorize' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RotateCw className="mr-2 h-4 w-4" />}
                    Re-run AI
                  </Button>
                  <Button variant="destructive" onClick={remove} className="w-full">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
