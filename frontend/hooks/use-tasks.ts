'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import type { Task, FeedEvent } from '@/types';

export function useTasks(initialFilters: Record<string, any> = {}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState(initialFilters);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get<Task[]>('/tasks', filters);
      setTasks(data);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Real-time updates
  useEffect(() => {
    const socket = getSocket();
    const onCreated = (task: Task) => setTasks((prev) => [task, ...prev]);
    const onAssigned = (task: Task) =>
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    const onStatus = (task: Task) =>
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    const onEscalated = (task: Task) =>
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));

    socket.on('task:created', onCreated);
    socket.on('task:assigned', onAssigned);
    socket.on('task:status', onStatus);
    socket.on('task:escalated', onEscalated);

    return () => {
      socket.off('task:created', onCreated);
      socket.off('task:assigned', onAssigned);
      socket.off('task:status', onStatus);
      socket.off('task:escalated', onEscalated);
    };
  }, []);

  return { tasks, loading, error, refetch: fetchTasks, filters, setFilters };
}

export function useTask(id: string | null) {
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<Task>(`/tasks/${id}`)
      .then(setTask)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    const socket = getSocket();
    const handler = (updated: Task) => {
      if (updated._id === id) setTask(updated);
    };
    socket.on('task:assigned', handler);
    socket.on('task:status', handler);
    socket.on('task:escalated', handler);
    return () => {
      socket.off('task:assigned', handler);
      socket.off('task:status', handler);
      socket.off('task:escalated', handler);
    };
  }, [id]);

  return { task, loading, setTask };
}

export function useStats() {
  const [stats, setStats] = useState<any>(null);
  useEffect(() => {
    const fetchStats = () => api.get('/tasks/stats').then(setStats).catch(() => {});
    fetchStats();
    const socket = getSocket();
    socket.on('task:created', fetchStats);
    socket.on('task:status', fetchStats);
    socket.on('feed', fetchStats);
    const interval = setInterval(fetchStats, 30_000);
    return () => {
      socket.off('task:created', fetchStats);
      socket.off('task:status', fetchStats);
      socket.off('feed', fetchStats);
      clearInterval(interval);
    };
  }, []);
  return stats;
}

export function useRealtimeFeed(limit = 30) {
  const [events, setEvents] = useState<FeedEvent[]>([]);

  useEffect(() => {
    const socket = getSocket();
    const handler = (e: FeedEvent) =>
      setEvents((prev) => [e, ...prev].slice(0, limit));
    socket.on('feed', handler);
    return () => {
      socket.off('feed', handler);
    };
  }, [limit]);

  return events;
}
