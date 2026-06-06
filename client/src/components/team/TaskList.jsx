import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { api } from '../../utils/api-client';
import Badge from '../common/Badge';
import Spinner from '../common/Spinner';

export default function TaskList({ memberId, allMembers, onReassign }) {
  const { data: tasks, loading, error } = useApi(`/team/${memberId}/tasks`);
  const [reassigning, setReassigning] = useState(null);

  const handleReassign = async (taskId, newAssigneeId) => {
    if (!newAssigneeId) return;
    setReassigning(taskId);
    try {
      await api.put(`/tasks/${taskId}`, { assignee_id: parseInt(newAssigneeId) });
      onReassign?.();
    } finally {
      setReassigning(null);
    }
  };

  if (loading) return <Spinner />;
  if (error) return (
    <div style={{ color: 'var(--color-error)', fontSize: 'var(--font-size-sm)', padding: 'var(--space-3)' }}>
      Failed to load tasks
    </div>
  );
  if (!tasks?.length) return (
    <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)', padding: 'var(--space-3)', fontStyle: 'italic' }}>
      No tasks assigned
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {tasks.map(task => (
        <div key={task.id} style={{
          padding: 'var(--space-3) var(--space-4)',
          background: 'var(--color-bg)',
          borderRadius: 'var(--border-radius-md)',
          border: '1px solid var(--color-border-light)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-2)',
        }}>
          <div style={{ fontWeight: 'var(--font-weight-medium)', fontSize: 'var(--font-size-sm)' }}>
            {task.title}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            <Badge value={task.priority} />
            <Badge value={task.status} />
            {task.project_name && (
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                {task.project_name}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <label style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
              Reassign:
            </label>
            <select
              key={reassigning}
              onChange={(e) => handleReassign(task.id, e.target.value)}
              disabled={reassigning === task.id}
              defaultValue=""
              style={{
                fontSize: 'var(--font-size-xs)',
                padding: '2px var(--space-2)',
                borderRadius: 'var(--border-radius-sm)',
                border: '1px solid var(--color-border)',
                background: 'var(--color-surface)',
                color: 'var(--color-text)',
                cursor: 'pointer',
              }}
            >
              <option value="" disabled>Select member...</option>
              {allMembers?.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            {reassigning === task.id && (
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>Saving…</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
