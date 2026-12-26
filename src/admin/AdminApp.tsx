import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Film,
  Instagram,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { videoMemories } from '../data/videoMemories';
import { getBrowserSupabase } from '../lib/supabaseClient';
import { AdminLogin } from './AdminLogin';
import type {
  DashboardResponse,
  SettingsResponse,
  VideoAnalyticsResponse,
  VisitorDetailResponse,
  VisitorRow,
} from './types';

type AdminTab = 'overview' | 'visitors' | 'videos' | 'reports' | 'settings';

const VIDEO_TITLE_MAP = new Map(
  videoMemories.map((v) => [v.id, `${v.memoryNumber} · ${v.title}`])
);

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '0s';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.round(sec % 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function downloadCsv(filename: string, rows: Record<string, string | number | null>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (v: string | number | null) => {
    const str = v === null || v === undefined ? '' : String(v);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminApp() {
  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [authChecking, setAuthChecking] = useState(true);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');

  // Data states
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [visitors, setVisitors] = useState<VisitorRow[]>([]);
  const [selectedVisitor, setSelectedVisitor] = useState<VisitorDetailResponse | null>(null);
  const [videoAnalytics, setVideoAnalytics] = useState<VideoAnalyticsResponse | null>(null);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [settingsData, setSettingsData] = useState<SettingsResponse | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'identified' | 'anonymous'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'returning'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'visits' | 'engagement'>('recent');

  // UI feedback
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Restore active Supabase Auth session on mount
  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) {
      setAuthChecking(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setToken(data.session.access_token);
        setAdminEmail(data.session.user?.email || '');
      }
      setAuthChecking(false);
    });
  }, []);

  const authFetch = useCallback(
    async <T,>(url: string, init?: RequestInit): Promise<T | null> => {
      if (!token) return null;
      setApiError(null);
      const res = await fetch(url, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(init?.headers || {}),
        },
      });
      if (res.status === 401) {
        setToken(null);
        setApiError('Session expired or unauthorized admin account.');
        return null;
      }
      const data = await res.json();
      if (!res.ok) {
        setApiError(data?.error || 'Request failed');
        return null;
      }
      return data as T;
    },
    [token]
  );

  const loadCurrentTab = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      if (activeTab === 'overview' || activeTab === 'reports') {
        const d = await authFetch<DashboardResponse>(
          `/api/admin/dashboard?range=${dateRange}`
        );
        if (d) setDashboard(d);
      }
      if (activeTab === 'visitors' || activeTab === 'reports') {
        const qs = new URLSearchParams({
          search,
          type: typeFilter,
          status: statusFilter,
          sort: sortBy,
        });
        const v = await authFetch<{ visitors: VisitorRow[] }>(
          `/api/admin/visitors?${qs.toString()}`
        );
        if (v) setVisitors(v.visitors);
      }
      if (activeTab === 'videos' || activeTab === 'reports') {
        const va = await authFetch<VideoAnalyticsResponse>('/api/admin/videos');
        if (va) setVideoAnalytics(va);
      }
      if (activeTab === 'settings') {
        const st = await authFetch<SettingsResponse>('/api/admin/settings');
        if (st) setSettingsData(st);
      }
    } finally {
      setLoading(false);
    }
  }, [activeTab, authFetch, dateRange, search, sortBy, statusFilter, token, typeFilter]);

  useEffect(() => {
    loadCurrentTab();
  }, [loadCurrentTab]);

  const handleOpenVisitorDetail = async (id: string) => {
    const detail = await authFetch<VisitorDetailResponse>(
      `/api/admin/visitors/${encodeURIComponent(id)}`
    );
    if (detail) setSelectedVisitor(detail);
  };

  const handleDeleteVisitor = async (id: string) => {
    if (!window.confirm('Permanently delete this visitor and all associated analytics data?')) {
      return;
    }
    const res = await authFetch<{ ok: boolean }>(
      `/api/admin/visitors/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (res?.ok) {
      setSelectedVisitor(null);
      setVisitors((prev) => prev.filter((v) => v.id !== id));
    }
  };

  const handleSaveSettings = async () => {
    if (!settingsData) return;
    setSettingsSaved(false);
    const res = await authFetch<{ ok: boolean }>('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify(settingsData.settings),
    });
    if (res?.ok) {
      setSettingsSaved(true);
      window.setTimeout(() => setSettingsSaved(false), 3000);
    }
  };

  const handleClearTestAnalytics = async () => {
    if (
      !window.confirm(
        'Are you sure you want to delete ALL visitor and video analytics records? This cannot be undone.'
      )
    ) {
      return;
    }
    const res = await authFetch<{ ok: boolean }>(
      '/api/admin/settings?action=clear_analytics',
      { method: 'DELETE' }
    );
    if (res?.ok) {
      loadCurrentTab();
    }
  };

  const handleSignOut = async () => {
    const supabase = getBrowserSupabase();
    await supabase?.auth.signOut();
    setToken(null);
    setAdminEmail('');
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF6F4] text-sm text-[#713D4C]">
        Verifying admin session...
      </div>
    );
  }

  if (!token) {
    return (
      <AdminLogin
        onSuccess={(accessToken, email) => {
          setToken(accessToken);
          setAdminEmail(email);
        }}
      />
    );
  }

  const bgMain = darkMode ? 'bg-[#171114] text-[#F5ECEF]' : 'bg-[#FAF6F4] text-[#2E2025]';
  const bgCard = darkMode
    ? 'bg-[#22191D] border-[#3B2A32]'
    : 'bg-white border-[#E8D6C4]/80';
  const bgSidebar = darkMode
    ? 'bg-[#1C1418] border-[#33232B]'
    : 'bg-white border-[#E8D6C4]/80';
  const textMuted = darkMode ? 'text-[#B9A4AC]' : 'text-[#6E565E]';

  const navItems: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'visitors', label: 'Visitors', icon: Users },
    { id: 'videos', label: 'Video Analytics', icon: Film },
    { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const selectedVideoDetail =
    videoAnalytics?.videos.find((v) => v.video_id === selectedVideoId) ?? null;

  return (
    <div className={`min-h-screen flex ${bgMain} transition-colors duration-200`}>
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r ${bgSidebar} transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-inherit px-6 py-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#713D4C]">
              One Year With Nazzy
            </p>
            <h1 className="font-serif text-xl font-medium">Admin Analytics</h1>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-black/5"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#713D4C] text-[#FFF9F5] font-medium'
                    : `${textMuted} hover:bg-[#713D4C]/10`
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-inherit p-4 space-y-2">
          <p className={`truncate text-xs px-2 ${textMuted}`}>{adminEmail}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-inherit px-3 py-2 text-xs hover:bg-[#713D4C]/10 cursor-pointer`}
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-inherit px-3 py-2 text-xs text-rose-600 hover:bg-rose-500/10 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header
          className={`sticky top-0 z-30 flex items-center justify-between border-b px-5 py-4 backdrop-blur-md ${bgSidebar}`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden rounded-lg p-2 hover:bg-black/5"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="font-serif text-2xl font-light capitalize">
              {activeTab === 'videos' ? 'Video Analytics' : activeTab}
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            {activeTab === 'overview' && (
              <div className="flex rounded-lg border border-inherit p-0.5 text-xs">
                {(['7d', '30d', '90d', 'all'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setDateRange(r)}
                    className={`rounded-md px-2.5 py-1 uppercase cursor-pointer ${
                      dateRange === r
                        ? 'bg-[#713D4C] text-[#FFF9F5]'
                        : textMuted
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={loadCurrentTab}
              disabled={loading}
              aria-label="Refresh analytics"
              className="inline-flex items-center gap-1.5 rounded-lg border border-inherit px-3 py-1.5 text-xs hover:bg-[#713D4C]/10 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {apiError && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {apiError}
            </div>
          )}

          {/* ===================== OVERVIEW TAB ===================== */}
          {activeTab === 'overview' && dashboard && (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  { label: 'Total Visits', val: dashboard.kpis.totalVisitors, icon: Activity },
                  { label: 'Unique Visitors', val: dashboard.kpis.uniqueVisitors, icon: Users },
                  { label: 'Returning Visitors', val: dashboard.kpis.returningVisitors, icon: RefreshCw },
                  { label: 'Instagram Identified', val: dashboard.kpis.identifiedVisitors, icon: Instagram },
                  { label: 'Anonymous Visitors', val: dashboard.kpis.anonymousVisitors, icon: Users },
                  { label: 'Total Sessions', val: dashboard.kpis.totalSessions, icon: BarChart3 },
                  { label: 'Total Video Plays', val: dashboard.kpis.totalVideoPlays, icon: Film },
                  {
                    label: 'Avg Session Duration',
                    val: formatDuration(dashboard.kpis.avgSessionDuration),
                    icon: Clock,
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.label}
                      className={`rounded-2xl border p-5 ${bgCard}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs ${textMuted}`}>{kpi.label}</span>
                        <Icon className="h-4 w-4 text-[#713D4C]" />
                      </div>
                      <p className="mt-3 font-serif text-3xl font-light tabular-nums">
                        {kpi.val}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Daily Visitors Bar Chart */}
                <div className={`rounded-2xl border p-6 lg:col-span-2 ${bgCard}`}>
                  <h3 className="font-serif text-xl font-light">Daily Visitors</h3>
                  <p className={`text-xs mt-0.5 ${textMuted}`}>
                    Unique browser visitors per day
                  </p>
                  {dashboard.charts.dailyVisitors.length === 0 ? (
                    <p className={`py-14 text-center text-sm ${textMuted}`}>
                      No visitor sessions recorded in this date range yet.
                    </p>
                  ) : (
                    <div className="mt-6 flex h-48 items-end gap-2 overflow-x-auto pb-2">
                      {(() => {
                        const max = Math.max(
                          1,
                          ...dashboard.charts.dailyVisitors.map((d) => d.visitors)
                        );
                        return dashboard.charts.dailyVisitors.map((d) => (
                          <div
                            key={d.date}
                            className="flex min-w-[26px] flex-1 flex-col items-center gap-1.5"
                          >
                            <span className="text-[10px] tabular-nums opacity-75">
                              {d.visitors}
                            </span>
                            <div
                              className="w-full max-w-[34px] rounded-t-md bg-gradient-to-t from-[#713D4C] to-[#D9AEB5] transition-all"
                              style={{
                                height: `${Math.max(8, (d.visitors / max) * 140)}px`,
                              }}
                              title={`${d.date}: ${d.visitors} visitors`}
                            />
                            <span className={`text-[9px] ${textMuted}`}>
                              {d.date.slice(5)}
                            </span>
                          </div>
                        ));
                      })()}
                    </div>
                  )}
                </div>

                {/* Split Breakdowns */}
                <div className={`rounded-2xl border p-6 space-y-6 ${bgCard}`}>
                  <div>
                    <h3 className="font-serif text-xl font-light">
                      Visitor Breakdown
                    </h3>
                    <p className={`text-xs mt-0.5 ${textMuted}`}>
                      Identified vs Anonymous · Returning vs New
                    </p>
                  </div>

                  {[
                    {
                      title: 'Instagram Identified',
                      leftLabel: 'Identified',
                      leftVal: dashboard.kpis.identifiedVisitors,
                      rightLabel: 'Anonymous',
                      rightVal: dashboard.kpis.anonymousVisitors,
                    },
                    {
                      title: 'Returning vs New',
                      leftLabel: 'Returning',
                      leftVal: dashboard.kpis.returningVisitors,
                      rightLabel: 'New',
                      rightVal: dashboard.kpis.newVisitors,
                    },
                  ].map((split) => {
                    const total = Math.max(1, split.leftVal + split.rightVal);
                    const pct = Math.round((split.leftVal / total) * 100);
                    return (
                      <div key={split.title} className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span>
                            {split.leftLabel}: <strong>{split.leftVal}</strong> ({pct}%)
                          </span>
                          <span className={textMuted}>
                            {split.rightLabel}: {split.rightVal}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E8D6C4]/45">
                          <div
                            className="h-full rounded-full bg-[#713D4C]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  <div className="border-t border-inherit pt-4">
                    <p className={`text-xs ${textMuted}`}>Total Video Watch Time</p>
                    <p className="mt-1 font-serif text-2xl">
                      {formatDuration(dashboard.kpis.totalWatchSeconds)}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ===================== VISITORS TAB ===================== */}
          {activeTab === 'visitors' && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className={`flex flex-wrap items-center gap-3 rounded-2xl border p-4 ${bgCard}`}>
                <div className="relative flex-1 min-w-[200px]">
                  <Search className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${textMuted}`} />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search @username or visitor ID..."
                    className="w-full rounded-lg border border-inherit bg-transparent py-2 pl-9 pr-3 text-sm outline-none focus:border-[#713D4C]"
                  />
                </div>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                  className="rounded-lg border border-inherit bg-transparent px-3 py-2 text-xs"
                >
                  <option value="all">All Types</option>
                  <option value="identified">Identified (IG)</option>
                  <option value="anonymous">Anonymous</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  className="rounded-lg border border-inherit bg-transparent px-3 py-2 text-xs"
                >
                  <option value="all">New & Returning</option>
                  <option value="new">New Only</option>
                  <option value="returning">Returning Only</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="rounded-lg border border-inherit bg-transparent px-3 py-2 text-xs"
                >
                  <option value="recent">Sort: Recent Activity</option>
                  <option value="visits">Sort: Total Visits</option>
                  <option value="engagement">Sort: Video Engagement</option>
                </select>

                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'anniversary-visitors.csv',
                      visitors.map((v) => ({
                        visitor: v.instagram_username
                          ? `@${v.instagram_username}`
                          : `Anonymous (${v.visitor_uuid})`,
                        type: v.identification_status,
                        first_visit: v.first_visit_at,
                        last_visit: v.last_visit_at,
                        total_visits: v.total_visits,
                        sessions: v.sessions_count,
                        video_plays: v.video_plays,
                        watch_time_seconds: v.watch_time_seconds,
                        status: v.visitor_status,
                      }))
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#713D4C] px-3.5 py-2 text-xs text-[#FFF9F5] hover:bg-[#572D3B] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              {/* Visitors Table */}
              <div className={`overflow-x-auto rounded-2xl border ${bgCard}`}>
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-inherit text-[11px] uppercase tracking-wider opacity-70">
                    <tr>
                      <th className="px-4 py-3.5">Visitor</th>
                      <th className="px-4 py-3.5">Type</th>
                      <th className="px-4 py-3.5">First Visit</th>
                      <th className="px-4 py-3.5">Last Visit</th>
                      <th className="px-4 py-3.5">Visits</th>
                      <th className="px-4 py-3.5">Sessions</th>
                      <th className="px-4 py-3.5">Video Plays</th>
                      <th className="px-4 py-3.5">Watch Time</th>
                      <th className="px-4 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-inherit">
                    {visitors.length === 0 ? (
                      <tr>
                        <td colSpan={9} className={`px-4 py-12 text-center text-sm ${textMuted}`}>
                          No visitors match your filters yet.
                        </td>
                      </tr>
                    ) : (
                      visitors.map((v) => (
                        <tr
                          key={v.id}
                          onClick={() => handleOpenVisitorDetail(v.id)}
                          className="hover:bg-[#713D4C]/5 cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3.5 font-medium">
                            {v.instagram_username ? (
                              <span className="text-[#713D4C]">@{v.instagram_username}</span>
                            ) : (
                              <span className={textMuted}>
                                Anonymous ({v.visitor_uuid.slice(0, 8)})
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] ${
                                v.identification_status === 'identified'
                                  ? 'bg-[#713D4C]/15 text-[#713D4C]'
                                  : 'bg-black/5 opacity-75'
                              }`}
                            >
                              {v.identification_status === 'identified'
                                ? 'Identified'
                                : 'Anonymous'}
                            </span>
                          </td>
                          <td className={`px-4 py-3.5 text-xs ${textMuted}`}>
                            {formatDate(v.first_visit_at)}
                          </td>
                          <td className={`px-4 py-3.5 text-xs ${textMuted}`}>
                            {formatDate(v.last_visit_at)}
                          </td>
                          <td className="px-4 py-3.5 tabular-nums">{v.total_visits}</td>
                          <td className="px-4 py-3.5 tabular-nums">{v.sessions_count}</td>
                          <td className="px-4 py-3.5 tabular-nums">{v.video_plays}</td>
                          <td className="px-4 py-3.5 tabular-nums">
                            {formatDuration(v.watch_time_seconds)}
                          </td>
                          <td className="px-4 py-3.5 capitalize text-xs">{v.visitor_status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Visitor Detail Modal / Drawer */}
              {selectedVisitor && (
                <div
                  onClick={() => setSelectedVisitor(null)}
                  className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`h-full w-full max-w-lg overflow-y-auto border-l p-6 space-y-6 ${bgSidebar}`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.25em] text-[#713D4C]">
                          Visitor Profile
                        </p>
                        <h3 className="mt-1 font-serif text-2xl">
                          {selectedVisitor.visitor.instagram_username
                            ? `@${selectedVisitor.visitor.instagram_username}`
                            : `Anonymous (${selectedVisitor.visitor.visitor_uuid.slice(0, 8)})`}
                        </h3>
                        <p className={`text-xs mt-1 ${textMuted}`}>
                          ID: {selectedVisitor.visitor.visitor_uuid}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedVisitor(null)}
                        className="rounded-lg p-1.5 hover:bg-black/5 cursor-pointer"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className={`rounded-xl border p-3.5 ${bgCard}`}>
                        <span className={textMuted}>Consent</span>
                        <p className="mt-1 font-medium capitalize">
                          {selectedVisitor.visitor.consent_choice}
                        </p>
                      </div>
                      <div className={`rounded-xl border p-3.5 ${bgCard}`}>
                        <span className={textMuted}>Total Visits / Sessions</span>
                        <p className="mt-1 font-medium">
                          {selectedVisitor.visitor.total_visits} /{' '}
                          {selectedVisitor.summary.totalSessions}
                        </p>
                      </div>
                      <div className={`rounded-xl border p-3.5 ${bgCard}`}>
                        <span className={textMuted}>Avg Session</span>
                        <p className="mt-1 font-medium">
                          {formatDuration(selectedVisitor.summary.avgSessionDuration)}
                        </p>
                      </div>
                      <div className={`rounded-xl border p-3.5 ${bgCard}`}>
                        <span className={textMuted}>Total Watch Time</span>
                        <p className="mt-1 font-medium">
                          {formatDuration(selectedVisitor.summary.totalWatchSeconds)}
                        </p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider mb-2.5">
                        Videos Watched ({selectedVisitor.videosWatched.length})
                      </h4>
                      <div className="space-y-2">
                        {selectedVisitor.videosWatched.length === 0 ? (
                          <p className={`text-xs ${textMuted}`}>No videos watched yet.</p>
                        ) : (
                          selectedVisitor.videosWatched.map((vw) => (
                            <div
                              key={vw.video_id}
                              className={`flex items-center justify-between rounded-xl border p-3 text-xs ${bgCard}`}
                            >
                              <div>
                                <p className="font-medium">
                                  {VIDEO_TITLE_MAP.get(vw.video_id) || vw.video_id}
                                </p>
                                <p className={textMuted}>
                                  {vw.plays} plays · {vw.replays} replays ·{' '}
                                  {formatDuration(vw.watchSeconds)}
                                </p>
                              </div>
                              <span className="font-medium text-[#713D4C]">
                                {vw.completionPercentage}%
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider mb-2.5">
                        Recent Activity
                      </h4>
                      <div className="space-y-2">
                        {selectedVisitor.recentEvents.slice(0, 12).map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between border-b border-inherit pb-2 text-xs"
                          >
                            <span>
                              {ev.event_type}
                              {ev.event_metadata?.section
                                ? ` · ${String(ev.event_metadata.section)}`
                                : ''}
                            </span>
                            <span className={textMuted}>{formatDate(ev.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-inherit">
                      <button
                        type="button"
                        onClick={() => handleDeleteVisitor(selectedVisitor.visitor.id)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete Visitor & Personal Data</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===================== VIDEO ANALYTICS TAB ===================== */}
          {activeTab === 'videos' && videoAnalytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  { label: 'Total Video Plays', val: videoAnalytics.summary.totalPlays },
                  { label: 'Unique Viewers', val: videoAnalytics.summary.uniqueViewers },
                  { label: 'Avg Completion', val: `${videoAnalytics.summary.avgCompletionRate}%` },
                  {
                    label: 'Total Watch Time',
                    val: formatDuration(videoAnalytics.summary.totalWatchSeconds),
                  },
                  {
                    label: 'Most Watched',
                    val: videoAnalytics.summary.mostWatched
                      ? VIDEO_TITLE_MAP.get(videoAnalytics.summary.mostWatched) ||
                        videoAnalytics.summary.mostWatched
                      : '—',
                  },
                  {
                    label: 'Most Replayed',
                    val: videoAnalytics.summary.mostReplayed
                      ? VIDEO_TITLE_MAP.get(videoAnalytics.summary.mostReplayed) ||
                        videoAnalytics.summary.mostReplayed
                      : '—',
                  },
                  { label: 'Completed Plays', val: videoAnalytics.summary.completedPlays },
                  { label: 'Abandoned Plays', val: videoAnalytics.summary.abandonedPlays },
                ].map((c) => (
                  <div key={c.label} className={`rounded-2xl border p-4 ${bgCard}`}>
                    <p className={`text-xs ${textMuted}`}>{c.label}</p>
                    <p className="mt-2 font-serif text-2xl truncate">{c.val}</p>
                  </div>
                ))}
              </div>

              <div className={`overflow-x-auto rounded-2xl border ${bgCard}`}>
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-inherit text-[11px] uppercase tracking-wider opacity-70">
                    <tr>
                      <th className="px-4 py-3.5">Video</th>
                      <th className="px-4 py-3.5">Plays</th>
                      <th className="px-4 py-3.5">Replays</th>
                      <th className="px-4 py-3.5">Unique Viewers</th>
                      <th className="px-4 py-3.5">Watch Time</th>
                      <th className="px-4 py-3.5">Avg Completion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-inherit">
                    {videoAnalytics.videos.length === 0 ? (
                      <tr>
                        <td colSpan={6} className={`px-4 py-12 text-center text-sm ${textMuted}`}>
                          No video playback events recorded yet.
                        </td>
                      </tr>
                    ) : (
                      videoAnalytics.videos.map((v) => (
                        <tr
                          key={v.video_id}
                          onClick={() => setSelectedVideoId(v.video_id)}
                          className="hover:bg-[#713D4C]/5 cursor-pointer"
                        >
                          <td className="px-4 py-3.5 font-medium">
                            {VIDEO_TITLE_MAP.get(v.video_id) || v.video_id}
                          </td>
                          <td className="px-4 py-3.5 tabular-nums">{v.plays}</td>
                          <td className="px-4 py-3.5 tabular-nums">{v.replays}</td>
                          <td className="px-4 py-3.5 tabular-nums">{v.uniqueViewers}</td>
                          <td className="px-4 py-3.5 tabular-nums">
                            {formatDuration(v.totalWatchSeconds)}
                          </td>
                          <td className="px-4 py-3.5 tabular-nums font-medium text-[#713D4C]">
                            {v.avgCompletion}%
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {selectedVideoDetail && (
                <div className={`rounded-2xl border p-6 space-y-4 ${bgCard}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.25em] text-[#713D4C]">
                        Viewer Breakdown
                      </p>
                      <h3 className="font-serif text-2xl">
                        {VIDEO_TITLE_MAP.get(selectedVideoDetail.video_id) ||
                          selectedVideoDetail.video_id}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedVideoId(null)}
                      className="rounded-lg p-1.5 hover:bg-black/5 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {selectedVideoDetail.viewers.map((vw) => (
                      <div
                        key={vw.visitorId}
                        className="flex flex-wrap items-center justify-between gap-2 border-b border-inherit pb-2.5 text-xs"
                      >
                        <span className={vw.isIdentified ? 'font-medium text-[#713D4C]' : textMuted}>
                          {vw.label}
                        </span>
                        <span>
                          {vw.plays} plays · {formatDuration(vw.watchSeconds)} ·{' '}
                          <strong>{vw.maxCompletion}%</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===================== REPORTS TAB ===================== */}
          {activeTab === 'reports' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className={`rounded-2xl border p-6 space-y-3 ${bgCard}`}>
                <h3 className="font-serif text-2xl font-light">Visitors CSV Report</h3>
                <p className={`text-xs leading-relaxed ${textMuted}`}>
                  Export all identified and anonymous visitor records, visit counts, session
                  totals, and watch times.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'anniversary-visitors-report.csv',
                      visitors.map((v) => ({
                        visitor: v.instagram_username
                          ? `@${v.instagram_username}`
                          : `Anonymous (${v.visitor_uuid})`,
                        type: v.identification_status,
                        first_visit: v.first_visit_at,
                        last_visit: v.last_visit_at,
                        total_visits: v.total_visits,
                        sessions: v.sessions_count,
                        video_plays: v.video_plays,
                        watch_time_seconds: v.watch_time_seconds,
                      }))
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[#713D4C] px-4 py-2.5 text-xs text-[#FFF9F5] hover:bg-[#572D3B] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Visitors CSV</span>
                </button>
              </div>

              <div className={`rounded-2xl border p-6 space-y-3 ${bgCard}`}>
                <h3 className="font-serif text-2xl font-light">Video Performance CSV</h3>
                <p className={`text-xs leading-relaxed ${textMuted}`}>
                  Export per-video plays, replays, unique viewers, total watch time, and average
                  completion percentages.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'anniversary-video-analytics.csv',
                      (videoAnalytics?.videos || []).map((v) => ({
                        video: VIDEO_TITLE_MAP.get(v.video_id) || v.video_id,
                        plays: v.plays,
                        replays: v.replays,
                        unique_viewers: v.uniqueViewers,
                        completed_plays: v.completedPlays,
                        abandoned_plays: v.abandonedPlays,
                        total_watch_seconds: v.totalWatchSeconds,
                        avg_completion_pct: v.avgCompletion,
                      }))
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[#713D4C] px-4 py-2.5 text-xs text-[#FFF9F5] hover:bg-[#572D3B] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Videos CSV</span>
                </button>
              </div>
            </div>
          )}

          {/* ===================== SETTINGS TAB ===================== */}
          {activeTab === 'settings' && settingsData && (
            <div className="space-y-6">
              {/* Integration Status */}
              <div className={`rounded-2xl border p-6 space-y-4 ${bgCard}`}>
                <h3 className="font-serif text-2xl font-light">
                  Instagram & Backend Integration Status
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                  {[
                    {
                      label: 'Supabase Database',
                      ok: settingsData.integrationStatus.supabaseConnected,
                    },
                    {
                      label: 'Meta App Credentials',
                      ok: settingsData.integrationStatus.metaAppConfigured,
                    },
                    {
                      label: 'OAuth Redirect URI',
                      ok: settingsData.integrationStatus.oauthRedirectConfigured,
                    },
                    {
                      label: 'Token AES-256 Encryption',
                      ok: settingsData.integrationStatus.tokenEncryptionConfigured,
                    },
                  ].map((st) => (
                    <div
                      key={st.label}
                      className="flex items-center justify-between rounded-xl border border-inherit px-3.5 py-3"
                    >
                      <span>{st.label}</span>
                      <span
                        className={`font-medium ${
                          st.ok ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      >
                        {st.ok ? 'Active' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
                <p className={`text-xs ${textMuted}`}>
                  Active connected Instagram accounts:{' '}
                  <strong>{settingsData.integrationStatus.activeInstagramConnections}</strong>
                </p>
              </div>

              {/* Configurable Visitor & Analytics Settings */}
              <div className={`rounded-2xl border p-6 space-y-5 ${bgCard}`}>
                <h3 className="font-serif text-2xl font-light">
                  Consent & Analytics Settings
                </h3>

                <label className="flex items-center justify-between gap-4 text-sm">
                  <span>Enable Instagram Consent Prompt</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settingsData.settings.consent_enabled ?? true)}
                    onChange={(e) =>
                      setSettingsData({
                        ...settingsData,
                        settings: {
                          ...settingsData.settings,
                          consent_enabled: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 accent-[#713D4C]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 text-sm">
                  <span>Enable Video Engagement Tracking</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settingsData.settings.video_tracking_enabled ?? true)}
                    onChange={(e) =>
                      setSettingsData({
                        ...settingsData,
                        settings: {
                          ...settingsData.settings,
                          video_tracking_enabled: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 accent-[#713D4C]"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs uppercase tracking-wider opacity-75 mb-1.5">
                      Session Inactivity Timeout (minutes)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={240}
                      value={Number(settingsData.settings.session_inactivity_minutes ?? 30)}
                      onChange={(e) =>
                        setSettingsData({
                          ...settingsData,
                          settings: {
                            ...settingsData.settings,
                            session_inactivity_minutes: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full rounded-lg border border-inherit bg-transparent px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider opacity-75 mb-1.5">
                      Data Retention (days)
                    </label>
                    <input
                      type="number"
                      min={7}
                      max={3650}
                      value={Number(settingsData.settings.data_retention_days ?? 365)}
                      onChange={(e) =>
                        setSettingsData({
                          ...settingsData,
                          settings: {
                            ...settingsData.settings,
                            data_retention_days: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full rounded-lg border border-inherit bg-transparent px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveSettings}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#713D4C] px-5 py-2.5 text-xs font-medium uppercase tracking-wider text-[#FFF9F5] hover:bg-[#572D3B] cursor-pointer"
                  >
                    {settingsSaved && <CheckCircle2 className="h-4 w-4" />}
                    <span>{settingsSaved ? 'Saved!' : 'Save Settings'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearTestAnalytics}
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-300 px-4 py-2.5 text-xs text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear Test Analytics</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
