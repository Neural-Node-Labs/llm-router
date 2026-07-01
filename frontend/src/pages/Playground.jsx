import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { PageHeader, ErrorBanner } from './Overview.jsx';

export default function Playground() {
  const [llms, setLlms] = useState([]);
  const [selected, setSelected] = useState('auto');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    api.listLlms().then(setLlms).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    if (!input.trim() || sending) return;
    const nextMessages = [...messages, { role: 'user', content: input }];
    setMessages(nextMessages);
    setInput('');
    setSending(true);
    setError('');
    try {
      const result = await api.chat(nextMessages, selected === 'auto' ? undefined : selected);
      setMessages((m) => [...m, { role: 'assistant', content: result.reply ?? '(empty response)', usedConnection: result.used_connection, attempts: result.attempts }]);
    } catch (err) {
      setError(err.message);
      setMessages((m) => [...m, { role: 'system', content: err.message }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 56px)' }}>
      <PageHeader
        title="Playground"
        subtitle="Send a test message through the router and see which connection answers."
        action={
          <select className="input" style={{ width: 220 }} value={selected} onChange={(e) => setSelected(e.target.value)}>
            <option value="auto">Auto (priority + fallback)</option>
            {llms.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        }
      />

      {error && <ErrorBanner message={error} />}

      <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {messages.length === 0 && (
            <div style={{ color: 'var(--text-faint)', fontSize: 13, textAlign: 'center', marginTop: 60 }}>
              Send a message to test your routing configuration.
            </div>
          )}
          {messages.map((m, i) => (
            <ChatBubble key={i} message={m} />
          ))}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={send} style={{ display: 'flex', gap: 10, padding: 14, borderTop: '1px solid var(--border-soft)' }}>
          <input
            className="input"
            placeholder="Type a message…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
          />
          <button className="btn btn-primary" type="submit" disabled={sending || !input.trim()}>
            {sending ? 'Sending…' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}

function ChatBubble({ message }) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: isUser ? 'flex-end' : 'flex-start' }}>
      <div
        style={{
          maxWidth: '72%',
          padding: '10px 14px',
          borderRadius: 12,
          fontSize: 13.5,
          lineHeight: 1.5,
          background: isUser ? 'var(--accent)' : isSystem ? 'var(--offline-soft)' : 'var(--panel-2)',
          color: isUser ? '#0B0F14' : isSystem ? 'var(--offline)' : 'var(--text)',
          border: isUser ? 'none' : '1px solid var(--border)',
        }}
      >
        {message.content}
      </div>
      {message.usedConnection && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5, fontSize: 11, color: 'var(--text-faint)' }}>
          <span className="status-dot status-online" style={{ boxShadow: 'none' }} />
          answered by <span className="mono" style={{ color: 'var(--text-muted)' }}>{message.usedConnection.name}</span>
          {message.attempts && message.attempts.length > 1 && (
            <span>· {message.attempts.length - 1} fallback{message.attempts.length - 1 > 1 ? 's' : ''} before success</span>
          )}
        </div>
      )}
    </div>
  );
}
