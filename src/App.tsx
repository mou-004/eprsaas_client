/// <reference types="vite/client" />
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  LayoutDashboard, Package, Users, Truck, ShoppingCart, ReceiptText,
  ChartNoAxesCombined, Settings, Search, Bell, Plus, LogOut, Menu,
  ArrowUpRight, AlertTriangle, ChevronDown, Trash2, Pencil, RefreshCw,
  X, CircleDollarSign, Boxes, TrendingUp, CalendarDays, History, Download, Printer, Building2, Eye, EyeOff
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';

const API = import.meta.env.VITE_API_URL || 'https://eprsaas-server.onrender.com/api';

type User = {
  id: string;
  name: string;
  email: string;
  companyName: string;
  role: string;
};

type Currency = 'BDT' | 'USD';

type TransactionItem = {
  productId: string;
  quantity: number;
  unitPrice: number;
};

async function request(path: string, token: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }

  return data;
}

const nav = [
  ['Overview', LayoutDashboard, 'dashboard'],
  ['Products', Package, 'products'],
  ['Customers', Users, 'customers'],
  ['Suppliers', Truck, 'suppliers'],
  ['Purchases', ShoppingCart, 'purchases'],
  ['Sales & Invoices', ReceiptText, 'sales'],
  ['Stock Activity', History, 'stock-movements'],
  ['Reports', ChartNoAxesCombined, 'reports']
] as const;

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('epr_token') || '');
  const [currency, setCurrency] = useState<Currency>(() =>
    localStorage.getItem('epr_currency') === 'USD' ? 'USD' : 'BDT'
  );
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState('dashboard');
  const [data, setData] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [form, setForm] = useState<any>({});
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationItems, setNotificationItems] = useState<any[]>([]);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState('');

  // Purchase and sales modal state
  const [txOpen, setTxOpen] = useState(false);
  const [txCatalog, setTxCatalog] = useState<any[]>([]);
  const [txParties, setTxParties] = useState<any[]>([]);
  const [txSaving, setTxSaving] = useState(false);
  const [txForm, setTxForm] = useState<any>({
    partyId: '',
    items: [{ productId: '', quantity: 1, unitPrice: 0 }],
    discount: 0,
    tax: 0,
    paid: 0,
    notes: ''
  });

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
    companyName: ''
  });

  useEffect(() => {
    localStorage.setItem('epr_currency', currency);
  }, [currency]);

  const currencySymbol = currency === 'BDT' ? '৳' : '$';

  const money = (value: number) =>
    `${currencySymbol}${new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(value) || 0)}`;

  async function load() {
    if (!token) return;

    setLoading(true);
    setError('');

    try {
      if (page === 'dashboard') {
        setData(await request('/dashboard', token));
      } else if (page === 'reports') {
        setData(await request('/reports', token));
      } else if (['products', 'customers', 'suppliers', 'purchases', 'sales', 'stock-movements'].includes(page)) {
        const suffix = query ? `?q=${encodeURIComponent(query)}` : '';
        setRows(await request(`/${page}${suffix}`, token));
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load data');
      if (page === 'dashboard' || page === 'reports') setData(null);
      else setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }

    request('/auth/me', token)
      .then((result) => setUser(result.user))
      .catch(() => {
        localStorage.removeItem('epr_token');
        setToken('');
        setUser(null);
      });
  }, [token]);

  useEffect(() => {
    if (token && user) load();
    // load is intentionally called when the active page or search query changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user, page, query]);

  async function loadNotifications() {
    if (!token) return;
    setNotificationLoading(true);
    setNotificationError('');
    try {
      const dashboard = await request('/dashboard', token);
      const lowStock = Array.isArray(dashboard?.lowStock) ? dashboard.lowStock : [];
      setNotificationItems(lowStock);
      // Keep dashboard data in sync when the dashboard is currently visible.
      if (page === 'dashboard') setData(dashboard);
    } catch (err: any) {
      setNotificationError(err?.message || 'Unable to load notifications.');
    } finally {
      setNotificationLoading(false);
    }
  }

  async function toggleNotifications() {
    const nextOpen = !notificationsOpen;
    setNotificationsOpen(nextOpen);
    if (nextOpen) await loadNotifications();
  }

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    try {
      const response = await fetch(
        `${API}/auth/${authMode === 'login' ? 'login' : 'register'}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(authForm)
        }
      );

      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Authentication failed');

      localStorage.setItem('epr_token', result.token);
      setToken(result.token);
      setUser(result.user);
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    }
  }

  function logout() {
    localStorage.removeItem('epr_token');
    setToken('');
    setUser(null);
    setData(null);
    setRows([]);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    try {
      const payload = Object.fromEntries(
        Object.entries(form).filter(([key]) => key !== '_id' && key !== '__v')
      );

      await request(`/${page}${form._id ? `/${form._id}` : ''}`, token, {
        method: form._id ? 'PATCH' : 'POST',
        body: JSON.stringify(payload)
      });

      setModal(false);
      setForm({});
      await load();
    } catch (err: any) {
      setError(err.message || 'Could not save record');
    }
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this record?')) return;

    try {
      await request(`/${page}/${id}`, token, { method: 'DELETE' });
      await load();
    } catch (err: any) {
      setError(err.message || 'Could not delete record');
    }
  }

  function escapeHtml(value: unknown) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char] as string));
  }

  function printInvoice(sale: any) {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) {
      setError('Allow pop-ups to print this invoice.');
      return;
    }
    const itemRows = (sale.items || []).map((item: any) => `
      <tr><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.sku || '')}</td>
      <td>${Number(item.quantity || 0)}</td><td>${money(Number(item.unitPrice || 0))}</td>
      <td>${money(Number(item.lineTotal || 0))}</td></tr>`).join('');
    printWindow.document.write(`<!doctype html><html><head><title>${escapeHtml(sale.invoiceNo || 'Invoice')}</title>
      <style>body{font:14px Arial,sans-serif;color:#172033;margin:40px}header{display:flex;justify-content:space-between;border-bottom:2px solid #5145cd;padding-bottom:20px}h1{margin:0;color:#5145cd}small{color:#667085}.meta{margin:25px 0;display:flex;justify-content:space-between}table{width:100%;border-collapse:collapse;margin-top:25px}th,td{text-align:left;padding:12px;border-bottom:1px solid #e5e7eb}th{background:#f5f4ff;color:#5145cd}.totals{margin:25px 0 0 auto;width:280px}.totals div{display:flex;justify-content:space-between;padding:7px}.grand{font-size:19px;font-weight:bold;border-top:2px solid #5145cd;margin-top:8px;padding-top:12px}.footer{margin-top:55px;text-align:center;color:#98a2b3;font-size:11px}@media print{button{display:none}}</style></head><body>
      <header><div><h1>EPR SaaS</h1><small>Sales invoice</small></div><div style="text-align:right"><b>${escapeHtml(sale.invoiceNo)}</b><br><small>${new Date(sale.createdAt || sale.soldAt || Date.now()).toLocaleDateString()}</small></div></header>
      <div class="meta"><div><small>BILL TO</small><br><b>${escapeHtml(sale.customerName || 'Walk-in customer')}</b></div><div><small>STATUS</small><br><b>${escapeHtml(sale.status || 'Completed')}</b></div></div>
      <table><thead><tr><th>Product</th><th>SKU</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${itemRows}</tbody></table>
      <div class="totals"><div><span>Subtotal</span><b>${money(sale.subtotal || 0)}</b></div><div><span>Discount</span><b>${money(sale.discount || 0)}</b></div><div><span>Tax</span><b>${money(sale.tax || 0)}</b></div><div class="grand"><span>Total</span><b>${money(sale.total || 0)}</b></div><div><span>Paid</span><b>${money(sale.paid || 0)}</b></div><div><span>Balance</span><b>${money(Math.max(0, Number(sale.total || 0) - Number(sale.paid || 0)))}</b></div></div>
      <div class="footer">Thank you for your business · Generated by EPR SaaS</div><script>window.onload=()=>window.print()</script></body></html>`);
    printWindow.document.close();
  }

  function exportCsv() {
    const source = page === 'reports'
      ? (data?.topProducts || []).map((item: any) => ({ product: item.name, quantitySold: item.quantity, revenue: item.revenue }))
      : rows;
    if (!source.length) {
      setError('There is no data to export yet.');
      return;
    }
    const columns: string[] = Array.from(
      new Set<string>(
        source.flatMap((item: any) =>
          (Object.keys(item) as string[]).filter(
            (key: string) => !['_id', '__v', 'companyId'].includes(key)
          )
        )
      )
    );
    const cell = (value: any) =>
      `"${String(
        typeof value === 'object' && value !== null
          ? JSON.stringify(value)
          : value ?? ''
      ).replace(/"/g, '""')}"`;
    const csv = [
      columns.map((key: string) => cell(key)).join(','),
      ...source.map((item: any) =>
        columns.map((key: string) => cell(item[key])).join(',')
      )
    ].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `epr-saas-${page}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function openTransaction() {
    setError('');

    try {
      const [products, parties] = await Promise.all([
        request('/products', token),
        request(`/${page === 'sales' ? 'customers' : 'suppliers'}`, token)
      ]);

      setTxCatalog(products);
      setTxParties(parties);
      setTxForm({
        partyId: '',
        items: [{ productId: '', quantity: 1, unitPrice: 0 }],
        discount: 0,
        tax: 0,
        paid: 0,
        notes: ''
      });
      setTxOpen(true);
    } catch (err: any) {
      setError(err.message || 'Could not load products or contacts');
    }
  }

  function updateTxItem(index: number, key: string, value: any) {
    setTxForm((previous: any) => ({
      ...previous,
      items: previous.items.map((item: any, itemIndex: number) =>
        itemIndex === index ? { ...item, [key]: value } : item
      )
    }));
  }

  async function saveTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTxSaving(true);
    setError('');

    try {
      const items: TransactionItem[] = txForm.items.map((item: any) => ({
        productId: item.productId,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice)
      }));

      const payload =
        page === 'sales'
          ? {
              customerId: txForm.partyId || undefined,
              items,
              discount: Number(txForm.discount || 0),
              tax: Number(txForm.tax || 0),
              paid: Number(txForm.paid || 0),
              notes: txForm.notes
            }
          : {
              supplierId: txForm.partyId,
              items,
              notes: txForm.notes
            };

      await request(`/${page}`, token, {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      setTxOpen(false);
      setTxForm({});
      await load();
    } catch (err: any) {
      setError(err.message || 'Could not save transaction');
    } finally {
      setTxSaving(false);
    }
  }

  if (!token || !user) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="brand-mark">E</div>
          <div className="eyebrow">BUSINESS OPERATIONS PLATFORM</div>
          <h1>{authMode === 'login' ? 'Welcome back' : 'Create your workspace'}</h1>
          <p className="muted">Sign in to continue to EPR SaaS.</p>

          <form onSubmit={authenticate} className="form-stack">
            {authMode === 'register' && (
              <>
                <label>
                  Your name
                  <input
                    required
                    value={authForm.name}
                    onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })}
                    placeholder="Alex Morgan"
                  />
                </label>
                <label>
                  Company name
                  <input
                    required
                    value={authForm.companyName}
                    onChange={(event) =>
                      setAuthForm({ ...authForm, companyName: event.target.value })
                    }
                    placeholder="Acme Inc."
                  />
                </label>
              </>
            )}

            <label>
              Email address
              <input
                required
                type="email"
                value={authForm.email}
                onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                placeholder="you@company.com"
              />
            </label>
            <label className="password-label">
              Password
              <div className="password-input-wrap">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={authForm.password}
                  onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                  placeholder="At least 8 characters"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {error && <div className="error">{error}</div>}
            <button className="primary full">
              {authMode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="switch">
            {authMode === 'login' ? 'New to EPR SaaS?' : 'Already have an account?'}{' '}
            <button
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setError('');
              }}
            >
              {authMode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
          <div className="auth-foot">Secure workspace · MongoDB-backed</div>
        </div>
      </div>
    );
  }

  const title = nav.find((item) => item[2] === page)?.[0] || 'Overview';
  const editable = ['products', 'customers', 'suppliers'].includes(page);
  const transactionSubtotal = (txForm.items || []).reduce(
    (sum: number, item: any) =>
      sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
    0
  );
  const transactionTotal = Math.max(
    0,
    transactionSubtotal -
      (page === 'sales' ? Number(txForm.discount || 0) : 0) +
      (page === 'sales' ? Number(txForm.tax || 0) : 0)
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobile ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">E</div>
          <div>
            <b>EPR SaaS</b>
            <small>BUSINESS SUITE</small>
          </div>
        </div>

        <div className="workspace">
          <div className="workspace-icon">{user.companyName?.[0] || 'W'}</div>
          <div>
            <b>{user.companyName}</b>
            <small>Workspace</small>
          </div>
          <ChevronDown size={15} />
        </div>

        <div className="nav-label">WORKSPACE</div>
        {nav.map(([label, Icon, key]) => (
          <button
            key={key}
            onClick={() => {
              setPage(key);
              setMobile(false);
              setQuery('');
              setData(null);
            }}
            className={`nav-item ${page === key ? 'active' : ''}`}
          >
            <Icon size={18} />
            <span>{label}</span>
          </button>
        ))}

        <div className="nav-label bottom-label">PREFERENCES</div>
        <button className="nav-item" type="button">
          <Settings size={18} />
          <span>Settings</span>
        </button>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">{user.name?.[0]}</div>
            <div className="profile-info">
              <b>{user.name}</b>
              <small>{user.role}</small>
            </div>
            <button className="icon-btn" onClick={logout} title="Sign out" aria-label="Sign out">
              <LogOut size={17} />
            </button>
          </div>

          <div className="organization-profile" aria-label="Organization profile">
            <div className="organization-avatar">
              <Building2 size={19} />
            </div>
            <div className="organization-info">
              <b title={user.companyName}>{user.companyName || 'Your organization'}</b>
              <small>Organization profile</small>
            </div>
            <span className="organization-status" title="Organization workspace" />
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-btn mobile-menu" onClick={() => setMobile(!mobile)}>
            <Menu />
          </button>
          <div className="crumb">
            Workspace <span>/</span> <b>{title}</b>
          </div>
          <div className="top-actions">
            <select
              aria-label="Display currency"
              title="Choose display currency"
              value={currency}
              onChange={(event) => setCurrency(event.target.value as Currency)}
              style={{
                height: 40,
                padding: '0 12px',
                border: '1px solid #e5e7eb',
                borderRadius: 10,
                background: '#ffffff',
                color: '#344054',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <option value="BDT">৳ TK</option>
              <option value="USD">$ Dollar</option>
            </select>
            <div className="search-global">
              <Search size={16} />
              <input
                placeholder="Search anything..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <kbd>⌘ K</kbd>
            </div>
            <div className="notification-wrap">
              <button
                type="button"
                className="icon-btn notification"
                aria-label="Open stock notifications"
                aria-expanded={notificationsOpen}
                onClick={toggleNotifications}
              >
                <Bell size={18} />
                {notificationItems.length > 0 && (
                  <span className="notification-count">
                    {notificationItems.length > 99 ? '99+' : notificationItems.length}
                  </span>
                )}
              </button>
              {notificationsOpen && (
                <div className="notification-panel" role="dialog" aria-label="Stock notifications">
                  <div className="notification-panel-head">
                    <div>
                      <b>Notifications</b>
                      <small>{notificationItems.length} stock alert{notificationItems.length === 1 ? '' : 's'}</small>
                    </div>
                    <button type="button" className="notification-refresh" onClick={loadNotifications} disabled={notificationLoading}>
                      <RefreshCw size={12} /> {notificationLoading ? 'Loading' : 'Refresh'}
                    </button>
                  </div>
                  {notificationError ? (
                    <div className="notification-empty notification-error">{notificationError}</div>
                  ) : notificationLoading && notificationItems.length === 0 ? (
                    <div className="notification-empty">Checking stock levels...</div>
                  ) : notificationItems.length > 0 ? (
                    <div className="notification-list">
                      {notificationItems.map((product: any) => {
                        const isOut = Number(product.stock || 0) <= 0;
                        return (
                          <div className="notification-item" key={product._id || product.sku || product.name}>
                            <div className={`notification-symbol ${isOut ? 'out' : 'low'}`}>
                              <AlertTriangle size={16} />
                            </div>
                            <div className="notification-copy">
                              <b>{isOut ? 'Out of stock' : 'Low stock'}: {product.name || 'Unnamed product'}</b>
                              <small>{product.sku ? `${product.sku} · ` : ''}{Number(product.stock || 0)} {product.unit || 'pcs'} remaining</small>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="notification-empty">
                      <span className="success-dot" /> No stock alerts. Inventory levels look healthy.
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="top-avatar">{user.name?.[0]}</div>
          </div>
        </header>

        <div className="content">
          <div className="page-head">
            <div>
              <div className="eyebrow">OVERVIEW / {title.toUpperCase()}</div>
              <h1>
                {page === 'dashboard'
                  ? `Good morning, ${user.name.split(' ')[0]} 👋`
                  : title}
              </h1>
              <p className="muted">
                {page === 'dashboard'
                  ? "Here's what's happening with your business today."
                  : `Manage your ${title.toLowerCase()} and keep your operations in sync.`}
              </p>
            </div>
            <div className="head-actions">
              <button className="secondary" onClick={load}>
                <RefreshCw size={15} /> Refresh
              </button>
              {(['products', 'customers', 'suppliers', 'purchases', 'sales', 'stock-movements', 'reports'].includes(page)) && (
                <button className="secondary" onClick={exportCsv}><Download size={15} /> Export CSV</button>
              )}
              {editable && (
                <button
                  className="primary"
                  onClick={() => {
                    setForm({});
                    setModal(true);
                  }}
                >
                  <Plus size={17} /> Add {page.slice(0, -1)}
                </button>
              )}
              {['purchases', 'sales'].includes(page) && (
                <button className="primary" onClick={openTransaction}>
                  <Plus size={17} /> New {page === 'sales' ? 'sale' : 'purchase'}
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="error banner">
              {error}
              <button onClick={() => setError('')}>Dismiss</button>
            </div>
          )}
          {loading && <div className="loading-line" />}

          {page === 'dashboard' && data && (
            <>
              <div className="stat-grid">
                {[
                  ['Total products', data.products, Package, '#eef2ff'],
                  ['Customers', data.customers, Users, '#ecfdf3'],
                  ['Suppliers', data.suppliers, Truck, '#fff7ed'],
                  ['Sales revenue', money(data.revenue), ChartNoAxesCombined, '#fdf2f8']
                ].map(([label, value, Icon, color]: any) => (
                  <div className="stat-card" key={label}>
                    <div className="stat-top">
                      <span>{label}</span>
                      <span className="stat-icon" style={{ background: color }}>
                        <Icon size={18} />
                      </span>
                    </div>
                    <strong>{value}</strong>
                    <div className="stat-foot">
                      <span className="positive">
                        <ArrowUpRight size={14} /> Live data
                      </span>
                      <span>from database</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="dashboard-grid">
                <section className="panel chart-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Business snapshot</h3>
                      <p>Sales and inventory overview</p>
                    </div>
                    <span className="period-pill">All time</span>
                  </div>
                  <div className="chart-empty">
                    <ChartNoAxesCombined size={30} />
                    <b>Sales analytics</b>
                    <span>Monthly performance appears here as sales are recorded.</span>
                  </div>
                </section>

                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h3>Inventory alerts</h3>
                      <p>Products at or below reorder level</p>
                    </div>
                    <span className="count-pill">{data.lowStock?.length || 0}</span>
                  </div>
                  {data.lowStock?.length ? (
                    data.lowStock.map((product: any) => (
                      <div className="alert-row" key={product._id}>
                        <div className="product-mini">{product.name?.[0]}</div>
                        <div className="alert-info">
                          <b>{product.name}</b>
                          <small>{product.sku}</small>
                        </div>
                        <span className="stock-warning">{product.stock} {product.unit || 'pcs'} left</span>
                      </div>
                    ))
                  ) : (
                    <div className="empty-small">
                      <span className="success-dot" /> All stock levels look healthy.
                    </div>
                  )}
                </section>
              </div>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Recent sales</h3>
                    <p>Your latest invoices</p>
                  </div>
                  <button className="text-btn" onClick={() => setPage('sales')}>
                    View all <ArrowUpRight size={14} />
                  </button>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>INVOICE</th>
                        <th>CUSTOMER</th>
                        <th>DATE</th>
                        <th>STATUS</th>
                        <th className="right">AMOUNT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentSales?.length ? (
                        data.recentSales.map((sale: any) => (
                          <tr key={sale._id}>
                            <td className="strong">{sale.invoiceNo}</td>
                            <td>{sale.customerName}</td>
                            <td>{new Date(sale.createdAt).toLocaleDateString()}</td>
                            <td>
                              <span className="status completed">Completed</span>
                            </td>
                            <td className="right strong">{money(sale.total)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="empty-cell">
                            No sales recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {editable && (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h3>{title} directory</h3>
                  <p>{rows.length} records found</p>
                </div>
                <div className="table-search">
                  <Search size={15} />
                  <input
                    placeholder={`Search ${title.toLowerCase()}...`}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {(page === 'products'
                        ? ['NAME', 'SKU', 'CATEGORY', 'COST', 'PRICE', 'STOCK', 'UNIT', 'ACTIONS']
                        : ['NAME', 'EMAIL', 'PHONE', 'ADDRESS', 'ACTIONS']
                      ).map((heading) => (
                        <th key={heading}>{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row._id}>
                        {page === 'products' ? (
                          <>
                            <td className="strong">{row.name}</td>
                            <td>{row.sku}</td>
                            <td>{row.category}</td>
                            <td>{money(row.costPrice)}</td>
                            <td>{money(row.sellingPrice)}</td>
                            <td>
                              <span className={row.stock <= row.reorderLevel ? 'stock-warning' : ''}>
                                {row.stock}
                              </span>
                            </td>
                            <td>{row.unit || 'pcs'}</td>
                          </>
                        ) : (
                          <>
                            <td className="strong">{row.name}</td>
                            <td>{row.email || '—'}</td>
                            <td>{row.phone || '—'}</td>
                            <td>{row.address || '—'}</td>
                          </>
                        )}
                        <td>
                          <div className="row-actions">
                            <button
                              className="icon-btn"
                              onClick={() => {
                                setForm(row);
                                setModal(true);
                              }}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              className="icon-btn danger"
                              onClick={() => remove(row._id)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!rows.length && (
                      <tr>
                        <td colSpan={8} className="empty-cell">
                          No records yet. Add your first {page.slice(0, -1)}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {['purchases', 'sales'].includes(page) && (
            <>
              <section className="transaction-summary">
                <div>
                  <span className="summary-icon">
                    <ReceiptText size={20} />
                  </span>
                  <div>
                    <small>
                      TOTAL {page === 'sales' ? 'INVOICES' : 'PURCHASE ORDERS'}
                    </small>
                    <strong>{rows.length}</strong>
                  </div>
                </div>
                <div>
                  <span className="summary-icon purple">
                    <CircleDollarSign size={20} />
                  </span>
                  <div>
                    <small>TOTAL VALUE</small>
                    <strong>
                      {money(rows.reduce((sum: number, row: any) => sum + (row.total || 0), 0))}
                    </strong>
                  </div>
                </div>
                <div>
                  <span className="summary-icon green">
                    <CalendarDays size={20} />
                  </span>
                  <div>
                    <small>RECENT ACTIVITY</small>
                    <strong>
                      {rows.length ? new Date(rows[0].createdAt).toLocaleDateString() : '—'}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h3>{title} history</h3>
                    <p>Recorded transactions from your workspace</p>
                  </div>
                  <span className="period-pill">{rows.length} records</span>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>REFERENCE</th>
                        <th>{page === 'sales' ? 'CUSTOMER' : 'SUPPLIER'}</th>
                        <th>DATE</th>
                        <th>ITEMS</th>
                        <th className="right">TOTAL</th>
                        <th>STATUS</th>
                        {page === 'sales' && <th>ACTION</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row._id}>
                          <td className="strong">{row.invoiceNo || row.purchaseNo}</td>
                          <td>{row.customerName || row.supplierName}</td>
                          <td>{new Date(row.createdAt).toLocaleDateString()}</td>
                          <td>{row.items?.length || 0} items</td>
                          <td className="right strong">{money(row.total)}</td>
                          <td>
                            <span className="status completed">{row.status || 'Completed'}</span>
                          </td>
                          {page === 'sales' && <td><button type="button" className="icon-btn" title="Print invoice" onClick={() => printInvoice(row)}><Printer size={15}/></button></td>}
                        </tr>
                      ))}
                      {!rows.length && (
                        <tr>
                          <td colSpan={page === 'sales' ? 7 : 6} className="empty-cell">
                            No transactions yet. Select New {page === 'sales' ? 'sale' : 'purchase'} to record your first transaction.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {page === 'stock-movements' && (
            <section className="panel">
              <div className="panel-head">
                <div><h3>Inventory movement history</h3><p>Auditable record of stock increases and deductions</p></div>
                <span className="period-pill">{rows.length} movements</span>
              </div>
              <div className="table-wrap"><table><thead><tr><th>DATE</th><th>PRODUCT</th><th>TYPE</th><th>REFERENCE</th><th className="right">QUANTITY</th></tr></thead>
                <tbody>{rows.map((movement: any) => <tr key={movement._id}>
                  <td>{new Date(movement.createdAt).toLocaleString()}</td>
                  <td className="strong">{movement.productId?.name || 'Product'}</td>
                  <td><span className={`status ${movement.type === 'purchase' ? 'completed' : 'stock-warning'}`}>{movement.type}</span></td>
                  <td>{movement.reference || '—'}</td>
                  <td className="right strong">{movement.quantity > 0 ? '+' : ''}{movement.quantity}</td>
                </tr>)}{!rows.length && <tr><td colSpan={5} className="empty-cell">No stock movements recorded yet.</td></tr>}</tbody>
              </table></div>
            </section>
          )}

          {page === 'reports' && data && (
            <div className="reports-page">
              <section className="reports-hero">
                <div>
                  <span className="reports-kicker">BUSINESS INTELLIGENCE</span>
                  <h2>Your business, in focus.</h2>
                  <p>Live performance insights calculated from your EPR SaaS transactions.</p>
                </div>
                <div className="reports-hero-icon">
                  <ChartNoAxesCombined size={42} />
                </div>
              </section>

              <div className="report-kpis">
                <div className="report-kpi violet">
                  <span className="kpi-icon"><Boxes size={19} /></span>
                  <small>INVENTORY UNITS</small>
                  <strong>{data.stock?.units || 0}</strong>
                  <em>Units currently in stock</em>
                </div>
                <div className="report-kpi blue">
                  <span className="kpi-icon"><CircleDollarSign size={19} /></span>
                  <small>INVENTORY VALUE</small>
                  <strong>{money(data.stock?.inventoryValue || 0)}</strong>
                  <em>At recorded cost price</em>
                </div>
                <div className="report-kpi green">
                  <span className="kpi-icon"><Package size={19} /></span>
                  <small>PRODUCTS TRACKED</small>
                  <strong>{data.stock?.products || 0}</strong>
                  <em>Active inventory records</em>
                </div>
                <div className="report-kpi orange">
                  <span className="kpi-icon"><TrendingUp size={19} /></span>
                  <small>MONTHS WITH SALES</small>
                  <strong>{data.sales?.length || 0}</strong>
                  <em>Monthly sales periods</em>
                </div>
              </div>

              <div className="report-panels">
                <section className="panel report-chart-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Revenue trend</h3>
                      <p>Monthly sales revenue</p>
                    </div>
                    <span className="chart-legend"><i /> Revenue</span>
                  </div>
                  <div className="report-chart">
                    {data.sales?.length ? (
                      <ResponsiveContainer width="100%" height={245}>
                        <AreaChart data={data.sales}>
                          <defs>
                            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#7668ee" stopOpacity={0.28} />
                              <stop offset="95%" stopColor="#7668ee" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                          <XAxis
                            dataKey="_id"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 10, fill: '#98a2b3' }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 10, fill: '#98a2b3' }}
                            tickFormatter={(value) => `${currencySymbol}${Number(value).toLocaleString('en-US')}`}
                          />
                          <Tooltip formatter={(value: any) => money(Number(value))} />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="#7062e8"
                            strokeWidth={3}
                            fill="url(#revenueFill)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="report-empty">
                        <ChartNoAxesCombined size={30} />
                        <b>No revenue data yet</b>
                        <span>Complete your first sale to see the trend.</span>
                      </div>
                    )}
                  </div>
                </section>

                <section className="panel report-chart-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Purchase spend</h3>
                      <p>Monthly supplier purchases</p>
                    </div>
                    <span className="chart-legend orange-legend"><i /> Spend</span>
                  </div>
                  <div className="report-chart">
                    {data.purchases?.length ? (
                      <ResponsiveContainer width="100%" height={245}>
                        <AreaChart data={data.purchases}>
                          <defs>
                            <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.25} />
                              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                          <XAxis
                            dataKey="_id"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 10, fill: '#98a2b3' }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 10, fill: '#98a2b3' }}
                            tickFormatter={(value) => `${currencySymbol}${Number(value).toLocaleString('en-US')}`}
                          />
                          <Tooltip formatter={(value: any) => money(Number(value))} />
                          <Area
                            type="monotone"
                            dataKey="spend"
                            stroke="#f0a329"
                            strokeWidth={3}
                            fill="url(#spendFill)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="report-empty">
                        <ShoppingCart size={30} />
                        <b>No purchase data yet</b>
                        <span>Record a purchase to see supplier spend.</span>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              <div className="report-panels lower">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h3>Top selling products</h3>
                      <p>Best performers by sales revenue</p>
                    </div>
                    <span className="period-pill">Top 10</span>
                  </div>

                  {data.topProducts?.length ? (
                    data.topProducts.map((product: any, index: number) => (
                      <div className="rank-row" key={product._id}>
                        <span className="rank-number">{String(index + 1).padStart(2, '0')}</span>
                        <div className="rank-main">
                          <div className="rank-label">
                            <b>{product.name}</b>
                            <span>{money(product.revenue)}</span>
                          </div>
                          <div className="rank-track">
                            <i
                              style={{
                                width: `${Math.max(
                                  5,
                                  (product.revenue / (data.topProducts[0]?.revenue || 1)) * 100
                                )}%`
                              }}
                            />
                          </div>
                          <small>{product.quantity} units sold</small>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="report-empty compact">
                      <Package size={26} />
                      <b>No product sales yet</b>
                      <span>Sales performance will appear here.</span>
                    </div>
                  )}
                </section>

                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h3>Inventory health</h3>
                      <p>Stock valuation and coverage</p>
                    </div>
                    <span className="period-pill">Live</span>
                  </div>
                  <div className="inventory-highlight">
                    <span>Current inventory value</span>
                    <strong>{money(data.stock?.inventoryValue || 0)}</strong>
                    <small>Calculated using stock × cost price</small>
                  </div>
                  <div className="inventory-stats">
                    <div>
                      <span>Total units</span>
                      <b>{data.stock?.units || 0}</b>
                    </div>
                    <div>
                      <span>Product records</span>
                      <b>{data.stock?.products || 0}</b>
                    </div>
                  </div>
                  <button className="report-link" onClick={() => setPage('products')}>
                    Review product inventory <ArrowUpRight size={15} />
                  </button>
                </section>
              </div>
            </div>
          )}

          {page === 'reports' && !data && !loading && (
            <section className="panel report-load-state">
              <div className="report-empty">
                <ChartNoAxesCombined size={34} />
                <b>Reports could not be loaded</b>
                <span>Check that the backend is running and your session is valid, then try again.</span>
                <button className="primary" onClick={load}>
                  <RefreshCw size={14} /> Retry reports
                </button>
              </div>
            </section>
          )}

          {page === 'reports' && loading && !data && (
            <section className="report-skeleton">
              <div /><div /><div /><div />
            </section>
          )}
        </div>
      </main>

      {txOpen && (
        <div className="modal-backdrop" onClick={() => setTxOpen(false)}>
          <form
            className="modal transaction-modal"
            onSubmit={saveTransaction}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">{page === 'sales' ? 'SALES' : 'PURCHASES'} / NEW ENTRY</span>
                <h2>{page === 'sales' ? 'Create sales invoice' : 'Create purchase order'}</h2>
                <p>Choose a party and add products. Stock will update automatically.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setTxOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="transaction-form-grid">
              <label>
                {page === 'sales' ? 'Customer' : 'Supplier'}
                <select
                  required={page === 'purchases'}
                  value={txForm.partyId}
                  onChange={(event) => setTxForm({ ...txForm, partyId: event.target.value })}
                >
                  <option value="">
                    {page === 'sales' ? 'Walk-in customer' : 'Select supplier'}
                  </option>
                  {txParties.map((party: any) => (
                    <option key={party._id} value={party._id}>{party.name}</option>
                  ))}
                </select>
              </label>
              <label>
                Notes (optional)
                <input
                  value={txForm.notes}
                  onChange={(event) => setTxForm({ ...txForm, notes: event.target.value })}
                  placeholder="Reference or notes"
                />
              </label>
            </div>

            <div className="transaction-items-head">
              <div>
                <b>Line items</b>
                <small>{txForm.items.length} product{txForm.items.length === 1 ? '' : 's'}</small>
              </div>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  setTxForm({
                    ...txForm,
                    items: [...txForm.items, { productId: '', quantity: 1, unitPrice: 0 }]
                  })
                }
              >
                <Plus size={14} /> Add item
              </button>
            </div>

            <div className="transaction-lines">
              {txForm.items.map((item: any, index: number) => (
                <div className="transaction-line" key={index}>
                  <label className="line-product">
                    Product
                    <select
                      required
                      value={item.productId}
                      onChange={(event) => {
                        const selected = txCatalog.find(
                          (product: any) => product._id === event.target.value
                        );
                        setTxForm((previous: any) => ({
                          ...previous,
                          items: previous.items.map((line: any, lineIndex: number) =>
                            lineIndex === index
                              ? {
                                  ...line,
                                  productId: event.target.value,
                                  unitPrice: selected
                                    ? page === 'sales'
                                      ? selected.sellingPrice
                                      : selected.costPrice
                                    : 0
                                }
                              : line
                          )
                        }));
                      }}
                    >
                      <option value="">Select product</option>
                      {txCatalog.map((product: any) => (
                        <option key={product._id} value={product._id}>
                          {product.name} · Stock {product.stock} {product.unit || 'pcs'}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Qty
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="any"
                      value={item.quantity}
                      onChange={(event) =>
                        updateTxItem(index, 'quantity', Number(event.target.value))
                      }
                    />
                  </label>

                  <label>
                    Unit price
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(event) =>
                        updateTxItem(index, 'unitPrice', Number(event.target.value))
                      }
                    />
                  </label>

                  <div className="line-total">
                    <small>LINE TOTAL</small>
                    <b>{money(Number(item.quantity || 0) * Number(item.unitPrice || 0))}</b>
                  </div>

                  <button
                    type="button"
                    className="icon-btn danger"
                    disabled={txForm.items.length === 1}
                    onClick={() =>
                      setTxForm((previous: any) => ({
                        ...previous,
                        items: previous.items.filter((_: any, itemIndex: number) => itemIndex !== index)
                      }))
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            {page === 'sales' && (
              <div className="transaction-adjustments">
                <label>
                  Discount
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={txForm.discount}
                    onChange={(event) =>
                      setTxForm({ ...txForm, discount: Number(event.target.value) })
                    }
                  />
                </label>
                <label>
                  Tax
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={txForm.tax}
                    onChange={(event) => setTxForm({ ...txForm, tax: Number(event.target.value) })}
                  />
                </label>
                <label>
                  Paid amount
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={txForm.paid}
                    onChange={(event) => setTxForm({ ...txForm, paid: Number(event.target.value) })}
                  />
                </label>
              </div>
            )}

            <div className="transaction-total">
              <span>Estimated total</span>
              <strong>{money(transactionTotal)}</strong>
            </div>

            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setTxOpen(false)}>
                Cancel
              </button>
              <button className="primary" disabled={txSaving}>
                {txSaving
                  ? 'Saving transaction…'
                  : page === 'sales'
                    ? 'Create sale & deduct stock'
                    : 'Record purchase & update stock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(false)}>
          <form className="modal" onSubmit={save} onClick={(event) => event.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2>{form._id ? 'Edit' : 'Add'} {page.slice(0, -1)}</h2>
                <p>Enter the record details below.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-grid">
              {(page === 'products'
                ? [
                    ['name', 'Product name'],
                    ['sku', 'SKU'],
                    ['category', 'Category'],
                    ['costPrice', 'Cost price'],
                    ['sellingPrice', 'Selling price'],
                    ['stock', 'Opening stock'],
                    ['reorderLevel', 'Reorder level'],
                    ['unit', 'Unit']
                  ]
                : [
                    ['name', 'Name'],
                    ['email', 'Email'],
                    ['phone', 'Phone'],
                    ['address', 'Address'],
                    ['taxId', 'Tax ID']
                  ]
              ).map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    required={['name', 'sku'].includes(key)}
                    type={['costPrice', 'sellingPrice', 'stock', 'reorderLevel'].includes(key) ? 'number' : 'text'}
                    min="0"
                    step="any"
                    value={form[key] ?? ''}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        [key]: ['costPrice', 'sellingPrice', 'stock', 'reorderLevel'].includes(key)
                          ? Number(event.target.value)
                          : event.target.value
                      })
                    }
                  />
                </label>
              ))}
            </div>

            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setModal(false)}>
                Cancel
              </button>
              <button className="primary">Save record</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}