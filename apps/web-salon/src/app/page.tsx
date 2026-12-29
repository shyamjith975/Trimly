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

  useEffect(() => {
    apiFetch('/auth/me')
      .then(async (r) => {
        if (!r.ok) {
          window.location.replace('/login');
          return;
        }
        const me: AuthUser = await r.json();
        const allowed = me.roles.some((role) => role.startsWith('salon_') || role === 'super_admin');
        if (!allowed) {
          window.location.replace('/login');
          return;
        }
        setUser(me);
        setAuthChecked(true);
        const salonsRes = await apiFetch('/salons', {}, false).catch(() => null);
        if (salonsRes && salonsRes.ok) {
          const list = await salonsRes.json();
          setSalons(Array.isArray(list) ? list : []);
        }
      })
      .catch(() => {
        window.location.replace('/login');
      });
  }, []);

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' }, false).catch(() => {});
    setUser(null);
    setAuthChecked(false);
    window.location.replace('/login');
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
                  { label: 'Active Members', value: '—', note: 'Assigned to branch', bg: 'bg-[#DCE3CC]' },
                  { label: "Today's Bookings", value: '—', note: 'Confirmed & walk-in', bg: 'bg-[#ECDCD6]' },
                  { label: 'Approved Branches', value: String(branch ? 1 : 0), note: branch?.city ?? 'Seeded', bg: 'bg-[#ECF4B0]' },
                  { label: 'Pending Payable', value: '₹0', note: 'Reconciled ledger', bg: 'bg-[#FBFAF6] border border-[#E6E2D8]' },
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

          {tab === 'services' && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(branch?.services ?? []).map((s, i) => (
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

          {!['dashboard', 'scanner', 'services', 'staff', 'pos'].includes(tab) && (
            <section className="rounded-[28px] bg-[#FBFAF6] border border-[#E6E2D8] p-7 space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D7B72]">Salon Partner Module</p>
              <h2 className="font-editorial text-2xl">{currentMenu.label}</h2>
              <p className="text-sm text-[#6F6D64]">
                Structured inside the Trimly Partner OS with PostgreSQL support and RBAC permissions (`salon_owner`, `salon_manager`, `salon_receptionist`, `salon_stylist`, `salon_accountant`). Full CRUD endpoints ship across Milestones 2–6.
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setTab('dashboard')} className="px-5 py-2.5 rounded-full bg-[#1B1C19] text-[#FBFAF6] text-xs font-semibold">Back to Dashboard</button>
                <button type="button" onClick={() => setToast(`Queued export / action preview for ${currentMenu.label}.`)} className="px-5 py-2.5 rounded-full bg-[#EAE7DE] text-xs font-semibold">Request Action</button>
              </div>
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
