import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { PageHeader, EmptyState, ErrorBanner } from './Overview.jsx';
import Modal from '../components/Modal.jsx';

export default function Logs() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const data = await api.listLogs({ q, status, limit: 100 });
      setRows(data.rows);
      setTotal(data.total);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function handleSearch(e) {
    e.preventDefault();
    load();
  }

  function pretty(str) {
    try { return JSON.stringify(JSON.parse(str), null, 2); } catch { return str; }
  }

  return (
    <div>
      <PageHeader title="Logs" subtitle={`${total} requests logged.`} />

      {error && <ErrorBanner message={error} />}

      <form onSubmit={handleSearch} className="card" style={{ padding: 14, display: 'flex', gap: 10, marginBottom: 18 }}>
        <input className="input" placeholder="Search payload, response, or connection name…" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1 }} />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 150 }}>
          <option value="">All statuses</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
        </select>
        <button className="btn btn-primary" type="submit">Search</button>
      </form>

      <div className="card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <EmptyState text="Loading logs…" />
        ) : rows.length === 0 ? (
          <EmptyState text="No logs match your search." />
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--text-faint)', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em', background: 'var(--panel-2)' }}>
                <th style={th}>Time</th>
                <th style={th}>Connection</th>
                <th style={th}>Source</th>
                <th style={th}>Key</th>
                <th style={th}>Status</th>
                <th style={th}>Latency</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} style={{ borderTop: '1px solid var(--border-soft)', cursor: 'pointer' }} onClick={() => setSelected(row)}>
                  <td style={td} className="mono">{row.timestamp}</td>
                  <td style={td}>{row.llm_name || '—'}</td>
                  <td style={{ ...td, textTransform: 'capitalize' }}>{row.source}</td>
                  <td style={td} className="mono">{row.api_key_name || '—'}</td>
                  <td style={td}>
                    <span style={{ color: row.status === 'success' ? 'var(--online)' : 'var(--offline)', fontWeight: 600, fontSize: 12.5 }}>{row.status}</span>
                  </td>
                  <td style={td} className="mono">{row.latency_ms != null ? `${row.latency_ms}ms` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <Modal title={`Log #${selected.id}`} onClose={() => setSelected(null)} width={640}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16, fontSize: 12.5 }}>
            <Meta label="Connection" value={selected.llm_name || '—'} />
            <Meta label="Status" value={selected.status} />
            <Meta label="Source" value={selected.source} />
            <Meta label="Latency" value={selected.latency_ms != null ? `${selected.latency_ms}ms` : '—'} />
            <Meta label="Timestamp" value={selected.timestamp} />
            <Meta label="API key" value={selected.api_key_name || '—'} />
          </div>
          {selected.error && (
            <div style={{ background: 'var(--offline-soft)', color: 'var(--offline)', padding: '8px 12px', borderRadius: 8, fontSize: 12.5, marginBottom: 14 }}>
              {selected.error}
            </div>
          )}
          <label className="field-label">Request payload</label>
          <pre className="mono" style={preStyle}>{pretty(selected.request_payload)}</pre>
          <label className="field-label" style={{ marginTop: 14 }}>Response payload</label>
          <pre className="mono" style={preStyle}>{pretty(selected.response_payload)}</pre>
        </Modal>
      )}
    </div>
  );
}

function Meta({ label, value }) {
  return (
    <div>
      <div style={{ color: 'var(--text-faint)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: 2 }}>{label}</div>
      <div style={{ textTransform: label === 'Source' ? 'capitalize' : 'none' }}>{value}</div>
    </div>
  );
}

const th = { padding: '10px 14px', fontWeight: 600 };
const td = { padding: '11px 14px', verticalAlign: 'middle' };
const preStyle = {
  background: 'var(--panel-2)', border: '1px solid var(--border)', borderRadius: 8,
  padding: 12, fontSize: 12, maxHeight: 220, overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
};
