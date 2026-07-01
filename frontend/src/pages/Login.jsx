import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(circle at 30% 20%, #121924 0%, #0B0F14 60%)',
    }}>
      <div className="card" style={{ width: 380, padding: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 26 }}>
          <svg width="30" height="30" viewBox="0 0 26 26" fill="none">
            <rect x="1" y="1" width="24" height="24" rx="6" fill="#151B23" stroke="#242E3A" />
            <circle cx="7" cy="8" r="2" fill="#34D399" />
            <circle cx="7" cy="18" r="2" fill="#F87171" />
            <circle cx="19" cy="13" r="2.4" fill="#5B8DEF" />
            <path d="M9 8H14a3 3 0 0 1 3 3v0" stroke="#3A4759" strokeWidth="1.4" fill="none" />
            <path d="M9 18H14a3 3 0 0 0 3-3v0" stroke="#3A4759" strokeWidth="1.4" fill="none" />
          </svg>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>LLM Router</div>
            <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>Admin Console</div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 14 }}>
            <label className="field-label">Username</label>
            <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label className="field-label">Password</label>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          {error && (
            <div style={{
              background: 'var(--offline-soft)', color: 'var(--offline)', padding: '9px 12px',
              borderRadius: 8, fontSize: 12.5, marginBottom: 16,
            }}>
              {error}
            </div>
          )}

          <button className="btn btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center', padding: 10 }} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div style={{ marginTop: 18, fontSize: 11.5, color: 'var(--text-faint)', textAlign: 'center' }}>
          First run defaults: <span className="mono">admin</span> / <span className="mono">admin123</span>
        </div>
      </div>
    </div>
  );
}
