'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { SkillBadge } from '@/components/tasks/skill-badge';
import { api } from '@/lib/api';
import { Loader2 } from 'lucide-react';
import type { User } from '@/types';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<User[]>('/users')
      .then(setUsers)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Users</h1>
        <p className="text-muted-foreground">{users.length} total users</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {users.map((u) => (
          <Card key={u._id}>
            <CardContent className="p-4">
              <div className="mb-3 flex items-center gap-3">
                <Avatar>
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {u.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{u.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                </div>
                <Badge variant={u.isActive ? 'default' : 'secondary'}>{u.role}</Badge>
              </div>

              <div className="mb-2 text-xs text-muted-foreground">
                Workload: <span className="font-semibold text-foreground">{u.taskLoad}/5</span>
                {u.taskLoad >= 5 && <span className="ml-2 text-red-500">(at capacity)</span>}
              </div>

              {u.skills.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {u.skills.map((s) => <SkillBadge key={s} skill={s} />)}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
