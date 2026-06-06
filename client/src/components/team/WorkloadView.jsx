import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import Modal from '../common/Modal';
import Spinner from '../common/Spinner';
import TaskList from './TaskList';

const isOverloaded = (m) => m.total_active > 5 || m.urgent_count > 2;
const isAvailable = (m) => m.total_active === 0;

const priorityColors = {
  urgent: { bg: 'var(--color-error-light)', text: 'var(--color-priority-urgent)' },
  high: { bg: '#fff7ed', text: 'var(--color-priority-high)' },
  medium: { bg: 'var(--color-accent-light)', text: '#92700c' },
  low: { bg: 'var(--color-border-light)', text: 'var(--color-priority-low)' },
};

function PriorityPill({ count, label, priority }) {
  if (!count) return null;
  const c = priorityColors[priority];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '3px',
      padding: '2px 8px',
      borderRadius: 'var(--border-radius-full)',
      fontSize: 'var(--font-size-xs)',
      fontWeight: 'var(--font-weight-medium)',
      background: c.bg, color: c.text,
    }}>
      {count} {label}
    </span>
  );
}

function WorkloadCard({ member, onClick, expanded }) {
  const initials = member.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const overloaded = isOverloaded(member);
  const available = isAvailable(member);
  const accentColor = overloaded
    ? 'var(--color-error)'
    : available
    ? 'var(--color-success)'
    : 'var(--color-border)';

  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--color-surface)',
        border: `1px solid ${accentColor}`,
        borderLeft: `4px solid ${accentColor}`,
        borderRadius: 'var(--border-radius-lg)',
        padding: 'var(--space-4) var(--space-5)',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'box-shadow 0.15s',
      }}
      onMouseEnter={e => { if (onClick) e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
        <div style={{
          width: '40px', height: '40px',
          borderRadius: 'var(--border-radius-full)',
          background: member.avatar_color || 'var(--color-primary)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontWeight: 'var(--font-weight-semibold)',
          fontSize: 'var(--font-size-base)', flexShrink: 0,
        }}>
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontWeight: 'var(--font-weight-semibold)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {member.name}
          </div>
          <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
            {member.role}
          </div>
        </div>
        <div style={{
          fontSize: 'var(--font-size-xs)',
          fontWeight: 'var(--font-weight-semibold)',
          color: overloaded ? 'var(--color-error)' : available ? 'var(--color-success)' : 'var(--color-text-muted)',
          whiteSpace: 'nowrap',
        }}>
          {overloaded ? '⚠ Overloaded' : available ? '✓ Available' : `${member.total_active} active`}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        <PriorityPill count={member.urgent_count} label="urgent" priority="urgent" />
        <PriorityPill count={member.high_count} label="high" priority="high" />
        <PriorityPill count={member.medium_count} label="medium" priority="medium" />
        <PriorityPill count={member.low_count} label="low" priority="low" />
        {available && (
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-success)', fontStyle: 'italic' }}>
            No active tasks
          </span>
        )}
      </div>

      {onClick && (
        <div style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
          {expanded ? '▲ Collapse' : '▼ View tasks'}
        </div>
      )}
    </div>
  );
}

function VariantExpandable({ members, allMembers, onReassign }) {
  const [expandedId, setExpandedId] = useState(null);

  const handleReassign = () => {
    setExpandedId(null);
    onReassign();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {members.map(member => (
        <div key={member.id}>
          <WorkloadCard
            member={member}
            onClick={() => setExpandedId(expandedId === member.id ? null : member.id)}
            expanded={expandedId === member.id}
          />
          {expandedId === member.id && (
            <div style={{
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border-light)',
              borderTop: 'none',
              borderRadius: '0 0 var(--border-radius-lg) var(--border-radius-lg)',
              padding: 'var(--space-5)',
              paddingTop: 'var(--space-4)',
              marginTop: '-4px',
            }}>
              <div style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-secondary)',
                marginBottom: 'var(--space-3)',
              }}>
                {member.name}'s Tasks
              </div>
              <TaskList memberId={member.id} allMembers={allMembers} onReassign={handleReassign} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function VariantPanel({ members, allMembers, onReassign }) {
  const [selectedMember, setSelectedMember] = useState(null);

  const handleReassign = () => {
    setSelectedMember(null);
    onReassign();
  };

  return (
    <div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: 'var(--space-4)',
      }}>
        {members.map(member => (
          <WorkloadCard
            key={member.id}
            member={member}
            onClick={() => setSelectedMember(member)}
          />
        ))}
      </div>

      {selectedMember && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)', zIndex: 50 }}
          onClick={() => setSelectedMember(null)}
        />
      )}

      <div style={{
        position: 'fixed',
        top: 0, right: 0, bottom: 0,
        width: '420px',
        background: 'var(--color-surface)',
        boxShadow: 'var(--shadow-lg)',
        zIndex: 51,
        transform: selectedMember ? 'translateX(0)' : 'translateX(100%)',
        transition: 'transform 0.25s ease',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {selectedMember && (
          <>
            <div style={{
              padding: 'var(--space-5) var(--space-6)',
              borderBottom: '1px solid var(--color-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <div>
                <div style={{ fontWeight: 'var(--font-weight-semibold)' }}>{selectedMember.name}</div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                  {selectedMember.role}
                </div>
              </div>
              <button
                onClick={() => setSelectedMember(null)}
                style={{
                  background: 'none', border: 'none',
                  fontSize: 'var(--font-size-xl)',
                  color: 'var(--color-text-muted)',
                  cursor: 'pointer', lineHeight: 1, padding: 'var(--space-1)',
                }}
              >
                &times;
              </button>
            </div>
            <div style={{ padding: 'var(--space-5) var(--space-6)', overflowY: 'auto', flex: 1 }}>
              <TaskList memberId={selectedMember.id} allMembers={allMembers} onReassign={handleReassign} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function VariantModal({ members, allMembers, onReassign }) {
  const [selectedMember, setSelectedMember] = useState(null);

  const handleReassign = () => {
    setSelectedMember(null);
    onReassign();
  };

  return (
    <div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: 'var(--space-4)',
      }}>
        {members.map(member => (
          <WorkloadCard
            key={member.id}
            member={member}
            onClick={() => setSelectedMember(member)}
          />
        ))}
      </div>

      <Modal
        isOpen={!!selectedMember}
        onClose={() => setSelectedMember(null)}
        title={selectedMember ? `${selectedMember.name}'s Tasks` : ''}
      >
        {selectedMember && (
          <TaskList memberId={selectedMember.id} allMembers={allMembers} onReassign={handleReassign} />
        )}
      </Modal>
    </div>
  );
}

const VARIANTS = [
  { id: 'expandable', label: 'Expandable Rows' },
  { id: 'panel', label: 'Slide-Out Panel' },
  { id: 'modal', label: 'Modal Deep-Dive' },
];

export default function WorkloadView() {
  const { data: workloadData, loading, error, refetch } = useApi('/team/workload');
  const { data: allMembers } = useApi('/team');
  const [activeVariant, setActiveVariant] = useState('expandable');

  if (loading) return <Spinner />;

  if (error) return (
    <div style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
      <div style={{ color: 'var(--color-error)', marginBottom: 'var(--space-3)', fontSize: 'var(--font-size-sm)' }}>
        Unable to load workload data
      </div>
      <button
        onClick={refetch}
        style={{
          padding: 'var(--space-2) var(--space-4)',
          borderRadius: 'var(--border-radius-md)',
          border: '1px solid var(--color-border)',
          background: 'var(--color-surface)',
          cursor: 'pointer',
          fontSize: 'var(--font-size-sm)',
        }}
      >
        Retry
      </button>
    </div>
  );

  return (
    <div>
      <div style={{
        display: 'flex',
        gap: 'var(--space-1)',
        marginBottom: 'var(--space-6)',
        background: 'var(--color-bg)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--border-radius-lg)',
        padding: 'var(--space-1)',
        width: 'fit-content',
      }}>
        {VARIANTS.map(v => (
          <button
            key={v.id}
            onClick={() => setActiveVariant(v.id)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              borderRadius: 'var(--border-radius-md)',
              border: 'none',
              background: activeVariant === v.id ? 'var(--color-surface)' : 'transparent',
              color: activeVariant === v.id ? 'var(--color-text)' : 'var(--color-text-secondary)',
              cursor: 'pointer',
              fontWeight: activeVariant === v.id ? 'var(--font-weight-medium)' : 'var(--font-weight-normal)',
              fontSize: 'var(--font-size-sm)',
              boxShadow: activeVariant === v.id ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.15s',
              whiteSpace: 'nowrap',
            }}
          >
            {v.label}
          </button>
        ))}
      </div>

      {activeVariant === 'expandable' && (
        <VariantExpandable members={workloadData} allMembers={allMembers} onReassign={refetch} />
      )}
      {activeVariant === 'panel' && (
        <VariantPanel members={workloadData} allMembers={allMembers} onReassign={refetch} />
      )}
      {activeVariant === 'modal' && (
        <VariantModal members={workloadData} allMembers={allMembers} onReassign={refetch} />
      )}
    </div>
  );
}
