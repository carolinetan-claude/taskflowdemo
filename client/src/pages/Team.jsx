import { useState } from 'react';
import { useTeam } from '../hooks/useTeam';
import MemberList from '../components/team/MemberList';
import WorkloadView from '../components/team/WorkloadView';
import Spinner from '../components/common/Spinner';

const toggleBtnStyle = (active) => ({
  padding: 'var(--space-2) var(--space-4)',
  borderRadius: 'var(--border-radius-md)',
  border: '1px solid var(--color-border)',
  background: active ? 'var(--color-primary)' : 'var(--color-surface)',
  color: active ? '#fff' : 'var(--color-text)',
  cursor: 'pointer',
  fontWeight: 'var(--font-weight-medium)',
  fontSize: 'var(--font-size-sm)',
  transition: 'all 0.15s',
});

export default function Team() {
  const { data: members, loading } = useTeam();
  const [mode, setMode] = useState('list');

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Team</h1>
          <p>Your product team members</p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-1)' }}>
          <button style={toggleBtnStyle(mode === 'list')} onClick={() => setMode('list')}>List</button>
          <button style={toggleBtnStyle(mode === 'workload')} onClick={() => setMode('workload')}>Workload</button>
        </div>
      </div>

      {mode === 'list' ? (
        <MemberList members={members} />
      ) : (
        <WorkloadView />
      )}
    </div>
  );
}
