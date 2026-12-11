'use client';

import { useEffect, useState } from 'react';
import { api } from '@/api/axios';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  providerId?: string;
}

interface Provider {
  _id: string;
  name: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Provider lists for the dropdown
  const [hotels, setHotels] = useState<Provider[]>([]);
  const [airlines, setAirlines] = useState<Provider[]>([]);

  // Form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('hotel_moderator');
  const [providerId, setProviderId] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/accounts');
      setUsers(res.data.items || res.data);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const fetchProviders = async () => {
    try {
      // Fetch hotels and airlines to populate the dropdown
      const [hotelsRes, airlinesRes] = await Promise.all([
        api.get('/hotels').catch(() => ({ data: { data: [] } })),
        api.get('/airlines').catch(() => ({ data: [] })),
      ]);
      setHotels(hotelsRes.data.data || hotelsRes.data || []);
      setAirlines(airlinesRes.data || []);
    } catch {
      console.error('Failed to load providers');
    }
  };

  useEffect(() => {
    const init = async () => {
      await fetchUsers();
      await fetchProviders();
    };
    void init();
  }, []);

  const handleCreateModerator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!providerId) return alert('Please select a provider from the dropdown.');
    setCreating(true);
    try {
      await api.post('/admin/moderators', {
        name,
        email,
        temporaryPassword: password,
        role,
        providerId,
      });
      setShowCreateForm(false);
      setName(''); setEmail(''); setPassword(''); setProviderId('');
      await fetchUsers();
      alert('Moderator created successfully!');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      alert(e?.response?.data?.message || 'Failed to create moderator');
    } finally {
      setCreating(false);
    }
  };

  const toggleStatus = async (id: string, currentStatus: string) => {
    try {
      const action = currentStatus === 'active' ? 'suspend' : 'reactivate';
      await api.patch(`/admin/accounts/${id}/${action}`);
      await fetchUsers();
    } catch {
      alert('Failed to update status');
    }
  };

  const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none";

  if (loading) return <div className="p-12 text-center text-slate-500">Loading accounts...</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Account Management</h1>
          <p className="text-slate-500">Manage moderators, suspend users, and view accounts.</p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
        >
          {showCreateForm ? 'Close Form' : '+ Create Moderator'}
        </button>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-4 text-red-700 border border-red-200">{error}</div>}

      {showCreateForm && (
        <form onSubmit={handleCreateModerator} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Create Moderator</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="text-sm font-semibold text-slate-700">Name
              <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </label>
            <label className="text-sm font-semibold text-slate-700">Email
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </label>
            <label className="text-sm font-semibold text-slate-700">Temporary Password
              <input required type="text" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
            </label>
            <label className="text-sm font-semibold text-slate-700">Role
              <select value={role} onChange={(e) => { setRole(e.target.value); setProviderId(''); }} className={inputClass}>
                <option value="hotel_moderator">Hotel Moderator</option>
                <option value="airline_moderator">Airline Moderator</option>
              </select>
            </label>
            
            <label className="text-sm font-semibold text-slate-700 md:col-span-2">
              Assigned Provider
              <select required value={providerId} onChange={(e) => setProviderId(e.target.value)} className={inputClass}>
                <option value="">Select a provider...</option>
                {role === 'hotel_moderator' && hotels.map((h) => (
                  <option key={h._id} value={h._id}>{h.name}</option>
                ))}
                {role === 'airline_moderator' && airlines.map((a) => (
                  <option key={a._id} value={a._id}>{a.name}</option>
                ))}
              </select>
            </label>
          </div>
          <button type="submit" disabled={creating} className="rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50">
            {creating ? 'Creating...' : 'Create Account'}
          </button>
        </form>
      )}

      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold">Name</th>
                <th className="px-6 py-4 font-semibold">Email</th>
                <th className="px-6 py-4 font-semibold">Role</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-6 py-4 font-medium text-slate-900">{u.name}</td>
                  <td className="px-6 py-4 text-slate-600">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className="capitalize rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {u.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${u.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => toggleStatus(u._id, u.status)}
                        className={`text-sm font-semibold ${u.status === 'active' ? 'text-red-600 hover:text-red-800' : 'text-green-600 hover:text-green-800'}`}
                      >
                        {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}