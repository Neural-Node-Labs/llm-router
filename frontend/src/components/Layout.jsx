import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: OverviewIcon, end: true },
  { to: '/connections', label: 'Connections', icon: ConnIcon },
  { to: '/api-keys', label: 'API Keys', icon: KeyIcon },
  { to: '/logs', label: 'Logs', icon: LogsIcon },
  { to: '/playground', label: 'Playground', icon: ChatIcon },
];

export default function Layout() {
  const { username, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside
        style={{
          width: 232,
          flexShrink: 0,
          borderRight: '1px solid var(--border)',
          background: 'var(--panel)',
          display: 'flex',
          flexDirection: 'column',
          padding: '18px 12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 8px 22px' }}>
          <LogoMark />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14.5, letterSpacing: '-0.01em' }}>LLM Router</div>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Admin Console</div>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 12px',
                borderRadius: 8,
                fontSize: 13.5,
                fontWeight: isActive ? 600 : 500,
                color: isActive ? 'var(--text)' : 'var(--text-muted)',
                background: isActive ? 'var(--panel-2)' : 'transparent',
              })}
            >
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>

        <div style={{ borderTop: '1px solid var(--border-soft)', paddingTop: 12, marginTop: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', marginBottom: 8 }}>
            <div
              style={{
                width: 26, height: 26, borderRadius: '50%', background: 'var(--accent-soft)',
                color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
              }}
            >
              {username?.[0]?.toUpperCase() || 'A'}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{username}</div>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--text-muted)' }}
            onClick={() => { logout(); navigate('/login'); }}
          >
            Sign out
          </button>
        </div>
      </aside>

      <main style={{ flex: 1, minWidth: 0, padding: '28px 36px', maxWidth: 1180, margin: '0 auto' }}>
        <Outlet />
      </main>
    </div>
  );
}

function LogoMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <rect x="1" y="1" width="24" height="24" rx="6" fill="#151B23" stroke="#242E3A" />
      <circle cx="7" cy="8" r="2" fill="#34D399" />
      <circle cx="7" cy="18" r="2" fill="#F87171" />
      <circle cx="19" cy="13" r="2.4" fill="#5B8DEF" />
      <path d="M9 8H14a3 3 0 0 1 3 3v0" stroke="#3A4759" strokeWidth="1.4" fill="none" />
      <path d="M9 18H14a3 3 0 0 0 3-3v0" stroke="#3A4759" strokeWidth="1.4" fill="none" />
    </svg>
  );
}

function iconProps(extra) { return { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', ...extra }; }

function OverviewIcon() { return (<svg {...iconProps()}><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.3"/><rect x="9" y="1.5" width="5.5" height="8.5" rx="1.2" stroke="currentColor" strokeWidth="1.3"/><rect x="1.5" y="9.5" width="5.5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.3"/></svg>); }
function ConnIcon() { return (<svg {...iconProps()}><circle cx="3" cy="4" r="1.8" stroke="currentColor" strokeWidth="1.3"/><circle cx="3" cy="12" r="1.8" stroke="currentColor" strokeWidth="1.3"/><circle cx="13" cy="8" r="1.8" stroke="currentColor" strokeWidth="1.3"/><path d="M4.7 4.7L11.3 7.3M4.7 11.3L11.3 8.7" stroke="currentColor" strokeWidth="1.3"/></svg>); }
function KeyIcon() { return (<svg {...iconProps()}><circle cx="5" cy="11" r="3" stroke="currentColor" strokeWidth="1.3"/><path d="M7 9l6-6M11 3l1.5 1.5M13 5l1.5 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>); }
function LogsIcon() { return (<svg {...iconProps()}><rect x="1.5" y="1.5" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="1.3"/><path d="M4 5h8M4 8h8M4 11h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>); }
function ChatIcon() { return (<svg {...iconProps()}><path d="M2 3.5h12v7.5H6.5L3.5 13.5V11H2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>); }
