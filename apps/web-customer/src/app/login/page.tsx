'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, QrCode, ShieldCheck } from 'lucide-react';

import { apiFetch } from '@/lib/api';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const preselectedPlan = searchParams.get('plan');

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('customer@trimly.local');
  const [password, setPassword] = useState('TrimlyUser@2026');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body =
        mode === 'login'
          ? { identifier, password }
          : {
              fullName,
              email: identifier.includes('@') ? identifier : undefined,
              phone: identifier.includes('@') ? undefined : identifier,
              password,
            };

      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      }, false);
      const data = await res.json();
      if (!res.ok) {
        setError(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Authentication failed');
        return;
      }

      const roles: string[] = data.user?.roles ?? [];
      if (roles.includes('super_admin')) {
        window.location.href = 'http://localhost:3000';
      } else if (roles.includes('salon_owner')) {
        window.location.href = 'http://localhost:3002';
      } else {
        router.push(preselectedPlan ? `/dashboard?tab=membership&plan=${encodeURIComponent(preselectedPlan)}` : '/dashboard');
      }
    } catch {
      setError('Could not connect to Trimly API at http://localhost:4000/api/v1');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F2EC] text-[#1B1C19] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Obsidian Editorial Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#1B1C19] text-[#FBFAF6] p-12 flex-col justify-between">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-full bg-[#D8F238] text-[#1B1C19] flex items-center justify-center font-editorial text-xl">
              T
            </div>
            <span className="font-editorial text-2xl">Trimly</span>
          </Link>

          <h1 className="font-editorial text-5xl leading-[1.08] mt-16">
            Begin your <em className="italic font-normal text-[#D8F238]">predictable</em> grooming ritual.
          </h1>
          <p className="text-sm text-[#C6C4BA] mt-5 leading-relaxed max-w-sm">
            One assigned salon branch, transparent monthly credits, and server-verified QR redemptions built to protect both members and independent salons.
          </p>
        </div>

        <div className="space-y-4">
          <div className="rounded-[26px] bg-[#262722] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#9E9C93] font-semibold">Digital Pass Security</span>
              <QrCode className="h-5 w-5 text-[#D8F238]" />
            </div>
            <div className="space-y-1.5 text-xs text-[#C6C4BA]">
              <p className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#D8F238]" /> Time-limited revocable QR tokens</p>
              <p className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#D8F238]" /> Zero raw PII embedded in passes</p>
              <p className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#D8F238]" /> Double-entry financial ledger</p>
            </div>
          </div>

          <p className="text-[11px] text-[#7D7B72] flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D8F238]" />
            Secured with JWT access &amp; rotating refresh sessions
          </p>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="max-w-md w-full mx-auto space-y-7">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6F6D64] hover:text-[#1B1C19]">
            <ArrowLeft className="h-4 w-4" />
            Back to Trimly home
          </Link>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">
              {mode === 'login' ? 'Member Access' : 'Create Account'}
            </p>
            <h2 className="font-editorial text-4xl mt-1">
              {mode === 'login' ? 'Welcome back.' : 'Join Trimly.'}
            </h2>
            {preselectedPlan && (
              <p className="mt-2 inline-block px-3 py-1 rounded-full bg-[#ECF4B0] text-xs font-semibold">
                Selected plan: {preselectedPlan}
              </p>
            )}
          </div>

          {/* Mode Toggle Pills */}
          <div className="inline-flex p-1.5 rounded-full bg-[#EAE7DE]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`px-5 py-2 rounded-full text-xs font-semibold transition ${
                mode === 'login' ? 'bg-[#1B1C19] text-[#FBFAF6]' : 'text-[#5C5B53]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`px-5 py-2 rounded-full text-xs font-semibold transition ${
                mode === 'register' ? 'bg-[#1B1C19] text-[#FBFAF6]' : 'text-[#5C5B53]'
              }`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
                {error}
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="text-xs font-medium text-[#5C5B53]">Full name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="mt-1.5 w-full rounded-2xl bg-[#FBFAF6] border border-[#E1DDD2] px-4 py-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B1C19]/20"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-[#5C5B53]">Email or mobile number</label>
              <input
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-2xl bg-[#FBFAF6] border border-[#E1DDD2] px-4 py-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B1C19]/20"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#5C5B53]">Password</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="mt-1.5 w-full rounded-2xl bg-[#FBFAF6] border border-[#E1DDD2] px-4 py-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B1C19]/20"
              />
            </div>

            <button
              disabled={loading}
              type="submit"
              className="w-full rounded-full bg-[#D8F238] text-[#1B1C19] py-4 text-sm font-semibold hover:bg-[#CCE72C] transition inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign in to dashboard' : 'Create Trimly account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {mode === 'login' && (
            <div className="rounded-[24px] bg-[#FBFAF6] border border-[#E1DDD2] p-4 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7D7B72]">
                Quick Demo Accounts (Local Dev)
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('customer@trimly.local');
                    setPassword('TrimlyUser@2026');
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#DCE3CC] text-xs font-semibold"
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('owner@velvetstudio.local');
                    setPassword('TrimlySalon@2026');
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#ECDCD6] text-xs font-semibold"
                >
                  Salon Owner
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('admin@trimly.local');
                    setPassword('TrimlyAdmin@2026');
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#ECF4B0] text-xs font-semibold"
                >
                  Super Admin
                </button>
              </div>
              <div className="pt-2 border-t border-[#E6E2D8] flex flex-wrap gap-4 text-xs text-[#6F6D64]">
                <a href="http://localhost:3002/login" className="underline hover:text-[#1B1C19]">Salon Portal Login</a>
                <a href="http://localhost:3000/login" className="underline hover:text-[#1B1C19]">Super Admin Login</a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F2EC]" />}>
      <LoginContent />
    </Suspense>
  );
}
