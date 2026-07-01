import { useEffect, useState } from 'react';
import { api } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import Modal from '../components/Modal.jsx';
import { PageHeader, EmptyState, ErrorBanner } from './Overview.jsx';

const emptyForm = { name: '', provider: 'openai-compatible', endpoint: '', model: '', api_key: '', priority: '' };

export default function Connections() {
  const [llms, setLlms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [checkingAll, setCheckingAll] = useState(false);
  const [checkingId, setCheckingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const rows = await api.listLlms();
      setLlms(rows);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(llm) {
    setEditing(llm);
    setForm({ name: llm.name, provider: llm.provider, endpoint: llm.endpoint, model: llm.model, api_key: '', priority: llm.priority });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name,
        provider: form.provider,
        endpoint: form.endpoint,
        model: form.model,
        priority: form.priority === '' ? undefined : Number(form.priority),
      };
      if (form.api_key) payload.api_key = form.api_key;

      if (editing) {
        await api.updateLlm(editing.id, payload);
      } else {
        await api.createLlm(payload);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteLlm(id);
      setConfirmDelete(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleHealthCheck(id) {
    setCheckingId(id);
    try {
      await api.healthCheck(id);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCheckingId(null);
    }
  }

  async function handleHealthCheckAll() {
    setCheckingAll(true);
    try {
      await api.healthCheckAll();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCheckingAll(false);
    }
  }

  async function move(index, dir) {
    const sorted = [...llms].sort((a, b) => a.priority - b.priority);
    const target = index + dir;
    if (target < 0 || target >= sorted.length) return;
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
    const order = sorted.map((llm, i) => ({ id: llm.id, priority: (i + 1) * 10 }));
    setLlms((prev) => prev.map((l) => ({ ...l, priority: order.find((o) => o.id === l.id)?.priority ?? l.priority })));
    try {
      await api.reorderLlms(order);
    } catch (err) {
      setError(err.message);
      await load();
    }
  }

  const sorted = [...llms].sort((a, b) => a.priority - b.priority);

  return (
    <div>
      <PageHeader
        title="Connections"
        subtitle="LLM connections are tried in priority order — top to bottom — with automatic fallback."
        action={
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={handleHealthCheckAll} disabled={checkingAll || llms.length === 0}>
              {checkingAll ? 'Checking…' : 'Check all'}
            </button>
            <button className="btn btn-primary" onClick={openCreate}>+ Add LLM</button>
          </div>
        }
      />

      {error && <ErrorBanner message={error} />}

      <div className="card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <EmptyState text="Loading connections…" />
        ) : sorted.length === 0 ? (
          <EmptyState text="No LLM connections yet." action={<button className="btn btn-primary btn-sm" onClick={openCreate}>Add your first connection</button>} />
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--text-faint)', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em', background: 'var(--panel-2)' }}>
                <th style={th}>Priority</th>
                <th style={th}>Name</th>
                <th style={th}>Model</th>
                <th style={th}>Status</th>
                <th style={th}>Latency</th>
                <th style={{ ...th, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((llm, i) => (
                <tr key={llm.id} style={{ borderTop: '1px solid var(--border-soft)' }}>
                  <td style={td}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <button className="btn btn-ghost btn-sm" style={{ padding: '0 4px', height: 16 }} onClick={() => move(i, -1)} disabled={i === 0}>▲</button>
                        <button className="btn btn-ghost btn-sm" style={{ padding: '0 4px', height: 16 }} onClick={() => move(i, 1)} disabled={i === sorted.length - 1}>▼</button>
                      </div>
                      <span className="mono" style={{ color: 'var(--text-muted)' }}>{i + 1}</span>
                    </div>
                  </td>
                  <td style={td}>
                    <div style={{ fontWeight: 600 }}>{llm.name}</div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--text-faint)', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{llm.endpoint}</div>
                  </td>
                  <td style={td} className="mono">{llm.model}</td>
                  <td style={td}><StatusBadge status={llm.status} /></td>
                  <td style={td} className="mono">{llm.last_latency_ms != null ? `${llm.last_latency_ms}ms` : '—'}</td>
                  <td style={{ ...td, textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <button className="btn btn-sm" onClick={() => handleHealthCheck(llm.id)} disabled={checkingId === llm.id}>
                        {checkingId === llm.id ? 'Checking…' : 'Test'}
                      </button>
                      <button className="btn btn-sm" onClick={() => openEdit(llm)}>Edit</button>
                      <button className="btn btn-sm btn-danger" onClick={() => setConfirmDelete(llm)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <Modal title={editing ? 'Edit LLM connection' : 'Add LLM connection'} onClose={() => setModalOpen(false)} width={480}>
          <form onSubmit={handleSave}>
            <Field label="Name">
              <input className="input" placeholder="e.g. OpenAI GPT-4o" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Provider">
              <select className="input" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })}>
                <option value="openai-compatible">OpenAI-compatible</option>
                <option value="openai">OpenAI</option>
                <option value="azure-openai">Azure OpenAI</option>
                <option value="anthropic">Anthropic</option>
                <option value="local">Local / Self-hosted</option>
              </select>
            </Field>
            <Field label="Endpoint URL">
              <input className="input mono" placeholder="https://api.openai.com/v1" value={form.endpoint} onChange={(e) => setForm({ ...form, endpoint: e.target.value })} required />
            </Field>
            <Field label="Model">
              <input className="input mono" placeholder="gpt-4o-mini" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} required />
            </Field>
            <Field label={`API Key ${editing ? '(leave blank to keep current)' : ''}`}>
              <input className="input mono" type="password" placeholder="sk-…" value={form.api_key} onChange={(e) => setForm({ ...form, api_key: e.target.value })} />
            </Field>
            <Field label="Priority (lower = tried first)">
              <input className="input" type="number" placeholder="auto" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
            </Field>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
              <button type="button" className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="Delete connection?" onClose={() => setConfirmDelete(null)} width={380}>
          <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
            This will permanently remove <strong style={{ color: 'var(--text)' }}>{confirmDelete.name}</strong> from the routing chain.
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
            <button className="btn" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={() => handleDelete(confirmDelete.id)}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label className="field-label">{label}</label>
      {children}
    </div>
  );
}

const th = { padding: '10px 14px', fontWeight: 600 };
const td = { padding: '12px 14px', verticalAlign: 'middle' };
