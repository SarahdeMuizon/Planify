'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

type Manager = {
  name: string;
  email: string;
  role: string;
  created_at: string;
};

type Hotel = {
  id: number;
  name: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  managers: Manager[];
};

const STATUS_LABEL: Record<Hotel['status'], string> = {
  pending: 'En attente',
  approved: 'Approuvé',
  rejected: 'Rejeté',
};

const STATUS_STYLE: Record<Hotel['status'], string> = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
};

export default function PlatformAdminDashboardPage() {
  const router = useRouter();
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | Hotel['status']>('all');

  const load = useCallback(async () => {
    const res = await fetch('/api/platform-admin/hotels');
    if (res.status === 401) {
      router.push('/platform-admin');
      return;
    }
    if (!res.ok) {
      setError("Impossible de charger la liste des hôtels");
      return;
    }
    const data = await res.json();
    setHotels(data);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id: number, status: Hotel['status']) {
    setUpdatingId(id);
    const res = await fetch(`/api/platform-admin/hotels/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await load();
    } else {
      setError("Échec de la mise à jour du statut");
    }
    setUpdatingId(null);
  }

  async function handleLogout() {
    await fetch('/api/platform-admin/logout', { method: 'POST' });
    router.push('/platform-admin');
  }

  const visibleHotels = hotels?.filter((h) => filter === 'all' || h.status === filter) ?? [];
  const pendingCount = hotels?.filter((h) => h.status === 'pending').length ?? 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Administration Planify</h1>
            <p className="text-sm text-slate-500">
              {hotels ? `${hotels.length} hôtel(s)` : 'Chargement...'}
              {pendingCount > 0 && (
                <span className="ml-2 text-amber-600 font-medium">
                  · {pendingCount} en attente
                </span>
              )}
            </p>
          </div>
          <button onClick={handleLogout} className="btn-secondary text-sm">
            Déconnexion
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {error && (
          <p className="text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2 mb-4">{error}</p>
        )}

        <div className="flex gap-2 mb-4">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                filter === f
                  ? 'bg-celadon-700 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {f === 'all' ? 'Tous' : STATUS_LABEL[f]}
            </button>
          ))}
        </div>

        {!hotels && !error && (
          <p className="text-slate-500 text-sm">Chargement des hôtels...</p>
        )}

        {hotels && visibleHotels.length === 0 && (
          <p className="text-slate-500 text-sm">Aucun hôtel dans cette catégorie.</p>
        )}

        <div className="space-y-3">
          {visibleHotels.map((hotel) => (
            <div key={hotel.id} className="card p-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-slate-900">{hotel.name}</h2>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_STYLE[hotel.status]}`}
                    >
                      {STATUS_LABEL[hotel.status]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Créé le {new Date(hotel.created_at).toLocaleDateString('fr-FR')}
                  </p>
                  <div className="mt-2 space-y-0.5">
                    {hotel.managers.map((m, i) => (
                      <p key={i} className="text-sm text-slate-600">
                        {m.name} — {m.email}{' '}
                        <span className="text-slate-400">({m.role})</span>
                      </p>
                    ))}
                    {hotel.managers.length === 0 && (
                      <p className="text-sm text-slate-400 italic">Aucun manager</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  {hotel.status !== 'approved' && (
                    <button
                      disabled={updatingId === hotel.id}
                      onClick={() => updateStatus(hotel.id, 'approved')}
                      className="btn-primary text-sm px-3 py-1.5"
                    >
                      Approuver
                    </button>
                  )}
                  {hotel.status !== 'rejected' && (
                    <button
                      disabled={updatingId === hotel.id}
                      onClick={() => updateStatus(hotel.id, 'rejected')}
                      className="text-sm px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition"
                    >
                      Rejeter
                    </button>
                  )}
                  {hotel.status !== 'pending' && (
                    <button
                      disabled={updatingId === hotel.id}
                      onClick={() => updateStatus(hotel.id, 'pending')}
                      className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition"
                    >
                      Remettre en attente
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
