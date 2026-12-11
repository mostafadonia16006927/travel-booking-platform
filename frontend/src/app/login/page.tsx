'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useSearchParams } from 'next/navigation';


export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/';
  
  const router = useRouter();
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const res = await api.post('/auth/login', { email, password });
      login(res.data.user);
      router.push(redirectUrl);
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setError(errorObj?.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

    return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 bg-gradient-to-br from-slate-50 to-teal-50/30">
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl border border-[var(--border)]">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-[var(--text-main)]">Welcome back</h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Sign in to continue your journey.</p>
        </div>
        
        <form className="space-y-5" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm border border-red-100">
              {error}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-[var(--text-main)] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-[var(--text-main)] focus:border-[var(--primary)] focus:ring-2 focus:ring-teal-100 outline-none transition"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-main)] mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-[var(--text-main)] focus:border-[var(--primary)] focus:ring-2 focus:ring-teal-100 outline-none transition"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-[var(--primary)] text-white font-semibold hover:bg-[var(--primary-hover)] transition disabled:opacity-50"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-semibold text-[var(--primary)] hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );

  
}