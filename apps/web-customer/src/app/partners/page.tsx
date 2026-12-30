'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  Check,
  ChevronRight,
  QrCode,
  Receipt,
  Repeat,
  ShieldCheck,
  Store,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

const OWNER_BENEFITS = [
  {
    icon: Repeat,
    title: 'Predictable recurring revenue',
    body: 'Move beyond slow weekdays and uncertain walk-ins. Members subscribe monthly or annually to your specific branch, creating steady repeat visits.',
    bg: 'bg-[#ECF4B0]',
  },
  {
    icon: Users,
    title: 'Stronger customer retention',
    body: 'Because each Trimly pass is pinned to your salon branch, members come back to you month after month instead of hopping between competitors.',
    bg: 'bg-[#DCE3CC]',
  },
  {
    icon: QrCode,
    title: 'Zero screenshot or duplicate fraud',
    body: 'Every redemption is checked against the backend with short-lived QR tokens, idempotency locks, branch matching, and remaining credit verification.',
    bg: 'bg-[#ECDCD6]',
  },
  {
    icon: Receipt,
    title: 'Free day-to-day Salon OS included',
    body: 'Run appointments, member check-ins, service catalogue, customer CRM, walk-in POS billing, and staff attendance from one clean workspace.',
    bg: 'bg-[#FBFAF6] border border-[#E6E2D8]',
  },
  {
    icon: Wallet,
    title: 'Transparent payouts & ledger',
    body: 'Track every member allocation, completed redemption, pending payable, and settlement reference — backed by a double-entry financial ledger.',
    bg: 'bg-[#FBFAF6] border border-[#E6E2D8]',
  },
  {
    icon: TrendingUp,
    title: 'Sell add-ons & grow ticket size',
    body: 'Convert routine haircut subscribers into higher-value colouring, hair spa, facial, and wedding package customers with separate POS billing.',
    bg: 'bg-[#DCE3CC]',
  },
];

const SAAS_TIERS = [
  {
    name: 'Starter',
    price: '₹499/mo',
    tag: 'Essential ops',
    bg: 'bg-[#FBFAF6] border border-[#E6E2D8]',
    features: ['Online appointments & calendar', 'Customer database & visit log', 'Basic membership verification', 'Daily booking reports'],
  },
  {
    name: 'Growth',
    price: '₹999/mo',
    tag: 'Most popular',
    bg: 'bg-[#DCE3CC]',
    features: ['Everything in Starter', 'Full Salon CRM & preferences', 'Staff schedules & attendance', 'Revenue & retention analytics'],
  },
  {
    name: 'Business Pro',
    price: '₹1,999/mo',
    tag: 'Scaling salons',
    bg: 'bg-[#ECF4B0]',
    features: ['Everything in Growth', 'Marketing & renewal reminders', 'Loyalty & segmentation tools', 'Multi-branch controls & insights'],
  },
];

export default function SalonPartnersLandingPage() {
  const [branchCount, setBranchCount] = useState(5);
  const [planCount, setPlanCount] = useState(10);

  useEffect(() => {
    apiFetch('/salons', {}, false)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setBranchCount(data.length);
      })
      .catch(() => {});
    apiFetch('/plans', {}, false)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setPlanCount(data.length);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F2EC] text-[#1B1C19]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#F4F2EC]/90 backdrop-blur-md border-b border-[#E1DDD2]">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-full bg-[#1B1C19] text-[#D8F238] flex items-center justify-center font-editorial text-xl">
              T
            </div>
            <div>
              <span className="font-editorial text-2xl tracking-tight leading-none">Trimly</span>
              <span className="ml-2 text-[10px] font-semibold uppercase tracking-[0.14em] px-2 py-0.5 rounded-full bg-[#1B1C19] text-[#D8F238]">
                Partners
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5B53]">
            <a href="#owner-benefits" className="hover:text-[#1B1C19] transition">Benefits</a>
            <a href="#economics" className="hover:text-[#1B1C19] transition">Earnings</a>
            <a href="#os" className="hover:text-[#1B1C19] transition">Salon OS</a>
            <a href="#saas" className="hover:text-[#1B1C19] transition">SaaS Plans</a>
            <Link href="/" className="hover:text-[#1B1C19] transition">For Customers</Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <a href="/salon/login" className="px-4 py-2.5 rounded-full text-sm font-medium text-[#1B1C19] hover:bg-[#EAE7DE] transition">
              Partner Login
            </a>
            <a
              href="/salon"
              className="px-5 py-2.5 rounded-full bg-[#D8F238] text-[#1B1C19] text-sm font-semibold hover:bg-[#CCE72C] transition inline-flex items-center gap-1.5"
            >
              Open Salon OS
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ECF4B0] text-[#1B1C19] text-xs font-semibold tracking-wide">
            <Store className="h-3.5 w-3.5" />
            Built for independent salons in Kerala &amp; across India
          </div>

          <h1 className="font-editorial text-5xl sm:text-6xl lg:text-[62px] leading-[1.05] text-[#1B1C19]">
            Turn walk-in uncertainty into <em className="italic font-normal">predictable</em> monthly revenue.
          </h1>

          <p className="text-base sm:text-lg text-[#5C5B53] max-w-xl leading-relaxed">
            Trimly brings recurring grooming members directly to your branch and equips your team with an integrated Salon Operating System — QR redemption verification, appointments, CRM, POS billing, staff, and transparent settlements.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="/salon/login"
              className="px-7 py-4 rounded-full bg-[#1B1C19] text-[#D8F238] text-sm font-semibold hover:bg-[#2A2B26] transition inline-flex items-center gap-2"
            >
              Launch Salon Partner OS
              <ChevronRight className="h-4 w-4" />
            </a>
            <a
              href="#economics"
              className="px-7 py-4 rounded-full bg-[#EAE7DE] text-[#1B1C19] text-sm font-semibold hover:bg-[#E1DDD2] transition"
            >
              See payout breakdown
            </a>
          </div>

          <div className="pt-3 flex flex-wrap gap-6 text-xs text-[#6F6D64] font-medium">
            <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[#3F6212]" /> 84.51% salon share on base plan</span>
            <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[#3F6212]" /> Zero duplicate redemptions</span>
            <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[#3F6212]" /> {branchCount} active launch partners</span>
          </div>
        </div>

        {/* Economics Card */}
        <div id="economics" className="lg:col-span-5 space-y-4">
          <div className="rounded-[34px] bg-[#1B1C19] text-[#FBFAF6] p-7 shadow-[0_26px_55px_-28px_rgba(27,28,25,0.6)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8F238]">
              Illustrative Monthly Revenue Split
            </p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="font-editorial text-5xl">₹300</span>
              <span className="text-sm text-[#9E9C93]">/ member allocated to your salon</span>
            </div>
            <p className="text-xs text-[#C6C4BA] mt-2">
              On the illustrative ₹355/month basic membership (₹300 salon · ₹55 Trimly gross allocation).
            </p>

            <div className="mt-6 space-y-2.5 text-xs">
              <div className="rounded-2xl bg-[#262722] p-3.5 flex justify-between items-center">
                <span className="text-[#C6C4BA]">100 active members</span>
                <span className="font-editorial text-xl text-[#D8F238]">₹30,000/mo</span>
              </div>
              <div className="rounded-2xl bg-[#262722] p-3.5 flex justify-between items-center">
                <span className="text-[#C6C4BA]">250 active members</span>
                <span className="font-editorial text-xl text-[#D8F238]">₹75,000/mo</span>
              </div>
              <div className="rounded-2xl bg-[#262722] p-3.5 flex justify-between items-center">
                <span className="text-[#C6C4BA]">500 active members</span>
                <span className="font-editorial text-xl text-[#D8F238]">₹1,50,000/mo</span>
              </div>
            </div>

            <p className="text-[11px] text-[#8E8C82] mt-4">
              Illustrative allocation before taxes/adjustments; actual payouts follow your contracted settlement schedule.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-[24px] bg-[#DCE3CC] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#565E47]">Salon Share</p>
              <p className="font-editorial text-3xl mt-1">84.51%</p>
              <p className="text-xs text-[#4F5446] mt-0.5">On ₹355 base plan</p>
            </div>
            <div className="rounded-[24px] bg-[#ECDCD6] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#765D56]">Live Plan Types</p>
              <p className="font-editorial text-3xl mt-1">{planCount}</p>
              <p className="text-xs text-[#6A554E] mt-0.5">Ready to sell at desk</p>
            </div>
          </div>
        </div>
      </section>

      {/* Owner Benefits */}
      <section id="owner-benefits" className="bg-[#FBFAF6] border-y border-[#E1DDD2] py-20">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">How Salon Owners Benefit</p>
          <h2 className="font-editorial text-4xl sm:text-5xl mt-2 max-w-2xl">
            More than a customer app — a daily operating advantage.
          </h2>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {OWNER_BENEFITS.map(({ icon: Icon, title, body, bg }) => (
              <div key={title} className={`rounded-[28px] p-6 ${bg} space-y-3`}>
                <div className="h-11 w-11 rounded-2xl bg-[#1B1C19] text-[#D8F238] flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-editorial text-2xl leading-snug">{title}</h3>
                <p className="text-sm text-[#5C5B53] leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Inside the Salon Partner OS */}
      <section id="os" className="max-w-6xl mx-auto px-6 py-20">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Integrated Operating System</p>
        <h2 className="font-editorial text-4xl sm:text-5xl mt-2">One workspace your staff will actually use every day.</h2>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: QrCode, title: 'QR Scanner & Desk Sales', desc: 'Verify member passes, block duplicates, and enroll walk-ins straight at the counter.' },
            { icon: Calendar, title: 'Appointments & Walk-ins', desc: 'Track bookings, avoid overlaps, and mark visits completed in one tap.' },
            { icon: UserCheck, title: 'CRM & Staff Roles', desc: 'Keep customer history, stylist assignments, attendance, and RBAC permissions.' },
            { icon: BarChart3, title: 'POS, Inventory & Earnings', desc: 'Bill add-on services, track stock alerts, and reconcile pending settlements.' },
          ].map(({ icon: Icon, title, desc }, i) => (
            <div key={title} className={`rounded-[26px] p-6 ${i % 2 === 0 ? 'bg-[#FBFAF6] border border-[#E6E2D8]' : 'bg-[#EAE7DE]'} space-y-2.5`}>
              <Icon className="h-5 w-5 text-[#1B1C19]" />
              <h3 className="font-editorial text-xl">{title}</h3>
              <p className="text-sm text-[#5C5B53] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Optional SaaS Tiers */}
      <section id="saas" className="bg-[#FBFAF6] border-y border-[#E1DDD2] py-20">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Optional Growth Software</p>
          <h2 className="font-editorial text-4xl sm:text-5xl mt-2">Core membership tools stay accessible. Upgrade when you scale.</h2>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
            {SAAS_TIERS.map((tier) => (
              <div key={tier.name} className={`rounded-[30px] p-7 ${tier.bg} flex flex-col justify-between space-y-5`}>
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-[#1B1C19] text-[#D8F238] text-[10px] font-semibold uppercase tracking-[0.12em]">
                    {tier.tag}
                  </span>
                  <div className="flex items-baseline justify-between mt-4">
                    <h3 className="font-editorial text-3xl">{tier.name}</h3>
                    <span className="font-editorial text-2xl">{tier.price}</span>
                  </div>
                  <ul className="mt-5 space-y-2.5 text-sm text-[#4F5446]">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-[#3F6212] shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <a
                  href="/salon/login"
                  className="w-full py-3 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold text-center hover:bg-[#2A2B26] transition"
                >
                  Start with {tier.name}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="rounded-[34px] bg-[#1B1C19] text-[#FBFAF6] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D8F238]">
              <ShieldCheck className="h-4 w-4" />
              Verified Partner Onboarding
            </div>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-tight">
              Ready to build recurring income for your salon?
            </h2>
            <p className="text-sm text-[#C6C4BA]">
              Log in with your partner credentials to explore the live Salon Partner OS connected directly to PostgreSQL and Super Admin.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href="/salon/login"
              className="px-7 py-4 rounded-full bg-[#D8F238] text-[#1B1C19] text-sm font-semibold hover:bg-[#CCE72C] inline-flex items-center gap-2"
            >
              Partner Sign In
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              href="/"
              className="px-7 py-4 rounded-full bg-[#2A2B26] text-[#FBFAF6] text-sm font-semibold hover:bg-[#383932]"
            >
              View Customer Landing
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1B1C19] text-[#C6C4BA] py-12">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} Trimly Partner Network · Subscriptions + Salon Operating Infrastructure</p>
          <div className="flex flex-wrap gap-6">
            <Link href="/" className="hover:text-white">Customer Site</Link>
            <a href="/salon" className="hover:text-white">Salon OS</a>
            <a href="/admin" className="hover:text-white">Super Admin</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
