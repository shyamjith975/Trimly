'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  CreditCard,
  Gift,
  Home,
  LifeBuoy,
  LogOut,
  MapPin,
  Menu,
  QrCode,
  Search,
  Sparkles,
  Tag,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';

import { apiFetch } from '@/lib/api';

type Tab =
  | 'home'
  | 'explore'
  | 'membership'
  | 'bookings'
  | 'family'
  | 'wallet'
  | 'rewards'
  | 'ai'
  | 'offers'
  | 'notifications'
  | 'support'
  | 'profile';

const CUSTOMER_MENU: Array<{ id: Tab; label: string; group: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', group: 'Core', icon: Home },
  { id: 'explore', label: 'Explore Salons', group: 'Core', icon: Compass },
  { id: 'membership', label: 'Membership', group: 'Core', icon: CreditCard },
  { id: 'bookings', label: 'Appointments', group: 'Core', icon: Calendar },
  { id: 'family', label: 'Family', group: 'Manage', icon: Users },
  { id: 'wallet', label: 'Wallet & Payments', group: 'Manage', icon: Wallet },
  { id: 'rewards', label: 'Rewards', group: 'Engage', icon: Gift },
  { id: 'offers', label: 'Offers', group: 'Engage', icon: Tag },
  { id: 'ai', label: 'AI Style Studio', group: 'Engage', icon: Sparkles },
  { id: 'notifications', label: 'Notifications', group: 'Account', icon: Bell },
  { id: 'support', label: 'Support', group: 'Account', icon: LifeBuoy },
  { id: 'profile', label: 'Profile & Settings', group: 'Account', icon: User },
];

type AuthUser = { id: string; email: string | null; phone: string | null; fullName: string; roles: string[] };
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
type Plan = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: string;
  pricePaise: number;
  includedCredits: number;
  durationDays: number;
};

const PASTEL_CARDS = ['bg-[#ECF4B0]', 'bg-[#DCE3CC]', 'bg-[#ECDCD6]', 'bg-[#FBFAF6]'];
const TIME_SLOTS = [
  { time: '10:00', spots: '3 spots', available: true },
  { time: '11:30', spots: '2 spots', available: true },
  { time: '14:00', spots: '4 spots', available: true },
  { time: '17:30', spots: 'Full', available: false },
];
const UPCOMING_DAYS = [
  { key: 'today', day: 'Today', date: '29 Dec' },
  { key: 'tomorrow', day: 'Wed', date: '30 Dec' },
  { key: 'thu', day: 'Thu', date: '31 Dec' },
  { key: 'fri', day: 'Fri', date: '1 Jan' },
];

function formatInr(paise: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as Tab) || 'home';
  const preselectedPlanCode = searchParams.get('plan');

  const [tab, setTab] = useState<Tab>(CUSTOMER_MENU.some((m) => m.id === initialTab) ? initialTab : 'home');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [salons, setSalons] = useState<Salon[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [cityQuery, setCityQuery] = useState('');
  const [planFilter, setPlanFilter] = useState('ALL');
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const [autoRenew, setAutoRenew] = useState(true);
  const [selectedDay, setSelectedDay] = useState('tomorrow');
  const [selectedSlot, setSelectedSlot] = useState('11:30');
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [preferredStylist, setPreferredStylist] = useState('Any available stylist');
  const [language, setLanguage] = useState('English');
  const [aiConsent, setAiConsent] = useState(false);
  const [transferReason, setTransferReason] = useState('');
  const [showTransfer, setShowTransfer] = useState(false);

  const [familyMembers, setFamilyMembers] = useState([
    { id: '1', name: 'Aarav Sharma', relation: 'Primary', credits: 2, child: false },
  ]);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRelation, setNewMemberRelation] = useState('Spouse');

  const [notifications, setNotifications] = useState([
    { id: 'n1', title: 'Membership ready', body: 'Your digital pass updates after payment verification.', read: false },
    { id: 'n2', title: 'QR safety reminder', body: 'QR tokens rotate and never contain raw personal data.', read: true },
  ]);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('Membership');
  const [tickets, setTickets] = useState<Array<{ id: string; subject: string; category: string; status: string }>>([]);

  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [myMemberships, setMyMemberships] = useState<Array<{
    id: string;
    membershipNumber: string;
    status: string;
    pricePaise: number;
    includedCredits: number;
    endsAt: string | null;
    plan: { id: string; name: string; code: string };
    assignedBranch: { id: string; name: string; city: string; salon: { businessName: string } };
    credits: Array<{ totalCredits: number; usedCredits: number; reservedCredits: number; expiredCredits: number; transactions: Array<{ id: string; type: string; delta: number; reason: string | null; createdAt: string }> }>;
  }>>([]);
  const [myAppointments, setMyAppointments] = useState<Array<{
    id: string;
    scheduledAt: string;
    status: string;
    branch: { name: string; salon: { businessName: string } };
    services: Array<{ id: string; usesMembershipCredit: boolean; service: { name: string } }>;
  }>>([]);
  const [myPayments, setMyPayments] = useState<Array<{
    id: string;
    amountPaise: number;
    status: string;
    provider: string;
    createdAt: string;
    membership?: { plan?: { name: string } } | null;
  }>>([]);
  const [liveQrToken, setLiveQrToken] = useState<{ token: string; expiresAt: string } | null>(null);

  const loadSalons = useCallback(async (city = '') => {
    const path = city ? `/salons?city=${encodeURIComponent(city)}` : '/salons';
    const res = await apiFetch(path, {}, false).catch(() => null);
    if (res && res.ok) setSalons(await res.json());
  }, []);

  const loadPlans = useCallback(async () => {
    const res = await apiFetch('/plans', {}, false).catch(() => null);
    if (res && res.ok) {
      const list: Plan[] = await res.json();
      setPlans(list);
      if (preselectedPlanCode) {
        const match = list.find((p) => p.code === preselectedPlanCode);
        if (match) setSelectedPlanId(match.id);
      }
    }
  }, [preselectedPlanCode]);

  const loadAuthedExtras = useCallback(async () => {
    const [famRes, tktRes, notifRes, memRes, apptRes, payRes] = await Promise.all([
      apiFetch('/family/members').catch(() => null),
      apiFetch('/support/tickets').catch(() => null),
      apiFetch('/notifications').catch(() => null),
      apiFetch('/memberships/me').catch(() => null),
      apiFetch('/appointments/me').catch(() => null),
      apiFetch('/account/payments').catch(() => null),
    ]);
    if (memRes && memRes.ok) setMyMemberships(await memRes.json());
    if (apptRes && apptRes.ok) setMyAppointments(await apptRes.json());
    if (payRes && payRes.ok) setMyPayments(await payRes.json());
    if (famRes && famRes.ok) {
      const list = await famRes.json();
      if (Array.isArray(list) && list.length > 0) {
        setFamilyMembers(list.map((m: { id: string; fullName: string; relation: string; allocatedCredits: number; isChild: boolean }) => ({
          id: m.id,
          name: m.fullName,
          relation: m.relation,
          credits: m.allocatedCredits,
          child: m.isChild,
        })));
      }
    }
    if (tktRes && tktRes.ok) {
      const list = await tktRes.json();
      if (Array.isArray(list)) {
        setTickets(list.map((t: { id: string; subject: string; category: string; status: string }) => ({
          id: t.id.slice(0, 8).toUpperCase(),
          subject: t.subject,
          category: t.category,
          status: t.status,
        })));
      }
    }
    if (notifRes && notifRes.ok) {
      const list = await notifRes.json();
      if (Array.isArray(list) && list.length > 0) {
        setNotifications(list.map((n: { id: string; title: string; body: string; readAt: string | null }) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          read: Boolean(n.readAt),
        })));
      }
    }
  }, []);

  useEffect(() => {
    apiFetch('/auth/me')
      .then(async (r) => {
        if (!r.ok) {
          window.location.replace('/login');
          return;
        }
        const me = await r.json();
        setUser(me);
        setAuthChecked(true);
        await Promise.all([loadSalons(), loadPlans(), loadAuthedExtras()]);
      })
      .catch(() => {
        window.location.replace('/login');
      });
  }, [loadSalons, loadPlans, loadAuthedExtras]);

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' }, false).catch(() => {});
    setUser(null);
    setAuthChecked(false);
    window.location.replace('/login');
  }

  if (!authChecked || !user) {
    return (
      <div className="min-h-screen bg-[#F4F2EC] flex items-center justify-center text-sm text-[#6F6D64]">
        Checking session...
      </div>
    );
  }

  const allBranches = salons.flatMap((s) =>
    s.branches.map((b) => ({ ...b, salonName: s.businessName, salonDescription: s.description })),
  );
  const selectedBranch = allBranches.find((b) => b.id === selectedBranchId) ?? allBranches[0] ?? null;
  const selectedPlan = plans.find((p) => p.id === selectedPlanId) ?? plans[0] ?? null;
  const filteredPlans = planFilter === 'ALL' ? plans : plans.filter((p) => p.category.includes(planFilter));
  const activeMembership = myMemberships.find((m) => m.status === 'ACTIVE') ?? myMemberships[0] ?? null;
  const activeCredit = activeMembership?.credits[0] ?? null;
  const activeRemainingCredits = activeCredit
    ? Math.max(0, activeCredit.totalCredits - activeCredit.usedCredits - activeCredit.reservedCredits - activeCredit.expiredCredits)
    : 0;
  const currentMenu = CUSTOMER_MENU.find((m) => m.id === tab)!;

  return (
    <div className="min-h-screen bg-[#F4F2EC] text-[#1B1C19] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col bg-[#1B1C19] text-[#FBFAF6] p-5 shrink-0 sticky top-0 h-screen overflow-y-auto">
        <Link href="/" className="flex items-center gap-2.5 px-2 mb-7">
          <div className="h-10 w-10 rounded-full bg-[#D8F238] text-[#1B1C19] flex items-center justify-center font-editorial text-xl">T</div>
          <div>
            <p className="font-editorial text-xl leading-none">Trimly</p>
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#9E9C93] mt-1">Member App</p>
          </div>
        </Link>
        <nav className="space-y-1 flex-1">
          {CUSTOMER_MENU.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-medium transition ${
                tab === id ? 'bg-[#D8F238] text-[#1B1C19]' : 'text-[#C6C4BA] hover:bg-[#2A2B26] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>
        <div className="rounded-2xl bg-[#262722] p-3.5 text-xs text-[#C6C4BA] mt-4">
          <p className="text-[#D8F238] font-semibold">Single-Branch Rule</p>
          <p className="text-[11px] text-[#9E9C93] mt-0.5">Active passes redeem at your chosen salon branch.</p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="max-w-5xl w-full mx-auto px-6 pt-6 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden h-10 w-10 rounded-full bg-[#EAE7DE] flex items-center justify-center shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#7D7B72]">
                Good Morning · {currentMenu.group}
              </p>
              <h1 className="font-editorial text-2xl sm:text-3xl truncate">{currentMenu.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTab('notifications')}
              className="relative h-10 w-10 rounded-full bg-[#EAE7DE] flex items-center justify-center"
              aria-label="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {notifications.some((n) => !n.read) && (
                <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#D8F238] ring-2 ring-[#EAE7DE]" />
              )}
            </button>
            {user ? (
              <button type="button" onClick={() => setTab('profile')} className="h-10 px-4 rounded-full bg-[#1B1C19] text-[#FBFAF6] text-xs font-semibold">
                {user.fullName.split(' ')[0]}
              </button>
            ) : (
              <Link href="/login" className="h-10 px-5 rounded-full bg-[#D8F238] text-[#1B1C19] text-xs font-semibold inline-flex items-center">
                Sign in
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-6 pt-3 pb-28 lg:pb-12 space-y-5">
          {toast && (
            <div className="rounded-2xl bg-[#ECF4B0] text-[#1B1C19] px-4 py-3 text-sm flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 shrink-0" />{toast}</span>
              <button type="button" onClick={() => setToast(null)}><X className="h-4 w-4" /></button>
            </div>
          )}

          {tab === 'home' && (
            <>
              <section className="rounded-[30px] bg-[#1B1C19] text-[#FBFAF6] p-6 sm:p-7 shadow-[0_18px_40px_-24px_rgba(27,28,25,0.55)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#D8F238] font-semibold">
                      {activeMembership ? `${activeMembership.plan.name} · ${activeMembership.status}` : 'No Active Membership Yet'}
                    </p>
                    <div className="flex items-baseline gap-2.5 mt-2">
                      <span className="font-editorial text-5xl">
                        {activeMembership ? String(activeRemainingCredits).padStart(2, '0') : '00'}
                      </span>
                      <span className="text-sm text-[#9E9C93]">
                        / {activeMembership ? String(activeMembership.includedCredits).padStart(2, '0') : '00'} available sessions
                      </span>
                    </div>
                    {activeMembership && (
                      <p className="text-xs font-mono text-[#9E9C93] mt-1.5">ID: {activeMembership.membershipNumber}</p>
                    )}
                  </div>
                  <button type="button" onClick={() => setTab('membership')} className="h-12 w-12 rounded-2xl bg-[#2A2B26] flex items-center justify-center">
                    <QrCode className="h-6 w-6 text-[#D8F238]" />
                  </button>
                </div>
                <div className="mt-6 flex gap-2">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <span key={i} className={`h-7 flex-1 rounded-full ${i < Math.min(activeRemainingCredits, 6) ? 'bg-[#D8F238]' : 'bg-[#32332E]'}`} />
                  ))}
                </div>
                <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap justify-between gap-3 text-xs text-[#C6C4BA]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#D8F238]" />
                    Assigned: {activeMembership ? `${activeMembership.assignedBranch.salon.businessName} (${activeMembership.assignedBranch.name})` : selectedBranch ? `${selectedBranch.salonName} (${selectedBranch.name})` : 'Choose a salon'}
                  </span>
                  <span>
                    {activeMembership?.endsAt
                      ? `Valid till: ${new Date(activeMembership.endsAt).toLocaleDateString('en-IN')}`
                      : 'Subscribe in Membership tab'}
                  </span>
                </div>
              </section>

              <section className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                {[
                  { id: 'bookings' as Tab, title: 'Book appointment', sub: 'Choose slot & stylist', bg: 'bg-[#DCE3CC]' },
                  { id: 'membership' as Tab, title: 'Membership pass', sub: 'Show QR & credits', bg: 'bg-[#ECF4B0]' },
                  { id: 'explore' as Tab, title: 'Find salons', sub: `${allBranches.length} approved branch`, bg: 'bg-[#FBFAF6] border border-[#E6E2D8]' },
                  { id: 'rewards' as Tab, title: 'Rewards', sub: 'Points & referrals', bg: 'bg-[#ECDCD6]' },
                ].map((c) => (
                  <button key={c.title} type="button" onClick={() => setTab(c.id)} className={`text-left rounded-[24px] p-5 ${c.bg} hover:brightness-[0.98] transition`}>
                    <p className="font-editorial text-xl">{c.title}</p>
                    <p className="text-xs text-[#5C5B53] mt-1">{c.sub}</p>
                  </button>
                ))}
              </section>

              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button type="button" onClick={() => setTab('family')} className="text-left rounded-[26px] bg-[#FBFAF6] border border-[#E6E2D8] p-5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#7D7B72] font-semibold">Family</p>
                    <p className="font-editorial text-xl mt-0.5">{familyMembers.length} member(s) configured</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-[#6F6D64]" />
                </button>
                <button type="button" onClick={() => setTab('ai')} className="text-left rounded-[26px] bg-[#FBFAF6] border border-[#E6E2D8] p-5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#7D7B72] font-semibold">AI Style Studio</p>
                    <p className="font-editorial text-xl mt-0.5">Hairstyle &amp; beard previews</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-[#6F6D64]" />
                </button>
              </section>
            </>
          )}

          {tab === 'explore' && (
            <section className="space-y-4">
              <form onSubmit={(e) => { e.preventDefault(); loadSalons(cityQuery); }} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-[#7D7B72] absolute left-4 top-3.5" />
                  <input value={cityQuery} onChange={(e) => setCityQuery(e.target.value)} placeholder="Search salon, area, city, PIN code..." className="w-full rounded-full bg-[#EAE7DE] pl-11 pr-4 py-3 text-sm" />
                </div>
                <button type="submit" className="px-5 py-3 rounded-full bg-[#1B1C19] text-[#FBFAF6] text-sm font-medium">Search</button>
              </form>
              {allBranches.map((b, i) => (
                <div key={b.id} className={`rounded-[28px] p-6 ${PASTEL_CARDS[i % PASTEL_CARDS.length]} space-y-4`}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5B53]">{b.city} · ★ {b.ratingAverage} ({b.ratingCount})</p>
                      <h2 className="font-editorial text-2xl">{b.salonName}</h2>
                      <p className="text-sm text-[#5C5B53]">{b.name} · {b.area || b.pincode}</p>
                    </div>
                    <button type="button" onClick={() => { setSelectedBranchId(b.id); setToast(`Assigned ${b.salonName} (${b.name}).`); }} className={`px-4 py-2 rounded-full text-xs font-semibold ${(selectedBranch?.id === b.id) ? 'bg-[#1B1C19] text-[#D8F238]' : 'bg-[#FBFAF6]'}`}>
                      {selectedBranch?.id === b.id ? 'Assigned' : 'Assign'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {b.services.map((s) => (
                      <div key={s.id} className="rounded-2xl bg-[#FBFAF6]/85 px-4 py-3 flex justify-between text-xs">
                        <span>{s.name} · {s.durationMinutes}m</span>
                        <span className="font-semibold">{formatInr(s.standardPricePaise)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}

          {tab === 'membership' && (
            <section className="space-y-5">
              <div className="rounded-[30px] bg-[#1B1C19] text-[#FBFAF6] p-6 sm:p-7 flex flex-col sm:flex-row justify-between gap-6 items-center">
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8F238]">
                    {activeMembership ? `Active Pass · ${activeMembership.membershipNumber}` : 'Digital Membership Pass'}
                  </p>
                  <h2 className="font-editorial text-3xl">{user.fullName}</h2>
                  <p className="text-sm text-[#C6C4BA]">
                    {activeMembership
                      ? `${activeMembership.plan.name} · ${activeMembership.assignedBranch.salon.businessName} (${activeMembership.assignedBranch.name}) · ${activeRemainingCredits}/${activeMembership.includedCredits} credits left`
                      : 'No active membership yet. Subscribe below to activate your live pass.'}
                  </p>
                  {liveQrToken && (
                    <div className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-2xl bg-[#2A2B26] px-4 py-2 text-xs">
                      <span className="font-mono font-bold text-[#D8F238]">{liveQrToken.token}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(liveQrToken.token);
                          setToast('QR token copied! Paste it in Salon Partner QR Scanner.');
                        }}
                        className="underline text-[#FBFAF6]"
                      >
                        Copy token
                      </button>
                      <span className="text-[#9E9C93]">Expires {new Date(liveQrToken.expiresAt).toLocaleTimeString()}</span>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-2">
                    {activeMembership && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiFetch('/redemptions/token', {
                            method: 'POST',
                            body: JSON.stringify({ membershipId: activeMembership.id }),
                          });
                          const data = await res.json();
                          if (!res.ok) {
                            setToast(`Error: ${data.message || 'Could not generate QR token'}`);
                            return;
                          }
                          setLiveQrToken(data);
                          setToast('Fresh 5-minute QR verification token generated in PostgreSQL!');
                        }}
                        className="px-4 py-1.5 rounded-full bg-[#D8F238] text-[#1B1C19] text-xs font-semibold"
                      >
                        Generate live QR token
                      </button>
                    )}
                    <button type="button" onClick={() => { setAutoRenew(!autoRenew); setToast(`Auto-renewal ${!autoRenew ? 'enabled' : 'paused'} (preference saved).`); }} className="px-3.5 py-1.5 rounded-full bg-[#2A2B26] text-xs font-medium">
                      Auto-renew: {autoRenew ? 'ON' : 'OFF'}
                    </button>
                    <button type="button" onClick={() => setShowTransfer(!showTransfer)} className="px-3.5 py-1.5 rounded-full bg-[#2A2B26] text-xs font-medium text-[#D8F238]">
                      Request salon transfer
                    </button>
                  </div>
                </div>
                <div className="h-28 w-28 rounded-3xl bg-[#FBFAF6] flex items-center justify-center shrink-0">
                  <QrCode className="h-20 w-20 text-[#1B1C19]" />
                </div>
              </div>

              {showTransfer && (
                <div className="rounded-[24px] bg-[#ECF4B0] p-5 space-y-3">
                  <p className="font-semibold text-sm">Controlled Salon Transfer Request</p>
                  <input value={transferReason} onChange={(e) => setTransferReason(e.target.value)} placeholder="Reason (e.g. relocated to another neighbourhood)" className="w-full rounded-2xl bg-[#FBFAF6] px-4 py-2.5 text-sm" />
                  <button type="button" onClick={() => { setShowTransfer(false); setTransferReason(''); setToast('Transfer request logged for admin eligibility review.'); }} className="px-5 py-2 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">
                    Submit transfer request
                  </button>
                </div>
              )}

              <div className="flex gap-2 overflow-x-auto pb-1">
                {['ALL', 'MEN', 'WOMEN', 'FAMILY', 'ANNUAL'].map((f) => (
                  <button key={f} type="button" onClick={() => setPlanFilter(f)} className={`px-4 py-2 rounded-full text-xs font-semibold ${planFilter === f ? 'bg-[#1B1C19] text-[#FBFAF6]' : 'bg-[#EAE7DE] text-[#5C5B53]'}`}>{f}</button>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPlans.map((p, i) => (
                  <div key={p.id} className={`rounded-[28px] p-6 ${PASTEL_CARDS[i % PASTEL_CARDS.length]}`}>
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5B53]">{p.includedCredits} credits · {p.durationDays}d</p>
                        <h3 className="font-editorial text-2xl mt-1">{p.name}</h3>
                      </div>
                      <span className="font-editorial text-2xl">{formatInr(p.pricePaise)}</span>
                    </div>
                    <p className="text-sm text-[#5C5B53] mt-2">{p.description}</p>
                    <button
                      type="button"
                      onClick={async () => {
                        setSelectedPlanId(p.id);
                        if (!selectedBranch) {
                          setToast('Please assign a salon branch first in Explore Salons.');
                          return;
                        }
                        const res = await apiFetch('/memberships/subscribe', {
                          method: 'POST',
                          body: JSON.stringify({ planId: p.id, branchId: selectedBranch.id }),
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setToast(`Error: ${Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Could not activate membership'}`);
                          return;
                        }
                        setToast(`Membership ${data.membershipNumber} saved and activated in PostgreSQL!`);
                        await loadAuthedExtras();
                      }}
                      className="mt-4 w-full py-3 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold"
                    >
                      {selectedPlan?.id === p.id ? 'Activate Selected Plan' : `Subscribe for ${formatInr(p.pricePaise)}`}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === 'bookings' && (
            <section className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(selectedBranch?.services ?? []).slice(0, 3).map((s, i) => {
                  const active = selectedServiceId === s.id || (!selectedServiceId && i === 0);
                  return (
                    <button key={s.id} type="button" onClick={() => setSelectedServiceId(s.id)} className={`rounded-[22px] p-4 text-left ${active ? 'bg-[#DCE3CC] ring-2 ring-[#1B1C19]' : 'bg-[#FBFAF6] border border-[#E6E2D8]'}`}>
                      <p className="text-[10px] font-semibold uppercase text-[#6F6D64]">{s.durationMinutes} min</p>
                      <p className="font-medium text-sm mt-1">{s.name}</p>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                {UPCOMING_DAYS.map((d) => (
                  <button key={d.key} type="button" onClick={() => setSelectedDay(d.key)} className={`px-4 py-2 rounded-full text-xs font-semibold ${selectedDay === d.key ? 'bg-[#1B1C19] text-[#FBFAF6]' : 'bg-[#EAE7DE]'}`}>{d.day} · {d.date}</button>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {TIME_SLOTS.map((slot) => (
                  <button key={slot.time} type="button" disabled={!slot.available} onClick={() => setSelectedSlot(slot.time)} className={`rounded-[22px] py-4 text-center ${!slot.available ? 'bg-[#EAE7DE]/60 text-[#9E9C93]' : selectedSlot === slot.time ? 'bg-[#1B1C19] text-[#FBFAF6]' : 'bg-[#FBFAF6] border border-[#E6E2D8]'}`}>
                    <p className="font-semibold">{slot.time}</p>
                    <p className={`text-xs ${selectedSlot === slot.time ? 'text-[#D8F238]' : 'text-[#7D7B72]'}`}>{slot.spots}</p>
                  </button>
                ))}
              </div>
              <select value={preferredStylist} onChange={(e) => setPreferredStylist(e.target.value)} className="w-full sm:w-72 rounded-2xl bg-[#FBFAF6] border border-[#E1DDD2] px-4 py-3 text-sm">
                <option>Any available stylist</option>
                <option>Rohan (Senior Stylist)</option>
                <option>Meera (Hair Specialist)</option>
              </select>
              <div className="rounded-[20px] bg-[#ECF4B0] px-5 py-3.5 text-sm flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0" />
                Free cancellation up to 2h before visit restores your credit automatically.
              </div>
              <button
                type="button"
                onClick={async () => {
                  const branchToUse = selectedBranch;
                  const svcToUse = branchToUse?.services.find((s) => s.id === selectedServiceId) ?? branchToUse?.services[0];
                  if (!branchToUse || !svcToUse) {
                    setToast('Select a salon branch and service first.');
                    return;
                  }
                  const dayOffset = selectedDay === 'today' ? 0 : selectedDay === 'tomorrow' ? 1 : selectedDay === 'thu' ? 2 : 3;
                  const [hh, mm] = selectedSlot.split(':').map(Number);
                  const scheduled = new Date();
                  scheduled.setDate(scheduled.getDate() + dayOffset);
                  scheduled.setHours(hh, mm, 0, 0);

                  const res = await apiFetch('/appointments', {
                    method: 'POST',
                    body: JSON.stringify({
                      branchId: branchToUse.id,
                      serviceId: svcToUse.id,
                      scheduledAt: scheduled.toISOString(),
                      notes: `Preferred stylist: ${preferredStylist}`,
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setToast(`Error: ${Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Booking failed'}`);
                    return;
                  }
                  setToast(`Appointment confirmed and saved in PostgreSQL (${svcToUse.name} at ${selectedSlot})!`);
                  await loadAuthedExtras();
                }}
                className="w-full py-4 rounded-full bg-[#1B1C19] text-[#D8F238] text-sm font-semibold"
              >
                Reserve for 1 credit
              </button>
              {myAppointments.length > 0 && (
                <div className="rounded-[26px] bg-[#FBFAF6] border border-[#E6E2D8] p-5 space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7D7B72]">Your Bookings ({myAppointments.length})</p>
                  {myAppointments.map((a) => (
                    <div key={a.id} className="rounded-2xl bg-[#F4F2EC] p-3.5 flex flex-wrap justify-between gap-2 text-xs">
                      <span><strong>{a.services[0]?.service?.name ?? 'Session'}</strong> · {a.branch.salon.businessName} ({a.branch.name}) · {new Date(a.scheduledAt).toLocaleString('en-IN')}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#DCE3CC] font-semibold">{a.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === 'family' && (
            <section className="space-y-4">
              <div className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-4">
                <h2 className="font-editorial text-2xl">Family Members &amp; Credit Pool</h2>
                <div className="space-y-2.5">
                  {familyMembers.map((m) => (
                    <div key={m.id} className="rounded-2xl bg-[#F4F2EC] p-4 flex justify-between items-center text-sm">
                      <div>
                        <p className="font-semibold">{m.name}</p>
                        <p className="text-xs text-[#6F6D64]">{m.relation}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#DCE3CC] text-xs font-semibold">{m.credits} credits</span>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newMemberName.trim()) return;
                    if (!user) {
                      setToast('Please sign in first to save family members to PostgreSQL.');
                      return;
                    }
                    const res = await apiFetch('/family/members', {
                      method: 'POST',
                      body: JSON.stringify({
                        fullName: newMemberName.trim(),
                        relation: newMemberRelation,
                        isChild: newMemberRelation === 'Child',
                        allocatedCredits: 1,
                      }),
                    });
                    if (!res.ok) {
                      setToast('Could not save family member.');
                      return;
                    }
                    const saved = await res.json();
                    setFamilyMembers([...familyMembers, { id: saved.id, name: saved.fullName, relation: saved.relation, credits: saved.allocatedCredits, child: saved.isChild }]);
                    setNewMemberName('');
                    setToast(`Saved ${saved.fullName} to PostgreSQL.`);
                  }}
                  className="flex flex-col sm:flex-row gap-2 pt-2"
                >
                  <input value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} placeholder="Member full name" className="flex-1 rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                  <select value={newMemberRelation} onChange={(e) => setNewMemberRelation(e.target.value)} className="rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm">
                    <option>Spouse</option>
                    <option>Child</option>
                    <option>Parent</option>
                  </select>
                  <button type="submit" className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">Add member</button>
                </form>
              </div>
            </section>
          )}

          {tab === 'wallet' && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-[28px] bg-[#1B1C19] text-[#FBFAF6] p-6 space-y-2">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E9C93]">Reward Balance</p>
                <p className="font-editorial text-4xl text-[#D8F238]">150 pts</p>
                <p className="text-xs text-[#C6C4BA]">Payments are processed through regulated aggregators — raw card numbers are never stored.</p>
              </div>
              <div className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
                <h2 className="font-editorial text-2xl">Payment History ({myPayments.length})</h2>
                {myPayments.length === 0 ? (
                  <p className="text-sm text-[#6F6D64]">No completed payment transactions yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {myPayments.map((pay) => (
                      <div key={pay.id} className="rounded-xl bg-[#F4F2EC] p-3 flex justify-between gap-2">
                        <span><strong>{pay.membership?.plan?.name ?? pay.provider}</strong> · {new Date(pay.createdAt).toLocaleDateString('en-IN')}</span>
                        <span className="font-semibold">{formatInr(pay.amountPaise)} ({pay.status})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {tab === 'rewards' && (
            <section className="rounded-[28px] bg-[#DCE3CC] p-6 sm:p-7 space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#565E47]">Loyalty &amp; Referrals</p>
              <h2 className="font-editorial text-3xl">Share Trimly, earn credits.</h2>
              <p className="text-sm text-[#4F5446]">Rewards are credited only after your friend’s qualifying membership payment is verified.</p>
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-5 py-3 rounded-full bg-[#FBFAF6] font-mono text-sm font-semibold">TRIMLY-AARAV</span>
                <button type="button" onClick={() => { navigator.clipboard?.writeText('TRIMLY-AARAV'); setToast('Referral code copied!'); }} className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">
                  <Copy className="h-3.5 w-3.5" /> Copy code
                </button>
              </div>
            </section>
          )}

          {tab === 'ai' && (
            <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 sm:p-7 space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Optional Phase 2 Module</p>
              <h2 className="font-editorial text-3xl">AI Style Studio</h2>
              <p className="text-sm text-[#6F6D64]">All AI hairstyle, beard, and colour previews are clearly labelled as simulations, not guaranteed results.</p>
              <label className="flex items-center gap-2.5 text-sm bg-[#F4F2EC] p-4 rounded-2xl">
                <input type="checkbox" checked={aiConsent} onChange={(e) => setAiConsent(e.target.checked)} className="h-4 w-4 accent-[#1B1C19]" />
                <span>I consent to temporary image processing with deletion control.</span>
              </label>
              <button
                type="button"
                disabled={!aiConsent}
                onClick={async () => {
                  const res = await apiFetch('/account/ai-consent', {
                    method: 'POST',
                    body: JSON.stringify({ version: '1.0' }),
                  });
                  setToast(res.ok ? 'AI consent recorded in PostgreSQL!' : 'Could not save AI consent.');
                }}
                className="px-6 py-3 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold disabled:opacity-40"
              >
                Save consent &amp; launch preview
              </button>
            </section>
          )}

          {tab === 'offers' && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { code: 'WELCOME50', title: '₹50 off first month', desc: 'Valid on Essential Monthly memberships.' },
                { code: 'ANNUALSAVE', title: 'Annual Prepaid Discount', desc: 'Predictable 12-month grooming pricing.' },
              ].map((o, i) => (
                <div key={o.code} className={`rounded-[28px] p-6 ${PASTEL_CARDS[i]} space-y-3`}>
                  <h3 className="font-editorial text-2xl">{o.title}</h3>
                  <p className="text-sm text-[#5C5B53]">{o.desc}</p>
                  <button type="button" onClick={() => setToast(`Coupon ${o.code} saved for checkout.`)} className="px-4 py-2 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">
                    Apply {o.code}
                  </button>
                </div>
              ))}
            </section>
          )}

          {tab === 'notifications' && (
            <section className="space-y-3">
              <button
                type="button"
                onClick={async () => {
                  await apiFetch('/notifications/read-all', { method: 'POST' });
                  setNotifications(notifications.map((n) => ({ ...n, read: true })));
                  setToast('All notifications marked read in PostgreSQL.');
                }}
                className="px-4 py-2 rounded-full bg-[#EAE7DE] text-xs font-semibold"
              >
                Mark all as read
              </button>
              {notifications.map((n) => (
                <div key={n.id} className={`rounded-[24px] p-5 border ${n.read ? 'bg-[#FBFAF6] border-[#E6E2D8]' : 'bg-[#ECF4B0] border-transparent'}`}>
                  <p className="font-semibold text-sm">{n.title}</p>
                  <p className="text-xs text-[#5C5B53] mt-1">{n.body}</p>
                </div>
              ))}
            </section>
          )}

          {tab === 'support' && (
            <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-4">
              <h2 className="font-editorial text-2xl">Help Centre &amp; Tickets</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!ticketSubject.trim()) return;
                  if (!user) {
                    setToast('Please sign in first to submit a ticket to PostgreSQL.');
                    return;
                  }
                  const res = await apiFetch('/support/tickets', {
                    method: 'POST',
                    body: JSON.stringify({
                      category: ticketCategory,
                      subject: ticketSubject.trim(),
                      description: ticketSubject.trim(),
                    }),
                  });
                  if (!res.ok) {
                    setToast('Could not create support ticket.');
                    return;
                  }
                  const created = await res.json();
                  setTickets([{ id: created.id.slice(0, 8).toUpperCase(), subject: created.subject, category: created.category, status: created.status }, ...tickets]);
                  setTicketSubject('');
                  setToast('Support ticket saved to PostgreSQL.');
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <select value={ticketCategory} onChange={(e) => setTicketCategory(e.target.value)} className="rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm">
                  <option>Membership</option>
                  <option>Payment</option>
                  <option>Salon Complaint</option>
                  <option>Refund Request</option>
                </select>
                <input value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Describe your issue..." className="flex-1 rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                <button type="submit" className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">Submit ticket</button>
              </form>
              {tickets.map((t) => (
                <div key={t.id} className="rounded-2xl bg-[#F4F2EC] p-4 flex justify-between text-sm">
                  <span><strong>{t.id}</strong> · {t.subject} <span className="text-xs text-[#6F6D64]">({t.category})</span></span>
                  <span className="px-3 py-0.5 rounded-full bg-[#DCE3CC] text-xs font-semibold">{t.status}</span>
                </div>
              ))}
            </section>
          )}

          {tab === 'profile' && (
            <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-5">
              {user ? (
                <>
                  <h2 className="font-editorial text-3xl">{user.fullName}</h2>
                  <div className="rounded-2xl bg-[#F4F2EC] p-4 space-y-1.5 text-sm">
                    <p><span className="text-[#7D7B72]">Email:</span> {user.email || '—'}</p>
                    <p><span className="text-[#7D7B72]">Phone:</span> {user.phone || '—'}</p>
                    <p><span className="text-[#7D7B72]">Roles:</span> {user.roles.join(', ')}</p>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <h2 className="font-editorial text-2xl">Guest Session</h2>
                  <Link href="/login" className="inline-flex px-6 py-3 rounded-full bg-[#D8F238] text-[#1B1C19] text-xs font-semibold">Sign in / Register</Link>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E6E2D8]">
                <select
                  value={language}
                  onChange={async (e) => {
                    const next = e.target.value;
                    setLanguage(next);
                    const res = await apiFetch('/account/profile', {
                      method: 'PATCH',
                      body: JSON.stringify({ preferredLanguage: next.toLowerCase().slice(0, 2) }),
                    });
                    setToast(res.ok ? `Language "${next}" saved to PostgreSQL.` : 'Could not update language.');
                  }}
                  className="rounded-full bg-[#EAE7DE] px-4 py-2 text-xs font-semibold"
                >
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Kannada</option>
                  <option>Tamil</option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await apiFetch('/account/deletion-request', {
                      method: 'POST',
                      body: JSON.stringify({ reason: 'Requested from customer profile settings' }),
                    });
                    setToast(res.ok ? 'Account deletion request saved to PostgreSQL.' : 'Could not submit request.');
                  }}
                  className="px-4 py-2 rounded-full bg-[#ECDCD6] text-xs font-semibold"
                >
                  Request account deletion
                </button>
                {user && (
                  <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1B1C19] text-[#FBFAF6] text-xs font-semibold">
                    <LogOut className="h-3.5 w-3.5" /> Sign out
                  </button>
                )}
              </div>
            </section>
          )}
        </main>

        {/* Mobile Floating Dock */}
        <div className="lg:hidden fixed bottom-5 inset-x-0 flex justify-center px-4 pointer-events-none">
          <nav className="pointer-events-auto bg-[#FBFAF6]/95 backdrop-blur-md border border-[#E6E2D8] shadow-lg rounded-full px-3 py-2 flex items-center gap-1.5">
            {([
              { id: 'home', icon: Home },
              { id: 'explore', icon: Compass },
              { id: 'membership', icon: CreditCard },
              { id: 'bookings', icon: Calendar },
              { id: 'profile', icon: User },
            ] as const).map(({ id, icon: Icon }) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`h-11 w-11 rounded-full flex items-center justify-center ${tab === id ? 'bg-[#D8F238] text-[#1B1C19]' : 'text-[#6F6D64]'}`}>
                <Icon className="h-5 w-5" />
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1B1C19]/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[82vw] bg-[#1B1C19] text-[#FBFAF6] p-5 overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <span className="font-editorial text-2xl">Trimly</span>
              <button type="button" onClick={() => setDrawerOpen(false)} className="h-9 w-9 rounded-full bg-[#2A2B26] flex items-center justify-center"><X className="h-4 w-4" /></button>
            </div>
            <nav className="space-y-1">
              {CUSTOMER_MENU.map(({ id, label, icon: Icon }) => (
                <button key={id} type="button" onClick={() => { setTab(id); setDrawerOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-medium ${tab === id ? 'bg-[#D8F238] text-[#1B1C19]' : 'text-[#C6C4BA]'}`}>
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </nav>
          </aside>
        </div>
      )}
    </div>
  );
}

export default function CustomerDashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F2EC]" />}>
      <DashboardContent />
    </Suspense>
  );
}
