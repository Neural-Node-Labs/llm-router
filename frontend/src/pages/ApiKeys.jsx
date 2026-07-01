import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { PageHeader, EmptyState, ErrorBanner } from './Overview.jsx';
import Modal from '../components/Modal.jsx';

export default function ApiKeys() {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const [justCreated, setJustCreated] = useState(null);

  async function load() {
    setLoading(true);
    try {
      setKeys(await api.listApiKeys());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setCreating(true);
    try {
      const created = await api.createApiKey(name || 'unnamed key');
      setModalOpen(false);
      setName('');
      setJustCreated(created.id);
      setRevealed((r) => ({ ...r, [created.id]: true }));
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(id) {
    try {
      await api.toggleApiKey(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this API key? Anything using it will stop working immediately.')) return;
    try {
      await api.deleteApiKey(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function copy(key, id) {
    navigator.clipboard?.writeText(key);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <div>
      <PageHeader
        title="API Keys"
        subtitle="Generated keys protect the router API endpoint (/api/v1/chat)."
        action={<button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Generate key</button>}
      />

      {error && <ErrorBanner message={error} />}

      <div className="card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <EmptyState text="Loading API keys…" />
        ) : keys.length === 0 ? (
          <EmptyState text="No API keys yet." action={<button className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>Generate your first key</button>} />
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--text-faint)', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em', background: 'var(--panel-2)' }}>
                <th style={th}>Name</th>
                <th style={th}>Key</th>
                <th style={th}>Status</th>
                <th style={th}>Last used</th>
                <th style={{ ...th, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.id} style={{ borderTop: '1px solid var(--border-soft)', background: justCreated === k.id ? 'var(--accent-soft)' : 'transparent' }}>
                  <td style={td}>{k.name}</td>
                  <td style={td}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: 12.5 }}>
                        {revealed[k.id] ? k.key : `${k.key.slice(0, 11)}${'•'.repeat(18)}`}
                      </span>
                      <button className="btn btn-ghost btn-sm" onClick={() => setRevealed((r) => ({ ...r, [k.id]: !r[k.id] }))}>
                        {revealed[k.id] ? 'Hide' : 'Reveal'}
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => copy(k.key, k.id)}>
                        {copiedId === k.id ? 'Copied ✓' : 'Copy'}
                      </button>
                    </div>
                  </td>
                  <td style={td}>
                    <span className={`badge ${k.active ? 'badge-online' : 'badge-unknown'}`}>{k.active ? 'Active' : 'Disabled'}</span>
                  </td>
                  <td style={td} className="mono">{k.last_used_at || 'never'}</td>
                  <td style={{ ...td, textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <button className="btn btn-sm" onClick={() => handleToggle(k.id)}>{k.active ? 'Disable' : 'Enable'}</button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(k.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <Modal title="Generate API key" onClose={() => setModalOpen(false)} width={400}>
          <form onSubmit={handleCreate}>
            <label className="field-label">Key name</label>
            <input className="input" placeholder="e.g. Production backend" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
              <button type="button" className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? 'Generating…' : 'Generate'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

const th = { padding: '10px 14px', fontWeight: 600 };
const td = { padding: '12px 14px', verticalAlign: 'middle' };
