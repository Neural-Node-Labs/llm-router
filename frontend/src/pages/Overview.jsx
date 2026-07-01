import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function Overview() {
  const [stats, setStats] = useState(null);
  const [llms, setLlms] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    try {
      const [s, l] = await Promise.all([api.stats(), api.listLlms()]);
      setStats(s);
      setLlms(l);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div>
      <PageHeader title="Overview" subtitle="Live status of your routed LLM connections." />

      {error && <ErrorBanner message={error} />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 26 }}>
        <StatCard label="Connections" value={stats?.totalLlms ?? '—'} />
        <StatCard label="Online" value={stats?.onlineLlms ?? '—'} tone="online" />
        <StatCard label="Offline" value={stats?.offlineLlms ?? '—'} tone="offline" />
        <StatCard label="Active API Keys" value={stats?.totalKeys ?? '—'} />
      </div>

      <div className="card" style={{ padding: 22, marginBottom: 26 }}>
        <SectionTitle
          title="Routing chain"
          subtitle="Incoming requests are tried against connections in priority order until one succeeds."
        />
        <RoutingChain llms={llms} />
      </div>

      <div className="card" style={{ padding: 22 }}>
        <SectionTitle title="Recent activity" subtitle="Last requests handled by the router." />
        {(!stats?.recentLogs || stats.recentLogs.length === 0) ? (
          <EmptyState text="No requests logged yet. Try the Playground to send a test message." />
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--text-faint)', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={th}>Time</th>
                <th style={th}>Connection</th>
                <th style={th}>Source</th>
                <th style={th}>Status</th>
                <th style={th}>Latency</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentLogs.map((row) => (
                <tr key={row.id} style={{ borderTop: '1px solid var(--border-soft)' }}>
                  <td style={td} className="mono">{row.timestamp}</td>
                  <td style={td}>{row.llm_name || '—'}</td>
                  <td style={{ ...td, textTransform: 'capitalize' }}>{row.source}</td>
                  <td style={td}>
                    <span style={{ color: row.status === 'success' ? 'var(--online)' : 'var(--offline)', fontWeight: 600, fontSize: 12.5 }}>
                      {row.status}
                    </span>
                  </td>
                  <td style={td} className="mono">{row.latency_ms != null ? `${row.latency_ms}ms` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div style={{ marginTop: 14 }}>
          <Link to="/logs" className="btn btn-sm btn-ghost">View all logs →</Link>
        </div>
      </div>
    </div>
  );
}

function RoutingChain({ llms }) {
  if (llms.length === 0) {
    return <EmptyState text="No LLM connections configured yet." action={<Link to="/connections" className="btn btn-sm btn-primary">Add a connection</Link>} />;
  }
  const sorted = [...llms].sort((a, b) => a.priority - b.priority);

  return (
    <div style={{ display: 'flex', alignItems: 'center', overflowX: 'auto', padding: '18px 4px 6px' }}>
      <ChainNode label="Request" sublabel="via API key" kind="source" />
      {sorted.map((llm, i) => (
        <div key={llm.id} style={{ display: 'flex', alignItems: 'center' }}>
          <ChainConnector active={llm.status === 'online'} />
          <ChainNode
            label={llm.name}
            sublabel={`priority ${llm.priority} · ${llm.model}`}
            status={llm.status}
          />
        </div>
      ))}
    </div>
  );
}

function ChainNode({ label, sublabel, status, kind }) {
  const color = kind === 'source' ? 'var(--accent)' : status === 'online' ? 'var(--online)' : status === 'offline' ? 'var(--offline)' : 'var(--unknown)';
  return (
    <div style={{
      minWidth: 148, padding: '12px 14px', borderRadius: 10, border: `1px solid ${kind === 'source' ? 'rgba(91,141,239,0.35)' : 'var(--border)'}`,
      background: kind === 'source' ? 'var(--accent-soft)' : 'var(--panel-2)', flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
        <span className={`status-dot ${status === 'online' ? 'status-online pulse' : ''}`} style={{ background: color, boxShadow: 'none' }} />
        <span style={{ fontWeight: 600, fontSize: 13 }}>{label}</span>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{sublabel}</div>
    </div>
  );
}

function ChainConnector({ active }) {
  return (
    <svg width="34" height="20" viewBox="0 0 34 20" style={{ flexShrink: 0 }}>
      <line x1="0" y1="10" x2="34" y2="10" stroke={active ? 'var(--accent)' : 'var(--border)'} strokeWidth="1.6" strokeDasharray={active ? '0' : '3 3'} />
      <path d="M27 4 L34 10 L27 16" fill="none" stroke={active ? 'var(--accent)' : 'var(--border)'} strokeWidth="1.6" />
    </svg>
  );
}

function StatCard({ label, value, tone }) {
  const color = tone === 'online' ? 'var(--online)' : tone === 'offline' ? 'var(--offline)' : 'var(--text)';
  return (
    <div className="card" style={{ padding: '16px 18px' }}>
      <div style={{ fontSize: 11.5, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, letterSpacing: '-0.01em' }}>{title}</h1>
        {subtitle && <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

export function SectionTitle({ title, subtitle }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontWeight: 600, fontSize: 14.5 }}>{title}</div>
      {subtitle && <div style={{ color: 'var(--text-faint)', fontSize: 12.5, marginTop: 2 }}>{subtitle}</div>}
    </div>
  );
}

export function EmptyState({ text, action }) {
  return (
    <div style={{ padding: '28px 10px', textAlign: 'center', color: 'var(--text-faint)', fontSize: 13 }}>
      <div style={{ marginBottom: action ? 14 : 0 }}>{text}</div>
      {action}
    </div>
  );
}

export function ErrorBanner({ message }) {
  return (
    <div style={{
      background: 'var(--offline-soft)', color: 'var(--offline)', padding: '10px 14px',
      borderRadius: 8, fontSize: 13, marginBottom: 18,
    }}>
      {message}
    </div>
  );
}

const th = { padding: '9px 10px', fontWeight: 600 };
const td = { padding: '10px 10px' };
