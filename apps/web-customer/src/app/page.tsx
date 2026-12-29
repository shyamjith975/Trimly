'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  Wallet,
} from 'lucide-react';

import { apiFetch } from '@/lib/api';

type Plan = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: string;
  pricePaise: number;
  salonAllocationPaise: number;
  platformAllocationPaise: number;
  includedCredits: number;
  durationDays: number;
};

type Salon = {
  id: string;
  businessName: string;
  description: string | null;
  branches: Array<{
    id: string;
    name: string;
    area: string | null;
    city: string;
    pincode: string;
    ratingAverage: number;
    ratingCount: number;
    services: Array<{ id: string; name: string; standardPricePaise: number; durationMinutes: number }>;
  }>;
};

const PASTEL_CARDS = ['bg-[#ECF4B0]', 'bg-[#DCE3CC]', 'bg-[#ECDCD6]', 'bg-[#FBFAF6]'];

const FAQS = [
  {
    q: 'Can I use one Trimly membership at any salon?',
    a: 'No. Every membership is assigned to one chosen partner salon branch so your salon gets predictable monthly revenue and knows your preferences. You can request a controlled branch transfer anytime if you move or a salon closes.',
  },
  {
    q: 'How do QR redemptions prevent misuse?',
    a: 'Your digital pass carries a short-lived, revocable verification token — never raw personal data. Salon staff scan it against our backend, which validates membership status, assigned branch, service eligibility, and available credits transactionally.',
  },
  {
    q: 'What happens to my money if a partner salon closes?',
    a: 'Trimly tracks deferred obligations, salon payables, and platform revenue separately in a double-entry ledger. If a branch closes or is suspended, affected members are identified immediately for transfer to an eligible salon or authorised refund.',
  },
  {
    q: 'Can families share credits on one plan?',
    a: 'Yes. Eligible family plans let the primary member add family or child profiles and manage shared or individual credit pools based on plan configuration.',
  },
];

function formatInr(paise: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export default function TrimlyLandingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [salons, setSalons] = useState<Salon[]>([]);
  const [planFilter, setPlanFilter] = useState('ALL');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    apiFetch('/plans', {}, false)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setPlans(Array.isArray(data) ? data : []))
      .catch(() => {});
    apiFetch('/salons', {}, false)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setSalons(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const filteredPlans =
    planFilter === 'ALL' ? plans : plans.filter((p) => p.category.includes(planFilter));

  const branches = salons.flatMap((s) =>
    s.branches.map((b) => ({ ...b, salonName: s.businessName, salonDescription: s.description })),
  );

  return (
    <div className="min-h-screen bg-[#F4F2EC] text-[#1B1C19]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#F4F2EC]/90 backdrop-blur-md border-b border-[#E1DDD2]">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-full bg-[#1B1C19] text-[#D8F238] flex items-center justify-center font-editorial text-xl">
              T
            </div>
            <span className="font-editorial text-2xl tracking-tight">Trimly</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5B53]">
            <a href="#how-it-works" className="hover:text-[#1B1C19] transition">How it works</a>
            <a href="#plans" className="hover:text-[#1B1C19] transition">Plans</a>
            <a href="#salons" className="hover:text-[#1B1C19] transition">Salons</a>
            <a href="#partners" className="hover:text-[#1B1C19] transition">For Salons</a>
            <a href="#faq" className="hover:text-[#1B1C19] transition">FAQ</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="px-4 py-2.5 rounded-full text-sm font-medium text-[#1B1C19] hover:bg-[#EAE7DE] transition"
            >
              Sign in
            </Link>
            <Link
              href="/login?mode=register"
              className="px-5 py-2.5 rounded-full bg-[#D8F238] text-[#1B1C19] text-sm font-semibold hover:bg-[#CCE72C] transition inline-flex items-center gap-1.5"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ECF4B0] text-[#1B1C19] text-xs font-semibold tracking-wide">
            <Sparkles className="h-3.5 w-3.5" />
            Launching in Kerala · Kozhikode · Kochi · Trivandrum · Thrissur
          </div>

          <h1 className="font-editorial text-5xl sm:text-6xl lg:text-[64px] leading-[1.05] text-[#1B1C19]">
            Your monthly grooming <em className="italic font-normal">ritual</em>, made predictable.
          </h1>

          <p className="text-base sm:text-lg text-[#5C5B53] max-w-xl leading-relaxed">
            Trimly connects you with independent partner salons through simple recurring memberships. Pick one trusted branch, pay one predictable fee, book effortlessly, and redeem with your server-verified QR pass.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/login?mode=register"
              className="px-7 py-4 rounded-full bg-[#1B1C19] text-[#D8F238] text-sm font-semibold hover:bg-[#2A2B26] transition inline-flex items-center gap-2"
            >
              Start your membership
              <ChevronRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="px-7 py-4 rounded-full bg-[#EAE7DE] text-[#1B1C19] text-sm font-semibold hover:bg-[#E1DDD2] transition"
            >
              Explore dashboard
            </Link>
          </div>

          <div className="pt-4 flex flex-wrap gap-6 text-xs text-[#6F6D64] font-medium">
            <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[#3F6212]" /> No hidden charges</span>
            <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[#3F6212]" /> Branch-pinned transparency</span>
            <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[#3F6212]" /> Server-verified QR passes</span>
          </div>
        </div>

        {/* Hero Interactive Visual Stack */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-[34px] bg-[#1B1C19] text-[#FBFAF6] p-7 shadow-[0_26px_55px_-28px_rgba(27,28,25,0.6)]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9E9C93]">
                  Example Base Membership
                </p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="font-editorial text-5xl">₹355</span>
                  <span className="text-sm text-[#9E9C93]">/ month</span>
                </div>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-[#2A2B26] flex items-center justify-center">
                <QrCode className="h-6 w-6 text-[#D8F238]" />
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <span
                  key={i}
                  className={`h-7 flex-1 rounded-full ${i < 2 ? 'bg-[#D8F238]' : 'bg-[#32332E]'}`}
                />
              ))}
            </div>
            <p className="text-xs text-[#C6C4BA] mt-3">
              2 defined grooming sessions included every month · Reset &amp; audit logged
            </p>

            <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-[#262722] p-3">
                <p className="text-[#9E9C93]">Salon Allocation</p>
                <p className="font-editorial text-xl text-[#D8F238] mt-0.5">₹300</p>
              </div>
              <div className="rounded-2xl bg-[#262722] p-3">
                <p className="text-[#9E9C93]">Trimly Platform</p>
                <p className="font-editorial text-xl text-[#FBFAF6] mt-0.5">₹55</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-[24px] bg-[#DCE3CC] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#565E47]">Partner Salons</p>
              <p className="font-editorial text-3xl mt-1">{branches.length || 1}+</p>
              <p className="text-xs text-[#4F5446] mt-0.5">Verified &amp; approved</p>
            </div>
            <div className="rounded-[24px] bg-[#ECDCD6] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#765D56]">Active Plans</p>
              <p className="font-editorial text-3xl mt-1">{plans.length || 4}</p>
              <p className="text-xs text-[#6A554E] mt-0.5">Fully configurable</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-[#FBFAF6] border-y border-[#E1DDD2] py-20">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">How it works</p>
          <h2 className="font-editorial text-4xl sm:text-5xl mt-2 max-w-2xl">
            From discovery to fresh cut in four calm steps.
          </h2>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { step: '01', title: 'Discover a salon', body: 'Browse approved partner branches by city, area, PIN code, services, and ratings.', bg: 'bg-[#F4F2EC]' },
              { step: '02', title: 'Choose your plan', body: 'Pick monthly, annual, women’s beauty, or family plans tailored to your routine.', bg: 'bg-[#DCE3CC]' },
              { step: '03', title: 'Book & receive pass', body: 'Get an instant digital membership pass with a revocable, server-verified QR token.', bg: 'bg-[#ECF4B0]' },
              { step: '04', title: 'Visit & redeem', body: 'Salon staff scan your pass, confirm the service, and log every credit transparently.', bg: 'bg-[#ECDCD6]' },
            ].map((item) => (
              <div key={item.step} className={`rounded-[28px] p-6 ${item.bg}`}>
                <span className="inline-flex h-9 w-9 rounded-full bg-[#1B1C19] text-[#D8F238] items-center justify-center text-xs font-semibold">
                  {item.step}
                </span>
                <h3 className="font-editorial text-2xl mt-5">{item.title}</h3>
                <p className="text-sm text-[#5C5B53] mt-2 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Configurable Plans */}
      <section id="plans" className="max-w-6xl mx-auto px-6 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Membership Plans</p>
            <h2 className="font-editorial text-4xl sm:text-5xl mt-2">Honest, predictable pricing.</h2>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { key: 'ALL', label: 'All' },
              { key: 'MEN', label: 'Men' },
              { key: 'WOMEN', label: 'Women' },
              { key: 'FAMILY', label: 'Family' },
              { key: 'ANNUAL', label: 'Annual' },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setPlanFilter(f.key)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  planFilter === f.key
                    ? 'bg-[#1B1C19] text-[#FBFAF6]'
                    : 'bg-[#EAE7DE] text-[#5C5B53] hover:bg-[#E1DDD2]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredPlans.map((p, idx) => (
            <div key={p.id} className={`rounded-[30px] p-7 ${PASTEL_CARDS[idx % PASTEL_CARDS.length]} border border-[#E6E2D8]/80 flex flex-col justify-between`}>
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5B53]">
                      {p.includedCredits} credits · {p.durationDays} days
                    </p>
                    <h3 className="font-editorial text-3xl mt-1">{p.name}</h3>
                  </div>
                  <p className="font-editorial text-3xl shrink-0">{formatInr(p.pricePaise)}</p>
                </div>
                <p className="text-sm text-[#5C5B53] mt-3 leading-relaxed">{p.description}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#1B1C19]/10 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#4F5446] font-medium">
                  Salon {formatInr(p.salonAllocationPaise)} · Platform {formatInr(p.platformAllocationPaise)}
                </span>
                <Link
                  href={`/login?mode=register&plan=${encodeURIComponent(p.code)}`}
                  className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold hover:bg-[#2E2F2A] inline-flex items-center gap-1.5"
                >
                  Choose plan
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Salons */}
      <section id="salons" className="bg-[#FBFAF6] border-y border-[#E1DDD2] py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Partner Network</p>
              <h2 className="font-editorial text-4xl sm:text-5xl mt-2">Approved local salons.</h2>
            </div>
            <Link href="/dashboard?tab=explore" className="px-5 py-2.5 rounded-full bg-[#EAE7DE] text-sm font-semibold hover:bg-[#E1DDD2]">
              View all branches
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
            {branches.map((branch, idx) => (
              <div key={branch.id} className={`rounded-[30px] p-7 ${PASTEL_CARDS[(idx + 1) % PASTEL_CARDS.length]} space-y-5`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-full bg-[#1B1C19] text-[#D8F238] flex items-center justify-center font-editorial text-2xl shrink-0">
                      {branch.salonName.charAt(0)}
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5B53]">
                        ★ {branch.ratingAverage} ({branch.ratingCount} reviews)
                      </p>
                      <h3 className="font-editorial text-2xl">{branch.salonName}</h3>
                      <p className="text-sm text-[#5C5B53] inline-flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {branch.name} · {branch.city}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {branch.services.map((svc) => (
                    <div key={svc.id} className="rounded-2xl bg-[#FBFAF6]/85 px-4 py-3 flex justify-between text-xs">
                      <span className="font-medium">{svc.name} · {svc.durationMinutes}m</span>
                      <span className="font-semibold">{formatInr(svc.standardPricePaise)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For Salon Partners, SaaS Pricing & Ecosystem Engines */}
      <section id="partners" className="max-w-6xl mx-auto px-6 py-20 space-y-10">
        <div className="rounded-[34px] bg-[#1B1C19] text-[#FBFAF6] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8F238]">
              Three Business Engines
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-tight">
              Consumer memberships, Salon SaaS, and ecosystem growth.
            </h2>
            <p className="text-sm sm:text-base text-[#C6C4BA] leading-relaxed max-w-xl">
              Generate recurring monthly revenue, eliminate duplicate or screenshot redemptions, manage appointments and CRM, and track settlements backed by a double-entry financial ledger.
            </p>
            <div className="flex flex-wrap gap-3 pt-3">
              <a
                href="/salon"
                className="px-6 py-3.5 rounded-full bg-[#D8F238] text-[#1B1C19] text-sm font-semibold hover:bg-[#CCE72C] inline-flex items-center gap-2"
              >
                <Store className="h-4 w-4" />
                Open Salon Partner OS
              </a>
              <a
                href="/admin"
                className="px-6 py-3.5 rounded-full bg-[#2A2B26] text-[#FBFAF6] text-sm font-semibold hover:bg-[#383932] inline-flex items-center gap-2"
              >
                <ShieldCheck className="h-4 w-4 text-[#D8F238]" />
                Super Admin Dashboard
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5 text-xs">
            {[
              { icon: QrCode, title: 'Server QR Checks', desc: 'Short-lived revocable tokens' },
              { icon: Wallet, title: 'Double-Entry Ledger', desc: '84.51% salon · 15.49% platform' },
              { icon: Clock, title: 'AI Style Studio', desc: 'Optional ₹49/mo add-on' },
              { icon: ShieldCheck, title: 'Closure Protection', desc: 'Transfer or refund flows' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl bg-[#262722] p-4 space-y-2">
                <Icon className="h-5 w-5 text-[#D8F238]" />
                <p className="font-semibold text-sm text-[#FBFAF6]">{title}</p>
                <p className="text-[#9E9C93]">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Salon SaaS Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { name: 'Starter SaaS', price: '₹499/mo', bg: 'bg-[#FBFAF6] border border-[#E6E2D8]', perks: 'Appointments · Customer DB · Basic membership verification · Daily booking reports' },
            { name: 'Growth SaaS', price: '₹999/mo', bg: 'bg-[#DCE3CC]', perks: 'Everything in Starter · Full CRM · Staff management · Retention & revenue analytics · Reminders' },
            { name: 'Business Pro', price: '₹1,999/mo', bg: 'bg-[#ECF4B0]', perks: 'Everything in Growth · Marketing automation · Loyalty · AI business insights · Multi-branch' },
          ].map((tier) => (
            <div key={tier.name} className={`rounded-[28px] p-6 ${tier.bg} space-y-3`}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5B53]">B2B Salon Software</p>
              <div className="flex items-baseline justify-between">
                <h3 className="font-editorial text-2xl">{tier.name}</h3>
                <span className="font-editorial text-2xl">{tier.price}</span>
              </div>
              <p className="text-xs text-[#5C5B53] leading-relaxed">{tier.perks}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-4xl mx-auto px-6 pb-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">FAQ</p>
        <h2 className="font-editorial text-4xl mt-2 mb-8">Common questions</h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q} className="rounded-[24px] bg-[#FBFAF6] border border-[#E6E2D8] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left"
                >
                  <span className="font-medium text-base">{item.q}</span>
                  <ChevronDown className={`h-5 w-5 shrink-0 text-[#6F6D64] transition ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && (
                  <p className="px-6 pb-5 text-sm text-[#5C5B53] leading-relaxed">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1B1C19] text-[#C6C4BA] py-14">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row justify-between gap-8">
          <div className="space-y-3 max-w-sm">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-[#D8F238] text-[#1B1C19] flex items-center justify-center font-editorial text-lg">
                T
              </div>
              <span className="font-editorial text-2xl text-[#FBFAF6]">Trimly</span>
            </div>
            <p className="text-xs leading-relaxed text-[#9E9C93]">
              Unified subscription membership platform and operating infrastructure for independent partner salons.
            </p>
          </div>
          <div className="flex flex-wrap gap-10 text-sm">
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E9C93] font-semibold">Applications</p>
              <Link href="/login" className="block hover:text-white">Customer Login</Link>
              <Link href="/dashboard" className="block hover:text-white">Customer Dashboard</Link>
              <a href="/salon" className="block hover:text-white">Salon Partner Portal</a>
              <a href="/admin" className="block hover:text-white">Super Admin</a>
            </div>
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E9C93] font-semibold">Platform</p>
              <a href="/api/docs" target="_blank" rel="noreferrer" className="block hover:text-white">OpenAPI / Swagger</a>
              <a href="#plans" className="block hover:text-white">Membership Plans</a>
              <a href="#faq" className="block hover:text-white">FAQ</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
