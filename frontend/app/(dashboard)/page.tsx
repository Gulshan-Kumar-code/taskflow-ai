'use client';

import { useState } from 'react';
import { Plus, ListTodo, AlertCircle, Sparkles, Activity, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TaskForm } from '@/components/tasks/task-form';
import { TaskCard } from '@/components/tasks/task-card';
import { RealtimeFeed } from '@/components/notifications/realtime-feed';
import { useAuth } from '@/hooks/use-auth';
import { useTasks, useStats } from '@/hooks/use-tasks';

function StatCard({ label, value, icon: Icon, color }: any) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-4">
        <div className={`rounded-md p-2 ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { tasks, refetch } = useTasks();
  const stats = useStats();

  const myTasks = user?.role === 'admin' ? tasks : tasks.filter((t) => t.assignedTo?._id === user?._id);
  const recent = tasks.slice(0, 5);
  const openCount = stats?.open ?? tasks.filter((t) => t.status !== 'completed').length;
  const criticalCount = tasks.filter((t) => t.priority === 'critical' && t.status !== 'completed').length;

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-muted-foreground">Here's what's happening with your tasks today.</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Task
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open tasks"
          value={openCount}
          icon={ListTodo}
          color="bg-blue-500/10 text-blue-500"
        />
        <StatCard
          label="Critical priority"
          value={criticalCount}
          icon={AlertCircle}
          color="bg-red-500/10 text-red-500"
        />
        <StatCard
          label="My queue"
          value={myTasks.length}
          icon={Sparkles}
          color="bg-amber-500/10 text-amber-500"
        />
        <StatCard
          label="Completed"
          value={stats?.completed ?? 0}
          icon={CheckCircle2}
          color="bg-emerald-500/10 text-emerald-500"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4" />
                Recently created
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {recent.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No tasks yet. Create your first one!
                </p>
              ) : (
                recent.map((t) => <TaskCard key={t._id} task={t} />)
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <RealtimeFeed />
        </div>
      </div>

      {/* Create Task Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Create a new task
            </DialogTitle>
            <DialogDescription>
              Our AI will categorize and route it to the right moderator in seconds.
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
