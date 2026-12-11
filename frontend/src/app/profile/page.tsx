'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';

export default function ProfilePage() {
  const { user, isLoading, logout, updateUser  } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [currency, setCurrency] = useState('EGP');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

    useEffect(() => {
    const init = async () => {
      if (!isLoading && !user) {
        router.push('/login');
      } else if (user) {
        setName(user.name || '');
        setPhone(user.phone || '');
        setCurrency(user.preferredCurrency || 'EGP');
      }
    };
    void init();
  }, [user, isLoading, router]);


    const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await api.patch('/users/me', { name, phone, preferredCurrency: currency });
      setMessage('Profile updated successfully!');
      
      // Update the context so the Navbar updates instantly
      if (res.data) {
        updateUser(res.data); 
      } else if (user){
        updateUser({ ...user, name, phone, preferredCurrency: currency });
      }
    } catch (err: unknown) {
      // FIX: Renamed the variable from 'e' to 'errorObj' to avoid conflict
      const errorObj = err as { response?: { data?: { message?: string } } };
      setError(errorObj.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

 

  

  const handleDeactivate = async () => {
    if (!window.confirm('Are you sure you want to deactivate your account? You will be logged out and unable to log back in.')) return;
    try {
      await api.delete('/users/me');
      alert('Account deactivated successfully.');
      await logout();
      router.push('/');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      alert(e.response?.data?.message || 'Failed to deactivate account. You may have upcoming bookings.');
    }
  };

  if (isLoading || !user) return <div className="p-12 text-center text-slate-500">Loading...</div>;

  const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none";

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">My Profile</h1>
        <p className="text-slate-500">Manage your personal information and account settings.</p>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Personal Details</h2>
        
        {message && <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700 border border-green-200">{message}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">{error}</div>}

        <form onSubmit={handleUpdate} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-700">Full Name
            <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">Email (Read-only)
            <input disabled value={user.email} className={`${inputClass} bg-slate-50 text-slate-500`} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">Phone Number
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+20 123 456 7890" className={inputClass} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">Preferred Currency
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputClass}>
              <option value="EGP">EGP - Egyptian Pound</option>
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
              <option value="GBP">GBP - British Pound</option>
              <option value="SAR">SAR - Saudi Riyal</option>
              <option value="AED">AED - UAE Dirham</option>
            </select>
          </label>
          <button type="submit" disabled={saving} className="rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </section>

      <section className="bg-white rounded-2xl border border-red-200 p-6 shadow-sm">
        <h2 className="text-xl font-bold text-red-600 mb-2">Danger Zone</h2>
        <p className="text-sm text-slate-500 mb-4">Once you deactivate your account, you cannot log back in. You cannot deactivate if you have upcoming confirmed bookings.</p>
        <button onClick={handleDeactivate} className="rounded-xl border border-red-300 bg-red-50 px-6 py-2.5 text-sm font-bold text-red-600 hover:bg-red-100">
          Deactivate Account
        </button>
      </section>
    </div>
  );
}