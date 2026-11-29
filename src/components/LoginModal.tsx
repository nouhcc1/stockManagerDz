import React, { useEffect, useState } from 'react';
import { Lock, UserCheck } from 'lucide-react';

interface UserInfo {
  id: number;
  username: string;
  role: string;
  full_name: string;
}

interface Props {
  onLogin: (user: UserInfo) => void;
}

export const LoginModal: React.FC<Props> = ({ onLogin }) => {
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [error, setError] = useState('');

  useEffect(() => {
    window.api.listUsers().then((list: UserInfo[]) => {
      setUsers(list);
      if (list.length > 0 && !list.some((u: UserInfo) => u.username === username)) {
        setUsername(list[0].username);
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const user = await window.api.authenticate(username, password);
    if (!user) {
      setError('Mot de passe incorrect.');
      return;
    }
    onLogin(user);
  };

  return (
    <div
      style={{
        height: '100vh',
        width: '100vw',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          background: '#ffffff',
          borderRadius: 12,
          padding: 28,
          width: 380,
          boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: '#2563eb',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Lock size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>StockManagerDZ</h2>
            <p style={{ fontSize: 12, color: '#64748b' }}>Gestion Commerciale &amp; Stock</p>
          </div>
        </div>

        <div className="field" style={{ marginBottom: 12 }}>
          <label>Utilisateur</label>
          <select className="select" value={username} onChange={(e) => setUsername(e.target.value)}>
            {users.map((u) => (
              <option key={u.id} value={u.username}>
                {u.username} — {u.full_name} ({u.role})
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ marginBottom: 14 }}>
          <label>Mot de passe</label>
          <input
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
          <span style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
            Par défaut : admin / admin ou AMEUR / 1234
          </span>
        </div>

        {error && (
          <div
            style={{
              background: '#fee2e2',
              color: '#991b1b',
              padding: '7px 10px',
              borderRadius: 6,
              fontSize: 12,
              marginBottom: 12,
            }}
          >
            {error}
          </div>
        )}

        <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '9px 14px' }}>
          <UserCheck size={16} />
          Se connecter
        </button>
      </form>
    </div>
  );
};
