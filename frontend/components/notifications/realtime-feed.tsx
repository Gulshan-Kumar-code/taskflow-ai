'use client';

import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, AlertTriangle, Sparkles, User } from 'lucide-react';
import { cn, timeAgo } from '@/lib/utils';
import { getSocket } from '@/lib/socket';
import type { FeedEvent } from '@/types';

const ICON_MAP: Record<string, any> = {
  'task.created': Sparkles,
  'task.categorized': Sparkles,
  'task.assigned': User,
  'task.escalated': AlertTriangle,
  'task.status': CheckCircle2,
  default: Activity,
};

const COLOR_MAP: Record<string, string> = {
  'task.created': 'text-blue-500',
  'task.categorized': 'text-amber-500',
  'task.assigned': 'text-emerald-500',
  'task.escalated': 'text-red-500',
  'task.status': 'text-emerald-500',
  default: 'text-muted-foreground',
};

function describeEvent(e: FeedEvent): string {
  const { event, payload } = e;
  switch (event) {
    case 'task.created':
      return `New task: "${payload.title}"`;
    case 'task.categorized':
      return `AI categorized task as ${payload.category}`;
    case 'task.assigned':
      return `Auto-assigned to ${payload.assignee} (${payload.score}% match)`;
    case 'task.escalated':
      return `Escalated to admin — no match found`;
    case 'task.status':
      return `Status: ${payload.from} → ${payload.to}`;
    default:
      return event;
  }
}

export function RealtimeFeed() {
  const [events, setEvents] = useState<FeedEvent[]>([]);

  useEffect(() => {
    const socket = getSocket();
    const handler = (e: FeedEvent) => setEvents((prev) => [e, ...prev].slice(0, 50));
    socket.on('feed', handler);
    return () => {
      socket.off('feed', handler);
    };
  }, []);

  return (
    <div className="rounded-lg border bg-card">
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <Activity className="h-4 w-4 text-emerald-500" />
        <h3 className="text-sm font-semibold">Real-Time Activity</h3>
        <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
          live
        </span>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {events.length === 0 ? (
          <p className="p-6 text-center text-xs text-muted-foreground">Waiting for activity...</p>
        ) : (
          events.map((e, i) => {
            const Icon = ICON_MAP[e.event] || ICON_MAP.default;
            const color = COLOR_MAP[e.event] || COLOR_MAP.default;
            return (
              <div
                key={i}
                className="flex items-start gap-2 border-b px-4 py-2.5 text-sm last:border-0 hover:bg-accent/30"
              >
                <Icon className={cn('h-3.5 w-3.5 mt-1 shrink-0', color)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{describeEvent(e)}</p>
                  <p className="text-xs text-muted-foreground">{timeAgo(e.at)}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
