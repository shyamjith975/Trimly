'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ScanLine } from 'lucide-react';

import { apiFetch } from '@/lib/api';

export default function SalonLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('owner@velvetstudio.local');
  const [password, setPassword] = useState('TrimlySalon@2026');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      }, false);
      const data = await res.json();
      if (!res.ok) {
        setError(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Sign in failed');
        return;
      }
      router.push('/');
    } catch {
      setError('Could not reach Trimly API.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F2EC] text-[#1B1C19] grid grid-cols-1 lg:grid-cols-12">
      <div className="hidden lg:flex lg:col-span-5 bg-[#1B1C19] text-[#FBFAF6] p-12 flex-col justify-between">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-full bg-[#D8F238] text-[#1B1C19] flex items-center justify-center font-editorial text-xl">T</div>
            <span className="font-editorial text-2xl">Trimly Partner</span>
          </Link>
          <h1 className="font-editorial text-5xl leading-[1.08] mt-16">
            Recurring revenue for <em className="italic font-normal text-[#D8F238]">independent</em> salons.
          </h1>
          <p className="text-sm text-[#C6C4BA] mt-5 leading-relaxed max-w-sm">
            Scan customer QR passes, manage daily chairs, build client retention, and reconcile every settlement from one calm workspace.
          </p>
        </div>
        <div className="rounded-[26px] bg-[#262722] p-5 space-y-2 text-xs text-[#C6C4BA]">
          <ScanLine className="h-5 w-5 text-[#D8F238] mb-2" />
          <p className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#D8F238]" /> Server-verified QR redemption</p>
          <p className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#D8F238]" /> Branch &amp; staff RBAC roles</p>
          <p className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#D8F238]" /> Transparent payout ledger</p>
        </div>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="max-w-md w-full mx-auto space-y-7">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6F6D64] hover:text-[#1B1C19]">
            <ArrowLeft className="h-4 w-4" />
            Back to Partner Dashboard
          </Link>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Salon Staff &amp; Owners</p>
            <h2 className="font-editorial text-4xl mt-1">Partner sign in.</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">{error}</div>}
            <div>
              <label className="text-xs font-medium text-[#5C5B53]">Email or Phone</label>
              <input required value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="mt-1.5 w-full rounded-2xl bg-[#FBFAF6] border border-[#E1DDD2] px-4 py-3.5 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-[#5C5B53]">Password</label>
              <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 w-full rounded-2xl bg-[#FBFAF6] border border-[#E1DDD2] px-4 py-3.5 text-sm" />
            </div>
            <button disabled={loading} type="submit" className="w-full rounded-full bg-[#D8F238] text-[#1B1C19] py-4 text-sm font-semibold hover:bg-[#CCE72C] inline-flex items-center justify-center gap-2 disabled:opacity-60">
              {loading ? 'Signing in...' : 'Open Salon Studio'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="text-xs text-[#6F6D64]">
            Demo credentials pre-filled for <strong>Velvet Grooming Studio</strong>.{' '}
            <a href="http://localhost:3001" className="underline hover:text-[#1B1C19]">Customer site</a>
          </p>
        </div>
      </div>
    </div>
  );
}
