export type Role = 'admin' | 'moderator' | 'viewer';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type Category = 'bug' | 'feature' | 'support' | 'documentation' | 'other';
export type Status =
  | 'pending'
  | 'categorized'
  | 'assigned'
  | 'in-progress'
  | 'completed'
  | 'escalated';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  skills: string[];
  isActive: boolean;
  taskLoad: number;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  status: Status;
  category: Category;
  priority: Priority;
  suggestedSkills: string[];
  assignedTo: User | null;
  createdBy: User | { _id: string; name: string; email: string };
  aiNotes: string;
  aiConfidenceScore: number;
  matchScore: number;
  matchReason: string;
  dueDate: string | null;
  assignedAt: string | null;
  completedAt: string | null;
  history: Array<{
    status: Status;
    at: string;
    by: string | null;
    note?: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface FeedEvent {
  event: string;
  payload: any;
  at: string;
}
