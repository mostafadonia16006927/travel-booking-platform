'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/api/axios';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      // Call the backend register endpoint
      await api.post('/auth/register', { name, email, password, termsAccepted: true });
      
      // After successful registration, redirect to login
      alert('Registration successful! Please log in.');
      router.push('/login');
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setError(errorObj?.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

    return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 bg-gradient-to-br from-slate-50 to-teal-50/30">
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl border border-[var(--border)]">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-[var(--text-main)]">Create an account</h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Join us and start exploring.</p>
        </div>
        
        <form className="space-y-5" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm border border-red-100">
              {error}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-[var(--text-main)] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] px-4 py-3 text-[var(--text-main)] focus:border-[var(--primary)] focus:ring-2 focus:ring-teal-100 outline-none transition"
            />
          </div>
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
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-[var(--primary)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );

  
}