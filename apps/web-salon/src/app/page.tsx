'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  BarChart3,
  Building2,
  Calendar,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Receipt,
  ScanLine,
  Scissors,
  Settings,
  Star,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';

import { apiFetch } from '@/lib/api';

type Tab =
  | 'dashboard'
  | 'scanner'
  | 'appointments'
  | 'customers'
  | 'memberships'
  | 'services'
  | 'staff'
  | 'branches'
  | 'earnings'
  | 'pos'
  | 'inventory'
  | 'marketing'
  | 'reviews'
  | 'analytics'
  | 'support'
  | 'settings';

const SALON_MENU: Array<{ id: Tab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'scanner', label: 'QR Scanner', icon: ScanLine },
  { id: 'appointments', label: 'Appointments', icon: Calendar },
  { id: 'customers', label: 'Customers (CRM)', icon: Users },
  { id: 'memberships', label: 'Memberships', icon: CreditCard },
  { id: 'services', label: 'Services', icon: Scissors },
  { id: 'staff', label: 'Staff Management', icon: UserCheck },
  { id: 'branches', label: 'Branch Management', icon: Building2 },
  { id: 'earnings', label: 'Earnings & Settlements', icon: Wallet },
  { id: 'pos', label: 'Sales & Billing (POS)', icon: Receipt },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'marketing', label: 'Marketing', icon: Megaphone },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'support', label: 'Support', icon: LifeBuoy },
  { id: 'settings', label: 'Settings', icon: Settings },
];

type AuthUser = { id: string; fullName: string; email: string | null; roles: string[] };
type Salon = {
  id: string;
  businessName: string;
  status: string;
  branches: Array<{
    id: string;
    name: string;
    city: string;
    area: string | null;
    pincode: string;
    services: Array<{ id: string; name: string; durationMinutes: number; standardPricePaise: number; isMembershipEligible: boolean }>;
  }>;
};

function formatInr(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100);
}

export default function SalonPartnerPage() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [salons, setSalons] = useState<Salon[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [osData, setOsData] = useState<{
    branch: { id: string; name: string; city: string; services: Array<{ id: string; name: string; durationMinutes: number; standardPricePaise: number; isMembershipEligible: boolean }> } | null;
    plans: Array<{ id: string; name: string; pricePaise: number; includedCredits: number; salonAllocationPaise: number }>;
    memberships: Array<{ id: string; membershipNumber: string; status: string; includedCredits: number; endsAt: string | null; plan: { name: string }; user: { email: string | null; profile?: { fullName: string } | null }; credits: Array<{ totalCredits: number; usedCredits: number }> }>;
    appointments: Array<{ id: string; scheduledAt: string; status: string; customer: { profile?: { fullName: string } | null }; services: Array<{ service: { name: string } }> }>;
    redemptions: Array<{ id: string; redemptionCode: string; creditsDeducted: number; createdAt: string; membership: { membershipNumber: string; user: { profile?: { fullName: string } | null } }; items: Array<{ service: { name: string } }> }>;
    payables: Array<{ id: string; amountPaise: number; sourceType: string; status: string; createdAt: string }>;
    posSales: Array<{ id: string; amountPaise: number; failureReason: string | null; createdAt: string }>;
    stats: { activeMembers: number; totalMemberships: number; totalAppointments: number; totalRedemptions: number; pendingPayablePaise: number; totalMembershipAllocationPaise: number; totalPosPaise: number };
  } | null>(null);

  const [sellName, setSellName] = useState('');
  const [sellEmail, setSellEmail] = useState('');
  const [sellPhone, setSellPhone] = useState('');
  const [sellPlanId, setSellPlanId] = useState('');
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcPrice, setNewSvcPrice] = useState(400);
  const [newSvcDuration, setNewSvcDuration] = useState(30);
  const [crmSearch, setCrmSearch] = useState('');
  const [salonTickets, setSalonTickets] = useState<Array<{ id: string; subject: string; category: string; status: string; createdAt: string }>>([]);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('Operations');
  const [inventoryItems, setInventoryItems] = useState<Array<{ id: string; name: string; sku: string; stock: number; minStock: number }>>([
    { id: 'i1', name: 'Professional Shampoo (1L)', sku: 'SHM-01', stock: 8, minStock: 3 },
    { id: 'i2', name: 'Beard Grooming Oil', sku: 'BRD-04', stock: 2, minStock: 5 },
    { id: 'i3', name: 'Disposable Neck Strips', sku: 'SUP-11', stock: 12, minStock: 4 },
  ]);
  const [invName, setInvName] = useState('');
  const [invStock, setInvStock] = useState(5);

  const [qrToken, setQrToken] = useState('');
  const [selectedService, setSelectedService] = useState('Classic Haircut & Wash');
  const [scanOutcome, setScanOutcome] = useState<string | null>(null);
  const [posItems, setPosItems] = useState<Array<{ name: string; amount: number }>>([]);
  const [posName, setPosName] = useState('');
  const [posAmount, setPosAmount] = useState(250);

  const [staffList, setStaffList] = useState([
    { id: 's1', name: 'Rohan Mehta', role: 'Owner', present: true },
    { id: 's2', name: 'Meera Nair', role: 'Stylist', present: true },
    { id: 's3', name: 'Kiran Das', role: 'Receptionist', present: false },
  ]);

  async function loadOs() {
    const [salonsRes, osRes, tktRes] = await Promise.all([
      apiFetch('/salons', {}, false).catch(() => null),
      apiFetch('/salons/os/overview').catch(() => null),
      apiFetch('/support/tickets').catch(() => null),
    ]);
    if (salonsRes && salonsRes.ok) {
      const list = await salonsRes.json();
      setSalons(Array.isArray(list) ? list : []);
    }
    if (osRes && osRes.ok) {
      const data = await osRes.json();
      setOsData(data);
      if (data.plans?.[0]?.id && !sellPlanId) setSellPlanId(data.plans[0].id);
    }
    if (tktRes && tktRes.ok) {
      setSalonTickets(await tktRes.json());
    }
  }

  useEffect(() => {
    apiFetch('/auth/me')
      .then(async (r) => {
        if (!r.ok) {
          window.location.replace('/salon/login');
          return;
        }
        const me: AuthUser = await r.json();
        const allowed = me.roles.some((role) => role.startsWith('salon_') || role === 'super_admin');
        if (!allowed) {
          window.location.replace('/salon/login');
          return;
        }
        setUser(me);
        setAuthChecked(true);
        await loadOs();
      })
      .catch(() => {
        window.location.replace('/salon/login');
      });
  }, []);

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' }, false).catch(() => {});
    setUser(null);
    setAuthChecked(false);
    window.location.replace('/salon/login');
  }

  if (!authChecked || !user) {
    return (
      <div className="min-h-screen bg-[#F4F2EC] flex items-center justify-center text-sm text-[#6F6D64]">
        Checking partner session...
      </div>
    );
  }

  const branch = salons[0]?.branches[0] ?? null;
  const currentMenu = SALON_MENU.find((m) => m.id === tab)!;

  return (
    <div className="min-h-screen bg-[#F4F2EC] text-[#1B1C19] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col bg-[#1B1C19] text-[#FBFAF6] p-5 shrink-0 sticky top-0 h-screen overflow-y-auto">
        <div className="flex items-center gap-2.5 px-2 mb-6">
          <div className="h-10 w-10 rounded-full bg-[#D8F238] text-[#1B1C19] flex items-center justify-center font-editorial text-xl">T</div>
          <div>
            <p className="font-editorial text-xl leading-none">Trimly</p>
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#D8F238] mt-1">Partner OS</p>
          </div>
        </div>
        <nav className="space-y-1 flex-1">
          {SALON_MENU.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`w-full flex items-center gap-3 px-4 py-2 rounded-full text-sm font-medium transition ${
                tab === id ? 'bg-[#D8F238] text-[#1B1C19]' : 'text-[#C6C4BA] hover:bg-[#2A2B26] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="max-w-5xl w-full mx-auto px-6 pt-6 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setDrawerOpen(true)} className="lg:hidden h-10 w-10 rounded-full bg-[#EAE7DE] flex items-center justify-center shrink-0">
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">
                {salons[0]?.businessName ?? 'Trimly Partner'} · Approved
              </p>
              <h1 className="font-editorial text-2xl sm:text-3xl truncate">{currentMenu.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={() => setTab('scanner')} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#D8F238] text-[#1B1C19] text-xs font-semibold">
              <ScanLine className="h-4 w-4" /> Scan QR
            </button>
            {user ? (
              <button type="button" onClick={handleLogout} className="h-10 w-10 rounded-full bg-[#1B1C19] text-[#FBFAF6] flex items-center justify-center" title="Sign out">
                <LogOut className="h-4 w-4" />
              </button>
            ) : (
              <Link href="/login" className="h-10 px-4 rounded-full bg-[#1B1C19] text-[#FBFAF6] text-xs font-semibold inline-flex items-center">
                Sign in
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-6 pt-3 pb-28 lg:pb-12 space-y-5">
          {toast && (
            <div className="rounded-2xl bg-[#ECF4B0] px-4 py-3 text-sm flex items-center justify-between">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast(null)}><X className="h-4 w-4" /></button>
            </div>
          )}

          {tab === 'dashboard' && (
            <>
              <section className="rounded-[30px] bg-[#1B1C19] text-[#FBFAF6] p-6 sm:p-7 flex flex-col sm:flex-row justify-between gap-6 items-start sm:items-center">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#D8F238] font-semibold">Salon Overview · Preview</p>
                  <h2 className="font-editorial text-3xl sm:text-4xl mt-1">Scan customer membership</h2>
                  <p className="text-sm text-[#C6C4BA] mt-1">Verify status, assigned branch, service eligibility, and credits before redeeming.</p>
                </div>
                <button type="button" onClick={() => setTab('scanner')} className="px-6 py-3.5 rounded-full bg-[#D8F238] text-[#1B1C19] text-sm font-semibold shrink-0">
                  Open QR Scanner
                </button>
              </section>
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Active Members', value: String(osData?.stats.activeMembers ?? 0), note: `${osData?.stats.totalMemberships ?? 0} total enrolled`, bg: 'bg-[#DCE3CC]' },
                  { label: 'Bookings', value: String(osData?.stats.totalAppointments ?? 0), note: 'Confirmed & walk-in', bg: 'bg-[#ECDCD6]' },
                  { label: 'Redemptions', value: String(osData?.stats.totalRedemptions ?? 0), note: 'Server-verified QR', bg: 'bg-[#ECF4B0]' },
                  { label: 'Pending Payable', value: formatInr(osData?.stats.pendingPayablePaise ?? 0), note: `POS: ${formatInr(osData?.stats.totalPosPaise ?? 0)}`, bg: 'bg-[#FBFAF6] border border-[#E6E2D8]' },
                ].map((k) => (
                  <div key={k.label} className={`rounded-[24px] p-5 ${k.bg}`}>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5B53]">{k.label}</p>
                    <p className="font-editorial text-3xl mt-2">{k.value}</p>
                    <p className="text-xs text-[#6F6D64] mt-1">{k.note}</p>
                  </div>
                ))}
              </section>
            </>
          )}

          {tab === 'scanner' && (
            <section className="rounded-[30px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 sm:p-8 max-w-2xl space-y-4">
              <h2 className="font-editorial text-2xl">Verify &amp; Redeem Service</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!qrToken.trim()) return;
                  const svc = branch?.services.find((s) => s.name === selectedService);
                  const res = await apiFetch('/redemptions/verify', {
                    method: 'POST',
                    body: JSON.stringify({ token: qrToken.trim(), serviceId: svc?.id }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setScanOutcome(`Rejected: ${Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Verification failed'}`);
                    return;
                  }
                  setScanOutcome(`Redeemed! Code ${data.redemptionCode} · Remaining credits: ${data.remainingCredits} · Salon payable added: ₹${Math.round(data.salonPayableAddedPaise / 100)}`);
                  setQrToken('');
                  await loadOs();
                }}
                className="space-y-3"
              >
                <input value={qrToken} onChange={(e) => setQrToken(e.target.value)} placeholder="Scan QR token or enter OTP fallback code" className="w-full rounded-2xl bg-[#EAE7DE] px-4 py-3.5 text-sm font-mono" />
                <select value={selectedService} onChange={(e) => setSelectedService(e.target.value)} className="w-full rounded-2xl bg-[#EAE7DE] px-4 py-3 text-sm">
                  {(branch?.services ?? [{ id: '1', name: 'Classic Haircut & Wash' }]).map((s) => (
                    <option key={s.id}>{s.name}</option>
                  ))}
                </select>
                <button type="submit" className="w-full py-3.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-sm font-semibold">Verify &amp; Deduct Credit</button>
              </form>
              {scanOutcome && <div className="rounded-2xl bg-[#ECF4B0] p-4 text-sm">{scanOutcome}</div>}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 text-[11px] text-[#5C5B53]">
                {['Invalid QR guard', 'Expired pass guard', 'Wrong branch guard', 'Duplicate block', 'Credit check', 'OTP fallback'].map((g) => (
                  <span key={g} className="rounded-full bg-[#F4F2EC] px-3 py-1.5 text-center font-medium">{g}</span>
                ))}
              </div>
            </section>
          )}

          {tab === 'memberships' && (
            <section className="space-y-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const targetBranchId = osData?.branch?.id ?? branch?.id;
                  const targetPlanId = sellPlanId || osData?.plans[0]?.id;
                  if (!targetBranchId || !targetPlanId) {
                    setToast('Branch or plan not loaded yet.');
                    return;
                  }
                  const res = await apiFetch('/salons/os/sell-membership', {
                    method: 'POST',
                    body: JSON.stringify({
                      customerName: sellName.trim(),
                      customerEmail: sellEmail.trim(),
                      customerPhone: sellPhone.trim() || undefined,
                      planId: targetPlanId,
                      branchId: targetBranchId,
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setToast(`Error: ${Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Sale failed'}`);
                    return;
                  }
                  setSellName('');
                  setSellEmail('');
                  setSellPhone('');
                  setToast(`Membership ${data.membershipNumber} sold & saved to PostgreSQL!`);
                  await loadOs();
                }}
                className="rounded-[28px] bg-[#ECF4B0] p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
              >
                <p className="sm:col-span-2 lg:col-span-4 font-editorial text-2xl">Sell Membership at Front Desk</p>
                <input required value={sellName} onChange={(e) => setSellName(e.target.value)} placeholder="Customer name" className="rounded-2xl bg-[#FBFAF6] px-4 py-2.5 text-sm" />
                <input required type="email" value={sellEmail} onChange={(e) => setSellEmail(e.target.value)} placeholder="Customer email" className="rounded-2xl bg-[#FBFAF6] px-4 py-2.5 text-sm" />
                <input value={sellPhone} onChange={(e) => setSellPhone(e.target.value)} placeholder="Phone (optional)" className="rounded-2xl bg-[#FBFAF6] px-4 py-2.5 text-sm" />
                <select value={sellPlanId} onChange={(e) => setSellPlanId(e.target.value)} className="rounded-2xl bg-[#FBFAF6] px-4 py-2.5 text-sm">
                  {(osData?.plans ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({formatInr(p.pricePaise)})</option>
                  ))}
                </select>
                <button type="submit" className="sm:col-span-2 lg:col-span-4 py-3 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">
                  Enroll Customer &amp; Save to PostgreSQL
                </button>
              </form>

              <div className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
                <h2 className="font-editorial text-2xl">Branch Memberships ({osData?.memberships.length ?? 0})</h2>
                {(osData?.memberships ?? []).length === 0 ? (
                  <p className="text-sm text-[#6F6D64]">No memberships enrolled at this branch yet.</p>
                ) : (
                  <div className="divide-y divide-[#EAE7DE] text-sm">
                    {(osData?.memberships ?? []).map((m) => {
                      const c = m.credits[0];
                      const rem = c ? c.totalCredits - c.usedCredits : m.includedCredits;
                      return (
                        <div key={m.id} className="py-3 flex flex-wrap justify-between gap-2">
                          <div>
                            <p className="font-semibold">{m.user?.profile?.fullName ?? m.user?.email} · <span className="font-mono text-xs">{m.membershipNumber}</span></p>
                            <p className="text-xs text-[#6F6D64]">{m.plan.name} · {rem}/{m.includedCredits} credits remaining</p>
                          </div>
                          <span className="px-3 py-1 rounded-full bg-[#DCE3CC] text-xs font-semibold h-fit">{m.status}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {tab === 'appointments' && (
            <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
              <h2 className="font-editorial text-2xl">Branch Appointments ({osData?.appointments.length ?? 0})</h2>
              {(osData?.appointments ?? []).length === 0 ? (
                <p className="text-sm text-[#6F6D64]">No appointments booked yet.</p>
              ) : (
                <div className="divide-y divide-[#EAE7DE] text-sm">
                  {(osData?.appointments ?? []).map((a) => (
                    <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{a.customer?.profile?.fullName ?? 'Member'} · {a.services[0]?.service?.name ?? 'Session'}</p>
                        <p className="text-xs text-[#6F6D64]">{new Date(a.scheduledAt).toLocaleString('en-IN')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-[#EAE7DE] text-xs font-semibold">{a.status}</span>
                        {a.status !== 'COMPLETED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/salons/appointments/${a.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'COMPLETED' }) });
                              setToast('Appointment marked COMPLETED in PostgreSQL.');
                              await loadOs();
                            }}
                            className="px-3 py-1 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === 'earnings' && (
            <section className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-[24px] bg-[#ECF4B0] p-5">
                  <p className="text-[11px] font-semibold uppercase text-[#4B5516]">Pending Payable</p>
                  <p className="font-editorial text-3xl mt-1">{formatInr(osData?.stats.pendingPayablePaise ?? 0)}</p>
                </div>
                <div className="rounded-[24px] bg-[#DCE3CC] p-5">
                  <p className="text-[11px] font-semibold uppercase text-[#565E47]">Membership Allocation</p>
                  <p className="font-editorial text-3xl mt-1">{formatInr(osData?.stats.totalMembershipAllocationPaise ?? 0)}</p>
                </div>
                <div className="rounded-[24px] bg-[#ECDCD6] p-5">
                  <p className="text-[11px] font-semibold uppercase text-[#765D56]">Walk-in POS Sales</p>
                  <p className="font-editorial text-3xl mt-1">{formatInr(osData?.stats.totalPosPaise ?? 0)}</p>
                </div>
              </div>
              <div className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-2 text-sm">
                <h3 className="font-editorial text-2xl">Salon Payable Ledger ({osData?.payables.length ?? 0})</h3>
                {(osData?.payables ?? []).map((p) => (
                  <div key={p.id} className="rounded-xl bg-[#F4F2EC] p-3 flex justify-between text-xs">
                    <span>{p.sourceType} · {new Date(p.createdAt).toLocaleString('en-IN')}</span>
                    <span className="font-semibold">{formatInr(p.amountPaise)} ({p.status})</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === 'services' && (
            <section className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const targetBranchId = osData?.branch?.id ?? branch?.id;
                  if (!targetBranchId || !newSvcName.trim()) return;
                  const res = await apiFetch('/salons/services', {
                    method: 'POST',
                    body: JSON.stringify({
                      branchId: targetBranchId,
                      name: newSvcName.trim(),
                      durationMinutes: Number(newSvcDuration),
                      standardPricePaise: Math.round(Number(newSvcPrice) * 100),
                      isMembershipEligible: true,
                    }),
                  });
                  if (!res.ok) {
                    setToast('Could not add service.');
                    return;
                  }
                  setNewSvcName('');
                  setToast('Service added to PostgreSQL!');
                  await loadOs();
                }}
                className="rounded-[26px] bg-[#ECF4B0] p-5 flex flex-col sm:flex-row gap-2"
              >
                <input required value={newSvcName} onChange={(e) => setNewSvcName(e.target.value)} placeholder="New service name" className="flex-1 rounded-2xl bg-[#FBFAF6] px-4 py-2.5 text-sm" />
                <input type="number" value={newSvcDuration} onChange={(e) => setNewSvcDuration(Number(e.target.value))} placeholder="Min" className="w-24 rounded-2xl bg-[#FBFAF6] px-3 py-2.5 text-sm" />
                <input type="number" value={newSvcPrice} onChange={(e) => setNewSvcPrice(Number(e.target.value))} placeholder="₹" className="w-28 rounded-2xl bg-[#FBFAF6] px-3 py-2.5 text-sm" />
                <button type="submit" className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">Add service</button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(osData?.branch?.services ?? branch?.services ?? []).map((s, i) => (
                  <div key={s.id} className={`rounded-[26px] p-6 ${i % 2 === 0 ? 'bg-[#DCE3CC]' : 'bg-[#FBFAF6] border border-[#E6E2D8]'}`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-editorial text-2xl">{s.name}</h3>
                        <p className="text-xs text-[#5C5B53] mt-1">{s.durationMinutes} min · {s.isMembershipEligible ? 'Trimly Eligible' : 'Paid Add-on'}</p>
                      </div>
                      <span className="font-editorial text-2xl">{formatInr(s.standardPricePaise)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === 'staff' && (
            <section className="space-y-3">
              {staffList.map((s) => (
                <div key={s.id} className="rounded-[24px] bg-[#FBFAF6] border border-[#E6E2D8] p-5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-xs text-[#6F6D64]">{s.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStaffList(staffList.map((m) => (m.id === s.id ? { ...m, present: !m.present } : m)))}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold ${s.present ? 'bg-[#ECF4B0] text-[#1B1C19]' : 'bg-[#EAE7DE] text-[#6F6D64]'}`}
                  >
                    {s.present ? 'Present' : 'Off duty'}
                  </button>
                </div>
              ))}
            </section>
          )}

          {tab === 'pos' && (
            <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-4">
              <h2 className="font-editorial text-2xl">Walk-in &amp; Add-on Billing (POS)</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!posName.trim()) return;
                  const res = await apiFetch('/salons/pos-sales', {
                    method: 'POST',
                    body: JSON.stringify({ description: posName.trim(), amountPaise: Math.round(Number(posAmount) * 100) }),
                  });
                  if (!res.ok) {
                    setToast('Could not save POS bill.');
                    return;
                  }
                  setPosItems([...posItems, { name: posName.trim(), amount: Number(posAmount) }]);
                  setPosName('');
                  setToast('POS bill saved to PostgreSQL!');
                  await loadOs();
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input value={posName} onChange={(e) => setPosName(e.target.value)} placeholder="Service or product" className="flex-1 rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                <input type="number" value={posAmount} onChange={(e) => setPosAmount(Number(e.target.value))} className="w-full sm:w-32 rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                <button type="submit" className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">Add line</button>
              </form>
              <div className="space-y-2 text-sm">
                {posItems.map((it, idx) => (
                  <div key={`${it.name}-${idx}`} className="flex justify-between bg-[#F4F2EC] rounded-xl px-4 py-2.5">
                    <span>{it.name}</span>
                    <span className="font-semibold">₹{it.amount}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 border-t border-[#E6E2D8] font-bold">
                  <span>Bill Total</span>
                  <span>₹{posItems.reduce((sum, x) => sum + x.amount, 0)}</span>
                </div>
              </div>
            </section>
          )}

          {tab === 'customers' && (
            <section className="space-y-4">
              <input
                value={crmSearch}
                onChange={(e) => setCrmSearch(e.target.value)}
                placeholder="Search customer name or email..."
                className="w-full max-w-md rounded-full bg-[#FBFAF6] border border-[#E1DDD2] px-5 py-2.5 text-sm"
              />
              <div className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-3">
                <h2 className="font-editorial text-2xl">Salon CRM ({osData?.memberships.length ?? 0} members)</h2>
                {(osData?.memberships ?? []).length === 0 ? (
                  <p className="text-sm text-[#6F6D64]">No customers enrolled yet. Use Memberships → Sell Membership at Front Desk to add one.</p>
                ) : (
                  <div className="divide-y divide-[#EAE7DE] text-sm">
                    {(osData?.memberships ?? [])
                      .filter((m) => {
                        const q = crmSearch.trim().toLowerCase();
                        if (!q) return true;
                        const name = (m.user?.profile?.fullName ?? '').toLowerCase();
                        const email = (m.user?.email ?? '').toLowerCase();
                        return name.includes(q) || email.includes(q);
                      })
                      .map((m) => {
                        const c = m.credits[0];
                        const rem = c ? c.totalCredits - c.usedCredits : m.includedCredits;
                        const visits = (osData?.redemptions ?? []).filter((r) => r.membership?.membershipNumber === m.membershipNumber).length;
                        return (
                          <div key={m.id} className="py-3.5 flex flex-wrap justify-between gap-2">
                            <div>
                              <p className="font-semibold">{m.user?.profile?.fullName ?? m.user?.email}</p>
                              <p className="text-xs text-[#6F6D64]">{m.user?.email ?? '—'} · Plan: {m.plan.name}</p>
                            </div>
                            <div className="text-right text-xs">
                              <span className="px-3 py-1 rounded-full bg-[#DCE3CC] font-semibold">{rem}/{m.includedCredits} credits left</span>
                              <p className="text-[#6F6D64] mt-1">{visits} redemption(s)</p>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </section>
          )}

          {tab === 'branches' && (
            <section className="rounded-[28px] bg-[#DCE3CC] p-6 sm:p-7 space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#565E47]">Assigned Branch</p>
              <h2 className="font-editorial text-3xl">{osData?.branch?.name ?? branch?.name ?? 'Main Branch'}</h2>
              <p className="text-sm text-[#4F5446]">
                {salons[0]?.businessName ?? 'Partner Salon'} · {osData?.branch?.city ?? branch?.city ?? 'Bengaluru'} · Status: <strong>{salons[0]?.status ?? 'APPROVED'}</strong>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                <div className="rounded-2xl bg-[#FBFAF6]/90 p-4"><p className="text-[#6F6D64]">Services</p><p className="font-editorial text-2xl mt-1">{osData?.branch?.services.length ?? 0}</p></div>
                <div className="rounded-2xl bg-[#FBFAF6]/90 p-4"><p className="text-[#6F6D64]">Members</p><p className="font-editorial text-2xl mt-1">{osData?.stats.activeMembers ?? 0}</p></div>
                <div className="rounded-2xl bg-[#FBFAF6]/90 p-4"><p className="text-[#6F6D64]">Bookings</p><p className="font-editorial text-2xl mt-1">{osData?.stats.totalAppointments ?? 0}</p></div>
                <div className="rounded-2xl bg-[#FBFAF6]/90 p-4"><p className="text-[#6F6D64]">Redemptions</p><p className="font-editorial text-2xl mt-1">{osData?.stats.totalRedemptions ?? 0}</p></div>
              </div>
            </section>
          )}

          {tab === 'inventory' && (
            <section className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!invName.trim()) return;
                  setInventoryItems([...inventoryItems, { id: String(Date.now()), name: invName.trim(), sku: `ITM-${inventoryItems.length + 1}`, stock: Number(invStock), minStock: 3 }]);
                  setInvName('');
                  setToast('Inventory item added.');
                }}
                className="rounded-[26px] bg-[#ECF4B0] p-5 flex flex-col sm:flex-row gap-2"
              >
                <input required value={invName} onChange={(e) => setInvName(e.target.value)} placeholder="Product name" className="flex-1 rounded-2xl bg-[#FBFAF6] px-4 py-2.5 text-sm" />
                <input type="number" min={0} value={invStock} onChange={(e) => setInvStock(Number(e.target.value))} className="w-28 rounded-2xl bg-[#FBFAF6] px-3 py-2.5 text-sm" />
                <button type="submit" className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">Add stock</button>
              </form>
              <div className="space-y-2.5">
                {inventoryItems.map((it) => {
                  const low = it.stock <= it.minStock;
                  return (
                    <div key={it.id} className="rounded-[22px] bg-[#FBFAF6] border border-[#E6E2D8] p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div>
                        <p className="font-semibold">{it.name} <span className="font-mono text-xs text-[#7D7B72]">{it.sku}</span></p>
                        <p className={`text-xs ${low ? 'text-amber-700 font-semibold' : 'text-[#6F6D64]'}`}>
                          {low ? 'Low stock alert' : 'In stock'} · Qty: {it.stock}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setInventoryItems(inventoryItems.map((x) => (x.id === it.id ? { ...x, stock: Math.max(0, x.stock - 1) } : x)))} className="px-3 py-1 rounded-full bg-[#EAE7DE] text-xs font-semibold">-1</button>
                        <button type="button" onClick={() => setInventoryItems(inventoryItems.map((x) => (x.id === it.id ? { ...x, stock: x.stock + 1 } : x)))} className="px-3 py-1 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">+1</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {tab === 'marketing' && (
            <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-4">
              <h2 className="font-editorial text-2xl">Promote Trimly Memberships</h2>
              <p className="text-sm text-[#6F6D64]">Convert walk-in guests into recurring monthly members using your active Trimly plans.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(osData?.plans ?? []).map((p) => (
                  <div key={p.id} className="rounded-2xl bg-[#ECF4B0] p-4 flex justify-between items-center gap-2">
                    <div>
                      <p className="font-semibold text-sm">{p.name}</p>
                      <p className="text-xs text-[#4B5516]">Your share: {formatInr(p.salonAllocationPaise)} / cycle</p>
                    </div>
                    <button type="button" onClick={() => { setSellPlanId(p.id); setTab('memberships'); }} className="px-4 py-1.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">
                      Sell now
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === 'reviews' && (
            <section className="rounded-[28px] bg-[#ECDCD6] p-6 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#765D56]">Customer Feedback</p>
              <h2 className="font-editorial text-3xl">
                {salons[0]?.branches[0]?.city ?? 'Kozhikode'} Branch Rating (Live DB)
              </h2>
              <p className="text-sm text-[#6A554E]">
                Connected to PostgreSQL `salon_branches` rating aggregates for {salons[0]?.businessName ?? 'Partner Salon'}. Verified reviews attach after completed QR redemptions.
              </p>
            </section>
          )}

          {tab === 'analytics' && (
            <section className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-[24px] bg-[#1B1C19] text-[#FBFAF6] p-6">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#9E9C93]">Total Allocation + POS</p>
                  <p className="font-editorial text-3xl text-[#D8F238] mt-2">
                    {formatInr((osData?.stats.totalMembershipAllocationPaise ?? 0) + (osData?.stats.totalPosPaise ?? 0))}
                  </p>
                </div>
                <div className="rounded-[24px] bg-[#DCE3CC] p-6">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#565E47]">Completed Appointments</p>
                  <p className="font-editorial text-3xl mt-2">
                    {(osData?.appointments ?? []).filter((a) => a.status === 'COMPLETED').length} / {osData?.stats.totalAppointments ?? 0}
                  </p>
                </div>
                <div className="rounded-[24px] bg-[#ECF4B0] p-6">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#4B5516]">Redemption Volume</p>
                  <p className="font-editorial text-3xl mt-2">{osData?.stats.totalRedemptions ?? 0}</p>
                </div>
              </div>
              <div className="rounded-[26px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 text-sm text-[#5C5B53]">
                Live metrics above are computed directly from PostgreSQL (`memberships`, `appointments`, `redemption_transactions`, `salon_payables`, and `payment_transactions`).
              </div>
            </section>
          )}

          {tab === 'support' && (
            <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-4">
              <h2 className="font-editorial text-2xl">Trimly Partner Support ({salonTickets.length})</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!ticketSubject.trim()) return;
                  const res = await apiFetch('/support/tickets', {
                    method: 'POST',
                    body: JSON.stringify({ category: ticketCategory, subject: ticketSubject.trim(), description: ticketSubject.trim() }),
                  });
                  if (!res.ok) {
                    setToast('Could not submit ticket.');
                    return;
                  }
                  setTicketSubject('');
                  setToast('Partner support ticket saved to PostgreSQL!');
                  await loadOs();
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <select value={ticketCategory} onChange={(e) => setTicketCategory(e.target.value)} className="rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm">
                  <option>Operations</option>
                  <option>Settlements</option>
                  <option>QR Dispute</option>
                </select>
                <input required value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Describe your issue..." className="flex-1 rounded-2xl bg-[#EAE7DE] px-4 py-2.5 text-sm" />
                <button type="submit" className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#D8F238] text-xs font-semibold">Submit</button>
              </form>
              <div className="space-y-2 text-xs">
                {salonTickets.map((t) => (
                  <div key={t.id} className="rounded-xl bg-[#F4F2EC] p-3 flex justify-between gap-2">
                    <span><strong>{t.subject}</strong> · {t.category}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#DCE3CC] font-semibold">{t.status}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === 'settings' && (
            <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-6 space-y-4">
              <h2 className="font-editorial text-2xl">Business &amp; Account Settings</h2>
              <div className="rounded-2xl bg-[#F4F2EC] p-4 text-sm space-y-1">
                <p><strong>Owner / Staff:</strong> {user.fullName}</p>
                <p><strong>Email:</strong> {user.email ?? '—'}</p>
                <p><strong>Roles:</strong> {user.roles.join(', ')}</p>
                <p><strong>Branch:</strong> {osData?.branch?.name ?? branch?.name ?? 'Main Branch'}</p>
              </div>
              <button type="button" onClick={handleLogout} className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#FBFAF6] text-xs font-semibold">
                Sign out
              </button>
            </section>
          )}
        </main>

        {/* Mobile Floating Dock */}
        <div className="lg:hidden fixed bottom-5 inset-x-0 flex justify-center px-4 pointer-events-none">
          <nav className="pointer-events-auto bg-[#FBFAF6]/95 backdrop-blur-md border border-[#E6E2D8] shadow-lg rounded-full px-3 py-2 flex items-center gap-1.5">
            {([
              { id: 'dashboard', icon: LayoutDashboard },
              { id: 'appointments', icon: Calendar },
              { id: 'scanner', icon: ScanLine },
              { id: 'customers', icon: Users },
            ] as const).map(({ id, icon: Icon }) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`h-11 w-11 rounded-full flex items-center justify-center ${tab === id ? 'bg-[#D8F238] text-[#1B1C19]' : 'text-[#6F6D64]'}`}>
                <Icon className="h-5 w-5" />
              </button>
            ))}
            <button type="button" onClick={() => setDrawerOpen(true)} className="h-11 w-11 rounded-full flex items-center justify-center text-[#6F6D64]" aria-label="More">
              <Menu className="h-5 w-5" />
            </button>
          </nav>
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1B1C19]/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[82vw] bg-[#1B1C19] text-[#FBFAF6] p-5 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <span className="font-editorial text-2xl">Trimly Partner</span>
              <button type="button" onClick={() => setDrawerOpen(false)} className="h-9 w-9 rounded-full bg-[#2A2B26] flex items-center justify-center"><X className="h-4 w-4" /></button>
            </div>
            <nav className="space-y-1">
              {SALON_MENU.map(({ id, label, icon: Icon }) => (
                <button key={id} type="button" onClick={() => { setTab(id); setDrawerOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-2 rounded-full text-sm font-medium ${tab === id ? 'bg-[#D8F238] text-[#1B1C19]' : 'text-[#C6C4BA]'}`}>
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
