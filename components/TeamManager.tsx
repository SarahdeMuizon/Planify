'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ManagerAccount {
  id: number;
  name: string;
  email: string;
  role: 'owner' | 'manager' | 'admin';
  created_at: string;
}

export default function TeamManager() {
  const { t } = useLanguage();
  const [managers, setManagers] = useState<ManagerAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [currentManagerId, setCurrentManagerId] = useState<number | null>(null);

  async function fetchTeam() {
    const res = await fetch('/api/auth/team');
    if (res.ok) setManagers(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    fetchTeam();
    fetch('/api/auth/me').then(r => r.json()).then(d => {
      // managerId isn't returned by /me today; kept null is fine, only used to hide self-delete.
      setCurrentManagerId(d.managerId ?? null);
    }).catch(() => {});
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    const res = await fetch('/api/auth/team', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    if (res.ok) {
      setShowForm(false);
      setName('');
      setEmail('');
      setPassword('');
      fetchTeam();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || t('team.error'));
    }
    setSaving(false);
  }

  async function handleRemove(m: ManagerAccount) {
    if (!confirm(t('team.confirmRemove', { name: m.name }))) return;
    await fetch(`/api/auth/team?id=${m.id}`, { method: 'DELETE' });
    fetchTeam();
  }

  return (
    <div className="p-4 max-w-screen-md mx-auto">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h1 className="text-lg font-semibold text-slate-900">{t('team.title')}</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary text-sm flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {t('team.add')}
        </button>
      </div>

      <p className="text-sm text-slate-500 mb-4">{t('team.description')}</p>

      <div className="card divide-y divide-slate-100">
        {loading ? (
          <div className="p-6 text-center text-slate-400 text-sm">{t('common.loading')}</div>
        ) : managers.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-sm">{t('team.none')}</div>
        ) : (
          managers.map((m) => (
            <div key={m.id} className="p-4 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center bg-celadon-100 text-celadon-700 font-semibold text-sm">
                {m.name[0]?.toUpperCase()}
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-slate-800 text-sm">{m.name}</div>
                <div className="text-xs text-slate-400">{m.email}</div>
              </div>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 uppercase">
                {m.role === 'owner' ? t('team.owner') : t('team.manager')}
              </span>
              {m.role !== 'owner' && m.id !== currentManagerId && (
                <button
                  onClick={() => handleRemove(m)}
                  title={t('common.delete')}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-sm p-5 shadow-xl">
            <h2 className="font-semibold text-slate-900 mb-4">{t('team.modalNew')}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('common.name')}</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('login.email')}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('team.tempPassword')}</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field"
                  required
                />
              </div>

              {error && (
                <p className="text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">{error}</p>
              )}

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? '...' : t('common.add')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
