'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTasks, useStats } from '@/hooks/use-tasks';
import { Loader2 } from 'lucide-react';

export default function AnalyticsPage() {
  const { tasks, loading } = useTasks();
  const stats = useStats();

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Compute aggregations
  const byCategory = tasks.reduce<Record<string, number>>((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + 1;
    return acc;
  }, {});

  const byPriority = tasks.reduce<Record<string, number>>((acc, t) => {
    acc[t.priority] = (acc[t.priority] || 0) + 1;
    return acc;
  }, {});

  // Top skills demanded by AI
  const skillCounts = tasks
    .flatMap((t) => t.suggestedSkills)
    .reduce<Record<string, number>>((acc, s) => {
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {});
  const topSkills = Object.entries(skillCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  // Assignment leaderboard
  const assigneeCounts = tasks.reduce<Record<string, { name: string; count: number }>>((acc, t) => {
    const assignee = t.assignedTo;
    const id = assignee && '_id' in assignee ? assignee._id : null;
    if (id && assignee && 'name' in assignee) {
      if (!acc[id]) acc[id] = { name: assignee.name, count: 0 };
      acc[id].count++;
    }
    return acc;
  }, {});
  const leaderboard = Object.values(assigneeCounts).sort((a, b) => b.count - a.count).slice(0, 5);

  // AI confidence distribution
  const aiConfAvg = tasks.length > 0
    ? Math.round((tasks.reduce((s, t) => s + (t.aiConfidenceScore || 0), 0) / tasks.length) * 100)
    : 0;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Analytics</h1>
        <p className="text-muted-foreground">Insights from your task routing system.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total tasks</p>
            <p className="text-3xl font-bold">{stats?.total ?? tasks.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Completed</p>
            <p className="text-3xl font-bold text-emerald-500">{stats?.completed ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Escalated</p>
            <p className="text-3xl font-bold text-red-500">{stats?.byStatus?.escalated ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Avg AI confidence</p>
            <p className="text-3xl font-bold text-primary">{aiConfAvg}%</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">By category</CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart data={byCategory} color="bg-blue-500" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">By priority</CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart
              data={byPriority}
              color="bg-amber-500"
              valueColor={(k) => k === 'critical' ? 'text-red-500' : k === 'high' ? 'text-orange-500' : ''}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top in-demand skills (AI-extracted)</CardTitle>
          </CardHeader>
          <CardContent>
            {topSkills.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data yet.</p>
            ) : (
              <div className="space-y-2">
                {topSkills.map(([skill, count]) => {
                  const pct = (count / tasks.length) * 100;
                  return (
                    <div key={skill}>
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{skill}</span>
                        <span className="text-muted-foreground">{count}</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top assignees</CardTitle>
          </CardHeader>
          <CardContent>
            {leaderboard.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data yet.</p>
            ) : (
              <ol className="space-y-2">
                {leaderboard.map((a, i) => (
                  <li key={a.name} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {i + 1}
                      </span>
                      {a.name}
                    </span>
                    <span className="font-semibold">{a.count}</span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function BarChart({ data, color, valueColor }: { data: Record<string, number>; color: string; valueColor?: (k: string) => string }) {
  const entries = Object.entries(data);
  if (entries.length === 0) return <p className="text-sm text-muted-foreground">No data</p>;
  const max = Math.max(...entries.map(([, v]) => v));
  return (
    <div className="space-y-2">
      {entries.map(([k, v]) => (
        <div key={k}>
          <div className="flex justify-between text-sm capitalize">
            <span className={valueColor?.(k)}>{k}</span>
            <span className="text-muted-foreground">{v}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
            <div className={`h-full ${color}`} style={{ width: `${(v / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
