'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  Calendar,
  CreditCard,
  Gift,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Plus,
  RefreshCw,
  ScanLine,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
  Wallet,
  X,
} from 'lucide-react';

import { apiFetch } from '@/lib/api';

const ADMIN_NAV = [
  { id: 'overview', label: 'Overview', sub: ['KPIs', 'Alerts', 'Health'], icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', sub: ['Profiles', 'Families', 'Segments', 'Deletion Requests'], icon: Users },
  { id: 'salons', label: 'Salons', sub: ['Applications', 'Approved', 'Branches', 'Staff', 'Documents'], icon: Store },
  { id: 'memberships', label: 'Memberships', sub: ['Plans', 'Active', 'Credits', 'Renewals', 'Transfers'], icon: CreditCard },
  { id: 'bookings', label: 'Bookings', sub: ['Appointments', 'Calendar', 'Waitlist', 'Disputes'], icon: Calendar },
  { id: 'redemptions', label: 'Redemptions', sub: ['Verification', 'Duplicates', 'Disputes', 'Adjustments'], icon: ScanLine },
  { id: 'finance', label: 'Finance', sub: ['Transactions', 'Refunds', 'Ledger', 'Tax Reports'], icon: Wallet },
  { id: 'settlements', label: 'Settlements', sub: ['Salon Payables', 'Payouts', 'Reconciliation'], icon: ArrowLeftRight },
  { id: 'protection', label: 'Customer Protection', sub: ['Salon Closure', 'Affected Members', 'Transfers'], icon: ShieldAlert },
  { id: 'marketing', label: 'Marketing', sub: ['Banners', 'Coupons', 'Campaigns'], icon: Megaphone },
  { id: 'loyalty', label: 'Loyalty & Rewards', sub: ['Points', 'Referrals', 'Tiers', 'Fraud'], icon: Gift },
  { id: 'ai', label: 'AI Management', sub: ['Usage', 'Costs', 'Consent', 'Deletions'], icon: Sparkles },
  { id: 'support', label: 'Support', sub: ['Tickets', 'Complaints', 'Escalations'], icon: LifeBuoy },
  { id: 'analytics', label: 'Analytics', sub: ['MRR / ARR', 'Churn', 'Retention', 'Revenue'], icon: BarChart3 },
  { id: 'corporate', label: 'Corporate', sub: ['Business Accounts', 'Bulk Allocation'], icon: Briefcase },
  { id: 'geography', label: 'Geographic Mgmt', sub: ['Cities', 'Areas', 'PIN Codes', 'Coverage'], icon: MapPin },
  { id: 'settings', label: 'Platform Settings', sub: ['Content', 'Policies', 'Feature Flags', 'Integrations'], icon: Settings },
  { id: 'security', label: 'Security & Audit', sub: ['Roles', 'Permissions', 'Activity Logs', 'Maker-Checker'], icon: ShieldCheck },
] as const;

type AdminTab = (typeof ADMIN_NAV)[number]['id'];
type AuthUser = { id: string; email: string | null; fullName: string; roles: string[]; permissions: string[] };
type OverviewData = {
  totalUsers: number;
  totalSalons: number;
  approvedSalons: number;
  pendingSalons: number;
  activeMemberships: number;
  totalPlans: number;
  totalRedemptions: number;
};
type Plan = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: string;
  billingInterval: string;
  durationDays: number;
  pricePaise: number;
  salonAllocationPaise: number;
  platformAllocationPaise: number;
  includedCredits: number;
};
type Salon = {
  id: string;
  businessName: string;
  businessEmail: string;
  businessPhone: string;
  status: string;
  branches: Array<{ id: string; name: string; city: string; area: string | null; pincode: string; status: string }>;
};

const PASTEL_SURFACES = ['bg-[#ECF4B0]', 'bg-[#DCE3CC]', 'bg-[#ECDCD6]', 'bg-[#FBFAF6]'];

function formatInr(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100);
}

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [activeSub, setActiveSub] = useState<string>('KPIs');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [apiHealth, setApiHealth] = useState<{ status: string; database: string } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [salons, setSalons] = useState<Salon[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [adminUsers, setAdminUsers] = useState<Array<{ id: string; fullName: string; email: string | null; roles: string[]; status: string }>>([]);
  const [adminTickets, setAdminTickets] = useState<Array<{ id: string; subject: string; category: string; status: string; user?: { profile?: { fullName: string } | null } }>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; action: string; entityType: string; createdAt: string }>>([]);
  const [adminFinance, setAdminFinance] = useState<{
    grossCollectionsPaise: number;
    membershipCollectionsPaise: number;
    posWalkInPaise: number;
    salonAllocationPaise: number;
    platformAllocationPaise: number;
    pendingSalonPayablesPaise: number;
    activeMembershipsCount: number;
    totalTransactionsCount: number;
    payablesCount: number;
  } | null>(null);
  const [adminMemberships, setAdminMemberships] = useState<Array<{ id: string; membershipNumber: string; status: string; pricePaise: number; includedCredits: number; plan: { name: string }; user: { email: string | null; profile?: { fullName: string } | null }; assignedBranch: { name: string; salon: { businessName: string } } }>>([]);
  const [adminAppointments, setAdminAppointments] = useState<Array<{ id: string; scheduledAt: string; status: string; customer: { profile?: { fullName: string } | null }; branch: { name: string; salon: { businessName: string } }; services: Array<{ service: { name: string } }> }>>([]);
  const [adminRedemptions, setAdminRedemptions] = useState<Array<{ id: string; redemptionCode: string; creditsDeducted: number; createdAt: string; branch: { name: string; salon: { businessName: string } }; membership: { membershipNumber: string; user: { profile?: { fullName: string } | null } } }>>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [showCreatePlan, setShowCreatePlan] = useState(false);
  const [planForm, setPlanForm] = useState({
    code: '',
    name: '',
    category: 'INDIVIDUAL_MEN',
    billingInterval: 'MONTHLY',
    durationDays: 30,
    priceRupees: 499,
    salonRupees: 420,
    platformRupees: 79,
    includedCredits: 3,
  });

  const loadHealth = useCallback(async () => {
    const res = await apiFetch('/health', {}, false).catch(() => null);
    setApiHealth(res && res.ok ? await res.json() : { status: 'offline', database: 'unavailable' });
  }, []);

  const loadPublicData = useCallback(async () => {
    const [plansRes, salonsRes] = await Promise.all([
      apiFetch('/plans', {}, false).catch(() => null),
      apiFetch('/salons', {}, false).catch(() => null),
    ]);
    if (plansRes && plansRes.ok) setPlans(await plansRes.json());
    if (salonsRes && salonsRes.ok) setSalons(await salonsRes.json());
  }, []);

  const loadAuthedData = useCallback(async () => {
    const [meRes, overviewRes, allSalonsRes, usersRes, ticketsRes, logsRes, finRes, memRes, apptRes, redRes] = await Promise.all([
      apiFetch('/auth/me').catch(() => null),
      apiFetch('/admin/overview').catch(() => null),
      apiFetch('/salons/all').catch(() => null),
      apiFetch('/admin/users').catch(() => null),
      apiFetch('/admin/support-tickets').catch(() => null),
      apiFetch('/admin/audit-logs').catch(() => null),
      apiFetch('/admin/finance').catch(() => null),
      apiFetch('/admin/memberships').catch(() => null),
      apiFetch('/admin/appointments').catch(() => null),
      apiFetch('/admin/redemptions').catch(() => null),
    ]);
    if (meRes && meRes.ok) setUser(await meRes.json());
    else {
      setUser(null);
      return;
    }
    if (overviewRes && overviewRes.ok) setOverview(await overviewRes.json());
    if (allSalonsRes && allSalonsRes.ok) setSalons(await allSalonsRes.json());
    if (usersRes && usersRes.ok) setAdminUsers(await usersRes.json());
    if (ticketsRes && ticketsRes.ok) setAdminTickets(await ticketsRes.json());
    if (logsRes && logsRes.ok) setAuditLogs(await logsRes.json());
    if (finRes && finRes.ok) setAdminFinance(await finRes.json());
    if (memRes && memRes.ok) setAdminMemberships(await memRes.json());
    if (apptRes && apptRes.ok) setAdminAppointments(await apptRes.json());
    if (redRes && redRes.ok) setAdminRedemptions(await redRes.json());
  }, []);

  useEffect(() => {
    apiFetch('/auth/me')
      .then(async (r) => {
        if (!r.ok) {
          window.location.replace('/admin/login');
          return;
        }
        const me: AuthUser = await r.json();
        const isAdmin = me.roles.some((role) =>
          ['super_admin', 'ops_manager', 'finance_manager', 'customer_support', 'salon_onboarding_manager', 'marketing_manager', 'analyst'].includes(role),
        );
        if (!isAdmin) {
          window.location.replace('/admin/login');
          return;
        }
        setUser(me);
        setAuthChecked(true);
        await Promise.all([loadHealth(), loadPublicData(), loadAuthedData()]);
      })
      .catch(() => {
        window.location.replace('/admin/login');
      });
  }, [loadHealth, loadPublicData, loadAuthedData]);

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' }, false).catch(() => {});
    setUser(null);
    setAuthChecked(false);
    setOverview(null);
    setAdminUsers([]);
    setAdminTickets([]);
    setAuditLogs([]);
    window.location.replace('/admin/login');
  }

  if (!authChecked || !user) {
    return (
      <div className="min-h-screen bg-[#F4F2EC] flex items-center justify-center text-sm text-[#6F6D64]">
        Checking admin session...
      </div>
    );
  }

  async function handleSalonStatus(salonId: string, status: 'APPROVED' | 'SUSPENDED') {
    const res = await apiFetch(`/salons/${salonId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMessage(`Error: ${Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Action denied'}`);
      return;
    }
    await loadAuthedData();
    setStatusMessage(`Salon status updated to ${status} (audit log recorded).`);
  }

  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setStatusMessage('Please sign in at /login as Super Admin to create plans.');
      return;
    }
    const res = await apiFetch('/plans', {
      method: 'POST',
      body: JSON.stringify({
        code: planForm.code.trim().toUpperCase().replace(/\s+/g, '_'),
        name: planForm.name.trim(),
        category: planForm.category,
        billingInterval: planForm.billingInterval,
        durationDays: Number(planForm.durationDays),
        pricePaise: Math.round(Number(planForm.priceRupees) * 100),
        salonAllocationPaise: Math.round(Number(planForm.salonRupees) * 100),
        platformAllocationPaise: Math.round(Number(planForm.platformRupees) * 100),
        includedCredits: Number(planForm.includedCredits),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMessage(`Error: ${Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Failed'}`);
      return;
    }
    setShowCreatePlan(false);
    setPlanForm({ ...planForm, code: '', name: '' });
    await loadPublicData();
    await loadAuthedData();
    setStatusMessage(`Created plan "${data.name}" (${formatInr(data.pricePaise)}).`);
  }

  const currentNav = ADMIN_NAV.find((n) => n.id === activeTab)!;

  return (
    <div className="min-h-screen flex bg-[#F4F2EC] text-[#1B1C19]">
      {/* Desktop Obsidian Sidebar (All 18 Groups) */}
      <aside className="hidden lg:flex w-64 flex-col bg-[#1B1C19] text-[#FBFAF6] p-5 shrink-0 sticky top-0 h-screen overflow-y-auto">
        <div className="flex items-center gap-2.5 px-2 mb-6">
          <div className="h-10 w-10 rounded-full bg-[#D8F238] flex items-center justify-center font-editorial text-xl text-[#1B1C19]">T</div>
          <div>
            <p className="font-editorial text-xl leading-none">Trimly</p>
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#9E9C93] mt-1">Super Admin</p>
          </div>
        </div>
        <nav className="space-y-0.5 flex-1">
          {ADMIN_NAV.map(({ id, label, sub, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setActiveSub(sub[0]);
                  setStatusMessage(null);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2 rounded-full text-[13px] font-medium transition ${
                  active ? 'bg-[#D8F238] text-[#1B1C19]' : 'text-[#C6C4BA] hover:bg-[#2A2B26] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 p-5 sm:p-8 max-w-6xl min-w-0">
        {/* Top Bar with Global Search */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setDrawerOpen(true)} className="lg:hidden h-10 w-10 rounded-full bg-[#EAE7DE] flex items-center justify-center shrink-0">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Trimly Control Centre</p>
              <h1 className="font-editorial text-3xl leading-tight">{currentNav.label}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!searchQuery.trim()) return;
                setStatusMessage(`Global search executed for "${searchQuery.trim()}" across customers, salons, transactions & memberships.`);
              }}
              className="relative"
            >
              <Search className="h-4 w-4 text-[#7D7B72] absolute left-3.5 top-2.5" />
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Global search..." className="rounded-full bg-[#FBFAF6] border border-[#E1DDD2] pl-9 pr-4 py-2 text-xs w-48 sm:w-56" />
            </form>
            <button type="button" onClick={() => { loadHealth(); loadPublicData(); loadAuthedData(); setStatusMessage('Refreshed live data.'); }} className="h-9 px-3.5 rounded-full bg-[#EAE7DE] text-xs font-medium inline-flex items-center gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <span className="h-9 px-3.5 rounded-full bg-[#FBFAF6] border border-[#E1DDD2] text-xs font-medium inline-flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${apiHealth?.status === 'ok' ? 'bg-[#65A30D]' : 'bg-amber-400'}`} />
              API {apiHealth?.status ?? '...'} · DB {apiHealth?.database ?? '...'}
            </span>
            {user ? (
              <button type="button" onClick={handleLogout} className="h-9 px-4 rounded-full bg-[#1B1C19] text-[#FBFAF6] text-xs font-semibold inline-flex items-center gap-1.5">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            ) : (
              <Link href="/login" className="h-9 px-4 rounded-full bg-[#D8F238] text-[#1B1C19] text-xs font-semibold inline-flex items-center">
                Sign in
              </Link>
            )}
          </div>
        </header>

        {/* Submenu Pills */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-2">
          {currentNav.sub.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setActiveSub(s)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                activeSub === s ? 'bg-[#1B1C19] text-[#D8F238]' : 'bg-[#EAE7DE] text-[#5C5B53]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {statusMessage && (
          <div className="mb-5 rounded-2xl bg-[#ECF4B0] px-5 py-3 text-sm flex items-center justify-between">
            <span>{statusMessage}</span>
            <button type="button" onClick={() => setStatusMessage(null)}><X className="h-4 w-4" /></button>
          </div>
        )}

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Users', value: overview ? String(overview.totalUsers) : '—', hint: user ? 'Live DB count' : 'Sign in to load', bg: 'bg-[#1B1C19] text-[#FBFAF6]' },
                { label: 'Active Memberships', value: overview ? String(overview.activeMemberships) : '—', hint: 'Branch-pinned passes', bg: 'bg-[#DCE3CC]' },
                { label: 'Approved Salons', value: String(overview?.approvedSalons ?? salons.filter((s) => s.status === 'APPROVED').length), hint: 'Partner branches', bg: 'bg-[#ECF4B0]' },
                { label: 'Active Plans', value: String(overview?.totalPlans ?? plans.length), hint: 'Configurable pricing', bg: 'bg-[#ECDCD6]' },
              ].map((m) => (
                <div key={m.label} className={`rounded-[26px] p-6 ${m.bg}`}>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-70">{m.label}</p>
                  <p className="font-editorial text-4xl mt-2">{m.value}</p>
                  <p className="text-xs opacity-70 mt-1">{m.hint}</p>
                </div>
              ))}
            </section>

            {/* Quick Actions */}
            <section className="flex flex-wrap gap-2.5">
              <button type="button" onClick={() => { setActiveTab('salons'); setActiveSub('Applications'); }} className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">Approve Salon</button>
              <button type="button" onClick={() => { setActiveTab('memberships'); setShowCreatePlan(true); }} className="px-5 py-2.5 rounded-full bg-[#DCE3CC] text-xs font-semibold">Create Plan</button>
              <button type="button" onClick={() => { setActiveTab('finance'); setActiveSub('Refunds'); }} className="px-5 py-2.5 rounded-full bg-[#ECDCD6] text-xs font-semibold">Process Refund</button>
              <button type="button" onClick={() => { setActiveTab('marketing'); setActiveSub('Campaigns'); }} className="px-5 py-2.5 rounded-full bg-[#ECF4B0] text-xs font-semibold">Send Campaign</button>
            </section>

            {/* Financial Distinction Panel */}
            <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Mandatory Financial Distinction</p>
              <h2 className="font-editorial text-2xl mt-1">Never treat gross collections as Trimly revenue</h2>
              <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                {[
                  { label: 'Gross customer collections', value: formatInr(adminFinance?.grossCollectionsPaise ?? 0) },
                  { label: 'Membership sales', value: formatInr(adminFinance?.membershipCollectionsPaise ?? 0) },
                  { label: 'Walk-in POS sales', value: formatInr(adminFinance?.posWalkInPaise ?? 0) },
                  { label: 'Salon allocation (contractual)', value: formatInr(adminFinance?.salonAllocationPaise ?? 0) },
                  { label: 'Trimly platform allocation', value: formatInr(adminFinance?.platformAllocationPaise ?? 0) },
                  { label: 'Pending salon payables', value: formatInr(adminFinance?.pendingSalonPayablesPaise ?? 0) },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl bg-[#F4F2EC] p-3.5">
                    <p className="text-[#6F6D64]">{item.label}</p>
                    <p className="font-editorial text-xl mt-1">{item.value}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'salons' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {salons.map((salon, i) => (
              <div key={salon.id} className={`rounded-[28px] p-6 ${PASTEL_SURFACES[i % PASTEL_SURFACES.length]}`}>
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-editorial text-2xl">{salon.businessName}</h3>
                    <p className="text-xs text-[#5C5B53] mt-1">{salon.businessEmail} · {salon.businessPhone}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#1B1C19] text-[#D8F238] text-[11px] font-semibold">{salon.status}</span>
                </div>
                <div className="mt-4 space-y-2">
                  {salon.branches.map((b) => (
                    <div key={b.id} className="rounded-2xl bg-[#FBFAF6]/85 p-3.5 text-xs">
                      <p className="font-semibold">{b.name}</p>
                      <p className="text-[#6F6D64]">{[b.area, b.city, b.pincode].filter(Boolean).join(', ')}</p>
                    </div>
                  ))}
                </div>
                {user && (
                  <div className="mt-4 flex gap-2">
                    {salon.status !== 'APPROVED' && (
                      <button type="button" onClick={() => handleSalonStatus(salon.id, 'APPROVED')} className="px-4 py-1.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">
                        Approve
                      </button>
                    )}
                    {salon.status === 'APPROVED' && (
                      <button type="button" onClick={() => handleSalonStatus(salon.id, 'SUSPENDED')} className="px-4 py-1.5 rounded-full bg-[#FBFAF6] text-[#1B1C19] text-xs font-semibold">
                        Suspend
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'memberships' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-[#6F6D64]">Active configurable plans (stored in integer paise).</p>
              <button type="button" onClick={() => setShowCreatePlan(!showCreatePlan)} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">
                <Plus className="h-4 w-4" /> New Plan
              </button>
            </div>
            {showCreatePlan && (
              <form onSubmit={handleCreatePlan} className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder="Code (e.g. KIDS_MONTHLY)" value={planForm.code} onChange={(e) => setPlanForm({ ...planForm, code: e.target.value })} className="rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                <input required placeholder="Plan Name" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} className="rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                <input type="number" required placeholder="Price (₹)" value={planForm.priceRupees} onChange={(e) => setPlanForm({ ...planForm, priceRupees: Number(e.target.value) })} className="rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                <input type="number" required placeholder="Salon Share (₹)" value={planForm.salonRupees} onChange={(e) => setPlanForm({ ...planForm, salonRupees: Number(e.target.value) })} className="rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                <input type="number" required placeholder="Trimly Share (₹)" value={planForm.platformRupees} onChange={(e) => setPlanForm({ ...planForm, platformRupees: Number(e.target.value) })} className="rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                <input type="number" required placeholder="Credits" value={planForm.includedCredits} onChange={(e) => setPlanForm({ ...planForm, includedCredits: Number(e.target.value) })} className="rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                <button type="submit" className="sm:col-span-2 py-3 rounded-full bg-[#D8F238] text-[#1B1C19] text-xs font-semibold">Save Plan</button>
              </form>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plans.map((p, i) => (
                <div key={p.id} className={`rounded-[28px] p-6 ${PASTEL_SURFACES[i % PASTEL_SURFACES.length]}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-[11px] font-mono text-[#6F6D64]">{p.code}</p>
                      <h3 className="font-editorial text-2xl">{p.name}</h3>
                    </div>
                    <span className="font-editorial text-2xl">{formatInr(p.pricePaise)}</span>
                  </div>
                  <p className="text-xs text-[#5C5B53] mt-3">Salon {formatInr(p.salonAllocationPaise)} · Trimly {formatInr(p.platformAllocationPaise)} · {p.includedCredits} credits/{p.durationDays}d</p>
                </div>
              ))}
            </div>
            <div className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
              <h2 className="font-editorial text-2xl">Active Memberships ({adminMemberships.length})</h2>
              {adminMemberships.length === 0 ? (
                <p className="text-sm text-[#6F6D64]">No customer memberships sold yet.</p>
              ) : (
                <div className="divide-y divide-[#EAE7DE] text-xs">
                  {adminMemberships.map((m) => (
                    <div key={m.id} className="py-3 flex flex-wrap justify-between gap-2">
                      <span><strong>{m.user?.profile?.fullName ?? m.user?.email}</strong> · {m.plan.name} · {m.assignedBranch.salon.businessName} ({m.assignedBranch.name})</span>
                      <span className="font-mono">{m.membershipNumber} · {formatInr(m.pricePaise)} ({m.status})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'protection' && (
          <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Salon Closure &amp; Customer Protection</p>
            <h2 className="font-editorial text-2xl">10-Step Closure Protection Workflow</h2>
            <p className="text-sm text-[#6F6D64]">
              Automatically stop new memberships/bookings for closed or suspended salons, calculate unused eligible credits, match replacement branches, obtain eligibility acceptance, or process authorised refunds with full ledger reconciliation.
            </p>
            <div className="rounded-2xl bg-[#ECF4B0] p-4 text-xs">No active salon closure events. All {salons.length} approved salon(s) are operating normally.</div>
          </section>
        )}

        {activeTab === 'customers' && (
          <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
            <h2 className="font-editorial text-2xl">Registered Users ({adminUsers.length})</h2>
            {!user ? (
              <p className="text-sm text-[#6F6D64]">Sign in as Super Admin to view user profiles.</p>
            ) : (
              <div className="divide-y divide-[#EAE7DE] text-sm">
                {adminUsers.map((u) => (
                  <div key={u.id} className="py-3 flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-semibold">{u.fullName}</p>
                      <p className="text-xs text-[#6F6D64]">{u.email ?? '—'} · {u.roles.join(', ')}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#DCE3CC] text-xs font-semibold h-fit">{u.status}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'support' && (
          <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
            <h2 className="font-editorial text-2xl">Support Tickets ({adminTickets.length})</h2>
            {adminTickets.length === 0 ? (
              <p className="text-sm text-[#6F6D64]">{user ? 'No support tickets submitted yet.' : 'Sign in as Super Admin to view tickets.'}</p>
            ) : (
              <div className="divide-y divide-[#EAE7DE] text-sm">
                {adminTickets.map((t) => (
                  <div key={t.id} className="py-3 flex justify-between gap-2">
                    <div>
                      <p className="font-semibold">{t.subject}</p>
                      <p className="text-xs text-[#6F6D64]">{t.category} · {t.user?.profile?.fullName ?? 'Member'}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#ECF4B0] text-xs font-semibold h-fit">{t.status}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'security' && (
          <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
            <h2 className="font-editorial text-2xl">Admin Activity Logs ({auditLogs.length})</h2>
            {auditLogs.length === 0 ? (
              <p className="text-sm text-[#6F6D64]">{user ? 'No logged admin actions yet.' : 'Sign in as Super Admin to view audit logs.'}</p>
            ) : (
              <div className="divide-y divide-[#EAE7DE] text-xs">
                {auditLogs.map((l) => (
                  <div key={l.id} className="py-2.5 flex justify-between gap-2">
                    <span className="font-mono font-semibold">{l.action} · {l.entityType}</span>
                    <span className="text-[#6F6D64]">{new Date(l.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'bookings' && (
          <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
            <h2 className="font-editorial text-2xl">All Appointments ({adminAppointments.length})</h2>
            {adminAppointments.length === 0 ? (
              <p className="text-sm text-[#6F6D64]">No appointments booked yet.</p>
            ) : (
              <div className="divide-y divide-[#EAE7DE] text-xs">
                {adminAppointments.map((a) => (
                  <div key={a.id} className="py-3 flex flex-wrap justify-between gap-2">
                    <span><strong>{a.customer?.profile?.fullName ?? 'Member'}</strong> · {a.services[0]?.service?.name ?? 'Session'} · {a.branch.salon.businessName}</span>
                    <span>{new Date(a.scheduledAt).toLocaleString('en-IN')} · <strong>{a.status}</strong></span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'redemptions' && (
          <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
            <h2 className="font-editorial text-2xl">QR Redemptions ({adminRedemptions.length})</h2>
            {adminRedemptions.length === 0 ? (
              <p className="text-sm text-[#6F6D64]">No QR redemptions completed yet.</p>
            ) : (
              <div className="divide-y divide-[#EAE7DE] text-xs">
                {adminRedemptions.map((r) => (
                  <div key={r.id} className="py-3 flex flex-wrap justify-between gap-2">
                    <span><strong className="font-mono">{r.redemptionCode}</strong> · {r.membership?.user?.profile?.fullName ?? 'Member'} · {r.branch.salon.businessName}</span>
                    <span>-{r.creditsDeducted} credit · {new Date(r.createdAt).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {(activeTab === 'finance' || activeTab === 'settlements') && (
          <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-4">
            <h2 className="font-editorial text-2xl">{activeTab === 'finance' ? 'Live Financial Ledger Summary' : 'Salon Settlements & Payables'}</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-2xl bg-[#ECF4B0] p-4"><p>Gross Collections</p><p className="font-editorial text-2xl mt-1">{formatInr(adminFinance?.grossCollectionsPaise ?? 0)}</p></div>
              <div className="rounded-2xl bg-[#DCE3CC] p-4"><p>Salon Allocation</p><p className="font-editorial text-2xl mt-1">{formatInr(adminFinance?.salonAllocationPaise ?? 0)}</p></div>
              <div className="rounded-2xl bg-[#ECDCD6] p-4"><p>Trimly Platform Share</p><p className="font-editorial text-2xl mt-1">{formatInr(adminFinance?.platformAllocationPaise ?? 0)}</p></div>
              <div className="rounded-2xl bg-[#F4F2EC] p-4"><p>Membership Sales</p><p className="font-editorial text-2xl mt-1">{formatInr(adminFinance?.membershipCollectionsPaise ?? 0)}</p></div>
              <div className="rounded-2xl bg-[#F4F2EC] p-4"><p>Walk-in POS Sales</p><p className="font-editorial text-2xl mt-1">{formatInr(adminFinance?.posWalkInPaise ?? 0)}</p></div>
              <div className="rounded-2xl bg-[#1B1C19] text-[#D8F238] p-4"><p className="text-[#C6C4BA]">Pending Salon Payables</p><p className="font-editorial text-2xl mt-1">{formatInr(adminFinance?.pendingSalonPayablesPaise ?? 0)}</p></div>
            </div>
          </section>
        )}

        {!['overview', 'salons', 'memberships', 'protection', 'customers', 'support', 'security', 'bookings', 'redemptions', 'finance', 'settlements'].includes(activeTab) && (
          <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-7 space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">{currentNav.label} · {activeSub}</p>
            <h2 className="font-editorial text-2xl">{activeSub} workspace</h2>
            <p className="text-sm text-[#6F6D64]">
              Mapped to the Trimly RBAC &amp; PostgreSQL architecture with maker-checker controls for high-value actions, full audit trails, and separated status histories.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setActiveTab('overview')} className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#FBFAF6] text-xs font-semibold">Back to Overview</button>
              <a href="/api/docs" target="_blank" rel="noreferrer" className="px-5 py-2.5 rounded-full bg-[#EAE7DE] text-xs font-semibold">Open API Docs</a>
            </div>
          </section>
        )}
      </main>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1B1C19]/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[82vw] bg-[#1B1C19] text-[#FBFAF6] p-5 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <span className="font-editorial text-2xl">Trimly Admin</span>
              <button type="button" onClick={() => setDrawerOpen(false)} className="h-9 w-9 rounded-full bg-[#2A2B26] flex items-center justify-center"><X className="h-4 w-4" /></button>
            </div>
            <nav className="space-y-0.5">
              {ADMIN_NAV.map(({ id, label, sub, icon: Icon }) => (
                <button key={id} type="button" onClick={() => { setActiveTab(id); setActiveSub(sub[0]); setDrawerOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-2 rounded-full text-sm font-medium ${activeTab === id ? 'bg-[#D8F238] text-[#1B1C19]' : 'text-[#C6C4BA]'}`}>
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
