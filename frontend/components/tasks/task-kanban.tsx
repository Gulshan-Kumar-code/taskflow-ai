'use client';

import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  DragStartEvent,
  DragEndEvent,
  useDroppable,
  useDraggable,
} from '@dnd-kit/core';
import { toast } from 'sonner';
import { TaskCard } from './task-card';
import { api } from '@/lib/api';
import { cn, STATUS_LABELS, STATUSES, Status } from '@/lib/utils';
import type { Task } from '@/types';

const COLUMN_COLORS: Record<Status, string> = {
  pending: 'border-t-gray-400',
  categorized: 'border-t-blue-400',
  assigned: 'border-t-cyan-400',
  'in-progress': 'border-t-amber-400',
  completed: 'border-t-emerald-400',
  escalated: 'border-t-red-400',
};

function Column({ id, status, tasks }: { id: Status; status: Status; tasks: Task[] }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex w-72 shrink-0 flex-col rounded-lg border border-t-4 bg-card/50 backdrop-blur transition-colors',
        COLUMN_COLORS[status],
        isOver && 'ring-2 ring-primary/50 bg-accent/30',
      )}
    >
      <div className="flex items-center justify-between border-b px-3 py-2">
        <h3 className="text-sm font-semibold">{STATUS_LABELS[status]}</h3>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
          {tasks.length}
        </span>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-2" style={{ minHeight: 200 }}>
        {tasks.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No tasks</p>
        ) : (
          tasks.map((task) => <DraggableTask key={task._id} task={task} />)
        )}
      </div>
    </div>
  );
}

function DraggableTask({ task }: { task: Task }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task._id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn('cursor-grab active:cursor-grabbing', isDragging && 'opacity-30')}
    >
      <TaskCard task={task} compact />
    </div>
  );
}

export function TaskKanban({ tasks, onChange }: { tasks: Task[]; onChange?: () => void }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const grouped = STATUSES.reduce<Record<Status, Task[]>>(
    (acc, s) => {
      acc[s] = tasks.filter((t) => t.status === s);
      return acc;
    },
    {} as Record<Status, Task[]>,
  );

  const handleDragStart = (e: DragStartEvent) => {
    setActiveId(e.active.id as string);
  };

  const handleDragEnd = async (e: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;

    const newStatus = over.id as Status;
    const taskId = active.id as string;
    const task = tasks.find((t) => t._id === taskId);
    if (!task || task.status === newStatus) return;

    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      toast.success(`Moved to ${STATUS_LABELS[newStatus]}`);
      onChange?.();
    } catch (err: any) {
      toast.error('Failed to update status');
    }
  };

  const activeTask = activeId ? tasks.find((t) => t._id === activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STATUSES.map((status) => (
          <Column key={status} id={status} status={status} tasks={grouped[status]} />
        ))}
      </div>
      <DragOverlay>
        {activeTask ? <div className="w-72"><TaskCard task={activeTask} compact /></div> : null}
      </DragOverlay>
    </DndContext>
  );
}
