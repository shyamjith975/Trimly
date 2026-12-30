'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Gift,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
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

const USER_BENEFITS = [
  {
    icon: Wallet,
    title: 'Predictable monthly grooming budget',
    body: 'Stop paying separately at every visit. Lock in one clear monthly or annual price with defined service credits and zero surprise add-on fees.',
    bg: 'bg-[#ECF4B0]',
  },
  {
    icon: Calendar,
    title: 'Book ahead and skip the wait',
    body: 'Pick your preferred service, date, and open time slot in seconds. Reschedule or cancel within the window to restore eligible credits.',
    bg: 'bg-[#DCE3CC]',
  },
  {
    icon: MapPin,
    title: 'Consistent quality at your salon',
    body: 'Choose one verified partner salon near you so the same trusted team knows your style, preferences, and visit history every month.',
    bg: 'bg-[#ECDCD6]',
  },
  {
    icon: QrCode,
    title: 'One simple digital QR pass',
    body: 'No paper cards or awkward billing checks. Flash a short-lived, secure QR token at the desk — your credit updates instantly and transparently.',
    bg: 'bg-[#FBFAF6] border border-[#E6E2D8]',
  },
  {
    icon: Users,
    title: 'Made for individuals & families',
    body: 'Cover men, women, kids, couples, or a full household under one subscription with shared or allocated credit pools managed from one account.',
    bg: 'bg-[#FBFAF6] border border-[#E6E2D8]',
  },
  {
    icon: ShieldCheck,
    title: 'Protected if a salon closes',
    body: 'Unused entitlements are tracked in a separate ledger. If your branch ever suspends or closes, Trimly helps transfer you or issue a policy-compliant refund.',
    bg: 'bg-[#DCE3CC]',
  },
];

const FAQS = [
  {
    q: 'Why is my membership linked to one chosen salon?',
    a: 'Linking your plan to one branch ensures your preferred salon reserves predictable capacity for you, remembers your style, and delivers consistent quality — while keeping membership pricing affordable.',
  },
  {
    q: 'How do I know my remaining credits and payments are safe?',
    a: 'Every allocation, booking, cancellation restoration, and QR redemption is recorded in an auditable ledger inside your dashboard. QR codes use short-lived revocable tokens with zero raw personal data.',
  },
  {
    q: 'What happens if my assigned salon closes or becomes unavailable?',
    a: 'Trimly immediately pauses new bookings there, calculates your unused eligible credits, matches you with an eligible replacement branch for approval, or supports an authorised refund request.',
  },
  {
    q: 'Can I add my spouse or kids to one Trimly account?',
    a: 'Yes. Choose a Couple or Family plan to manage multiple profiles, book visits together, and track individual or shared credit usage from one dashboard.',
  },
];

function formatInr(paise: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export default function CustomerLandingPage() {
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
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#F4F2EC]/90 backdrop-blur-md border-b border-[#E1DDD2]">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-full bg-[#1B1C19] text-[#D8F238] flex items-center justify-center font-editorial text-xl">
              T
            </div>
            <span className="font-editorial text-2xl tracking-tight">Trimly</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5B53]">
            <a href="#benefits" className="hover:text-[#1B1C19] transition">Benefits</a>
            <a href="#compare" className="hover:text-[#1B1C19] transition">Why Trimly</a>
            <a href="#plans" className="hover:text-[#1B1C19] transition">Plans</a>
            <a href="#salons" className="hover:text-[#1B1C19] transition">Salons</a>
            <Link href="/partners" className="hover:text-[#1B1C19] transition inline-flex items-center gap-1">
              For Salon Owners
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link href="/login" className="px-4 py-2.5 rounded-full text-sm font-medium text-[#1B1C19] hover:bg-[#EAE7DE] transition">
              Sign in
            </Link>
            <Link
              href="/login?mode=register"
              className="px-5 py-2.5 rounded-full bg-[#D8F238] text-[#1B1C19] text-sm font-semibold hover:bg-[#CCE72C] transition inline-flex items-center gap-1.5"
            >
              Join Trimly
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ECF4B0] text-[#1B1C19] text-xs font-semibold tracking-wide">
            <Sparkles className="h-3.5 w-3.5" />
            Now launching across Kerala · Kozhikode · Kochi · Trivandrum · Thrissur
          </div>

          <h1 className="font-editorial text-5xl sm:text-6xl lg:text-[64px] leading-[1.05] text-[#1B1C19]">
            Look sharp every month — without the <em className="italic font-normal">surprise</em> salon bill.
          </h1>

          <p className="text-base sm:text-lg text-[#5C5B53] max-w-xl leading-relaxed">
            Trimly turns unpredictable salon visits into one calm monthly membership. Choose a verified salon near you, book your slot without waiting, check in with your digital QR pass, and enjoy predictable grooming all year.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/login?mode=register"
              className="px-7 py-4 rounded-full bg-[#1B1C19] text-[#D8F238] text-sm font-semibold hover:bg-[#2A2B26] transition inline-flex items-center gap-2"
            >
              Start your membership
              <ChevronRight className="h-4 w-4" />
            </Link>
            <a
              href="#benefits"
              className="px-7 py-4 rounded-full bg-[#EAE7DE] text-[#1B1C19] text-sm font-semibold hover:bg-[#E1DDD2] transition"
            >
              See member benefits
            </a>
          </div>

          <div className="pt-3 flex flex-wrap gap-6 text-xs text-[#6F6D64] font-medium">
            <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[#3F6212]" /> Plans starting at ₹299/mo</span>
            <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[#3F6212]" /> Zero surprise billing</span>
            <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-[#3F6212]" /> Closure &amp; refund protection</span>
          </div>
        </div>

        {/* Hero Member Pass Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-[34px] bg-[#1B1C19] text-[#FBFAF6] p-7 shadow-[0_26px_55px_-28px_rgba(27,28,25,0.6)]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8F238]">
                  Member Advantage · Base Plan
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
                <span key={i} className={`h-7 flex-1 rounded-full ${i < 2 ? 'bg-[#D8F238]' : 'bg-[#32332E]'}`} />
              ))}
            </div>
            <p className="text-xs text-[#C6C4BA] mt-3">
              2 defined grooming sessions included every month · Easy booking · Instant QR check-in
            </p>

            <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-[#262722] p-3">
                <p className="text-[#9E9C93]">Annual Prepaid Offer</p>
                <p className="font-editorial text-xl text-[#D8F238] mt-0.5">₹3,799</p>
              </div>
              <div className="rounded-2xl bg-[#262722] p-3">
                <p className="text-[#9E9C93]">Yearly Savings</p>
                <p className="font-editorial text-xl text-[#FBFAF6] mt-0.5">Save ₹461</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-[24px] bg-[#DCE3CC] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#565E47]">Verified Salons</p>
              <p className="font-editorial text-3xl mt-1">{branches.length || 5}</p>
              <p className="text-xs text-[#4F5446] mt-0.5">Across Kerala launch cities</p>
            </div>
            <div className="rounded-[24px] bg-[#ECDCD6] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#765D56]">Flexible Plans</p>
              <p className="font-editorial text-3xl mt-1">{plans.length || 10}</p>
              <p className="text-xs text-[#6A554E] mt-0.5">Men, women, kids &amp; family</p>
            </div>
          </div>
        </div>
      </section>

      {/* How Trimly Benefits Users */}
      <section id="benefits" className="bg-[#FBFAF6] border-y border-[#E1DDD2] py-20">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Why Members Love Trimly</p>
          <h2 className="font-editorial text-4xl sm:text-5xl mt-2 max-w-2xl">
            Everything that makes your monthly grooming effortless.
          </h2>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {USER_BENEFITS.map(({ icon: Icon, title, body, bg }) => (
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

      {/* Pay-Per-Visit vs Trimly Comparison */}
      <section id="compare" className="max-w-6xl mx-auto px-6 py-20">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">The Difference</p>
        <h2 className="font-editorial text-4xl sm:text-5xl mt-2">Pay-per-visit vs. Trimly membership.</h2>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-[30px] bg-[#EAE7DE] p-7 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F6D64]">Without Trimly</p>
            <h3 className="font-editorial text-3xl text-[#5C5B53]">Unpredictable every time</h3>
            <ul className="space-y-3 text-sm text-[#5C5B53]">
              <li>• Separate bills and fluctuating prices on every visit</li>
              <li>• Long weekend waiting lines with no live slot view</li>
              <li>• Switching salons and re-explaining your haircut style</li>
              <li>• No credit tracking, loyalty rewards, or family plans</li>
              <li>• Zero protection if a prepaid salon voucher shuts down</li>
            </ul>
          </div>

          <div className="rounded-[30px] bg-[#1B1C19] text-[#FBFAF6] p-7 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D8F238]">With Trimly</p>
            <h3 className="font-editorial text-3xl">Calm, predictable &amp; protected</h3>
            <ul className="space-y-3 text-sm text-[#D7D5CC]">
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-[#D8F238] shrink-0 mt-0.5" /> Fixed monthly fee with clearly defined grooming credits</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-[#D8F238] shrink-0 mt-0.5" /> Online slot booking, reminders &amp; easy rescheduling</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-[#D8F238] shrink-0 mt-0.5" /> Same trusted salon that knows your preferences</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-[#D8F238] shrink-0 mt-0.5" /> Digital QR pass, referral rewards &amp; family sharing</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-[#D8F238] shrink-0 mt-0.5" /> Controlled branch transfer or refund if a salon closes</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Extra Member Perks */}
      <section className="bg-[#FBFAF6] border-y border-[#E1DDD2] py-16">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { icon: Gift, title: 'Referral & birthday rewards', desc: 'Earn reward points when friends join through your code and unlock special renewal benefits.' },
            { icon: Clock, title: 'Flexible renewal control', desc: 'Track your renewal date, pause eligible plans, download GST-ready receipts, and request upgrades.' },
            { icon: Sparkles, title: 'AI Style Studio (Optional)', desc: 'Preview hairstyles, beard shapes, and colours before you sit in the chair (clearly labelled as simulations).' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-[26px] bg-[#F4F2EC] p-6 space-y-2.5">
              <Icon className="h-5 w-5 text-[#1B1C19]" />
              <h3 className="font-editorial text-xl">{title}</h3>
              <p className="text-sm text-[#5C5B53] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Live Configurable Plans */}
      <section id="plans" className="max-w-6xl mx-auto px-6 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Membership Plans</p>
            <h2 className="font-editorial text-4xl sm:text-5xl mt-2">Pick the plan that fits your routine.</h2>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { key: 'ALL', label: 'All' },
              { key: 'MEN', label: 'Men' },
              { key: 'WOMEN', label: 'Women' },
              { key: 'CHILD', label: 'Kids' },
              { key: 'FAMILY', label: 'Family' },
              { key: 'ANNUAL', label: 'Annual' },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setPlanFilter(f.key)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  planFilter === f.key ? 'bg-[#1B1C19] text-[#FBFAF6]' : 'bg-[#EAE7DE] text-[#5C5B53] hover:bg-[#E1DDD2]'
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
                  Digital QR pass · Easy booking · Transparent usage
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
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Approved Kerala Network</p>
              <h2 className="font-editorial text-4xl sm:text-5xl mt-2">Verified salons near you.</h2>
            </div>
            <Link href="/dashboard?tab=explore" className="px-5 py-2.5 rounded-full bg-[#EAE7DE] text-sm font-semibold hover:bg-[#E1DDD2]">
              Explore all branches
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
            {branches.map((branch, idx) => (
              <div key={branch.id} className={`rounded-[30px] p-7 ${PASTEL_CARDS[(idx + 1) % PASTEL_CARDS.length]} space-y-5`}>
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

      {/* Salon Owner Banner CTA */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="rounded-[34px] bg-[#1B1C19] text-[#FBFAF6] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8F238]">Own a Salon?</p>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-tight">
              Turn walk-ins into reliable monthly revenue.
            </h2>
            <p className="text-sm sm:text-base text-[#C6C4BA]">
              Discover how Trimly helps salon owners retain customers, earn predictable payouts, prevent redemption fraud, and run daily operations from one calm OS.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/partners"
              className="px-6 py-3.5 rounded-full bg-[#D8F238] text-[#1B1C19] text-sm font-semibold hover:bg-[#CCE72C] inline-flex items-center gap-2"
            >
              <Store className="h-4 w-4" />
              See Salon Owner Benefits
            </Link>
            <a
              href="/salon/login"
              className="px-6 py-3.5 rounded-full bg-[#2A2B26] text-[#FBFAF6] text-sm font-semibold hover:bg-[#383932]"
            >
              Partner Login
            </a>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-4xl mx-auto px-6 pb-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">FAQ</p>
        <h2 className="font-editorial text-4xl mt-2 mb-8">Common member questions</h2>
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
                {open && <p className="px-6 pb-5 text-sm text-[#5C5B53] leading-relaxed">{item.a}</p>}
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
              <div className="h-9 w-9 rounded-full bg-[#D8F238] text-[#1B1C19] flex items-center justify-center font-editorial text-lg">T</div>
              <span className="font-editorial text-2xl text-[#FBFAF6]">Trimly</span>
            </div>
            <p className="text-xs leading-relaxed text-[#9E9C93]">
              Predictable grooming memberships for customers and recurring operating infrastructure for independent salons.
            </p>
          </div>
          <div className="flex flex-wrap gap-10 text-sm">
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E9C93] font-semibold">For Customers</p>
              <a href="#benefits" className="block hover:text-white">Member Benefits</a>
              <a href="#plans" className="block hover:text-white">Membership Plans</a>
              <Link href="/login" className="block hover:text-white">Customer Login</Link>
              <Link href="/dashboard" className="block hover:text-white">Customer Dashboard</Link>
            </div>
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E9C93] font-semibold">For Business</p>
              <Link href="/partners" className="block hover:text-white">Salon Partner Landing</Link>
              <a href="/salon" className="block hover:text-white">Salon Partner OS</a>
              <a href="/admin" className="block hover:text-white">Super Admin</a>
              <a href="/api/docs" target="_blank" rel="noreferrer" className="block hover:text-white">API Docs</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
