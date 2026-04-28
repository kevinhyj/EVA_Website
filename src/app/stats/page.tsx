"use client";

import { useEffect, useState, useCallback } from "react";

interface FeatureCount {
  feature: string;
  count: number;
}

interface RnaTypeCount {
  rna_type: string;
  count: number;
}

interface Summary {
  task_submissions: number;
  unique_ips: number;
  total_tasks: number;
  feature_usage: FeatureCount[];
  rna_type_usage: RnaTypeCount[];
}

interface VisitEntry {
  id: number;
  ip_address: string;
  path: string;
  method: string;
  feature: string | null;
  rna_type: string | null;
  user_agent: string | null;
  created_at: string;
}

interface TopIp {
  ip: string;
  count: number;
  country?: string;
  countryCode?: string;
  regionName?: string;
  city?: string;
  isp?: string;
}

interface AccessEntry {
  ip_address: string;
  remote_addr: string;
  created_at: string;
  method: string;
  path: string;
  protocol: string;
  status: number;
  bytes_sent: number;
  referer: string;
  user_agent: string;
}

interface CountEntry {
  count: number;
}

interface StatusCount extends CountEntry {
  status: string;
}

interface MethodCount extends CountEntry {
  method: string;
}

interface PathCount extends CountEntry {
  path: string;
}

interface AccessStats {
  log_available: boolean;
  log_paths: string[];
  total_requests: number;
  unique_ips: number;
  status_counts: StatusCount[];
  method_counts: MethodCount[];
  top_paths: PathCount[];
  filtered_total: number;
  access: AccessEntry[];
}

// Convert ISO 3166-1 alpha-2 country code to flag emoji
function countryFlag(code: string): string {
  if (!code || code.length !== 2) return "🌐";
  return String.fromCodePoint(
    ...code.toUpperCase().split("").map((c) => 0x1f1e6 - 65 + c.charCodeAt(0))
  );
}

const FEATURE_LABELS: Record<string, string> = {
  generate: "Generate",
  infill: "Infill",
  scoring: "Scoring",
  evolution: "Evolution",
};

export default function StatsPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [visits, setVisits] = useState<VisitEntry[]>([]);
  const [topIps, setTopIps] = useState<TopIp[]>([]);
  const [accessStats, setAccessStats] = useState<AccessStats | null>(null);
  const [accessEntries, setAccessEntries] = useState<AccessEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "visits" | "access" | "ips">("overview");
  const [ipFilter, setIpFilter] = useState("");
  const [featureFilter, setFeatureFilter] = useState("");
  const [visitsTotal, setVisitsTotal] = useState(0);
  const [visitsOffset, setVisitsOffset] = useState(0);
  const [accessIpFilter, setAccessIpFilter] = useState("");
  const [accessMethodFilter, setAccessMethodFilter] = useState("");
  const [accessStatusFilter, setAccessStatusFilter] = useState("");
  const [accessPathFilter, setAccessPathFilter] = useState("");
  const [accessTotal, setAccessTotal] = useState(0);
  const [accessOffset, setAccessOffset] = useState(0);
  const VISITS_LIMIT = 50;
  const ACCESS_LIMIT = 50;

  const fetchSummary = useCallback(async () => {
    const res = await fetch("/api/stats?endpoint=summary");
    if (res.ok) setSummary(await res.json());
  }, []);

  const fetchVisits = useCallback(async (offset = 0) => {
    const params = new URLSearchParams({ endpoint: "visits", limit: String(VISITS_LIMIT), offset: String(offset) });
    if (ipFilter) params.set("ip", ipFilter);
    if (featureFilter) params.set("feature", featureFilter);
    const res = await fetch(`/api/stats?${params}`);
    if (res.ok) {
      const data = await res.json();
      setVisits(data.visits ?? []);
      setVisitsTotal(data.total ?? 0);
      setVisitsOffset(offset);
    }
  }, [ipFilter, featureFilter]);

  const fetchTopIps = useCallback(async () => {
    const res = await fetch("/api/stats?endpoint=top-ips&limit=30");
    if (res.ok) {
      const data = await res.json();
      setTopIps(data.top_ips ?? []);
    }
  }, []);

  const fetchAccess = useCallback(async (offset = 0) => {
    const params = new URLSearchParams({ endpoint: "access", limit: String(ACCESS_LIMIT), offset: String(offset) });
    if (accessIpFilter) params.set("ip", accessIpFilter);
    if (accessMethodFilter) params.set("method", accessMethodFilter);
    if (accessStatusFilter) params.set("status", accessStatusFilter);
    if (accessPathFilter) params.set("path", accessPathFilter);
    const res = await fetch(`/api/stats?${params}`);
    if (res.ok) {
      const data = await res.json();
      setAccessStats(data);
      setAccessEntries(data.access ?? []);
      setAccessTotal(data.filtered_total ?? 0);
      setAccessOffset(offset);
    }
  }, [accessIpFilter, accessMethodFilter, accessStatusFilter, accessPathFilter]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchSummary(), fetchVisits(0), fetchTopIps(), fetchAccess(0)]);
      setLoading(false);
    };
    load();
  }, [fetchSummary, fetchVisits, fetchTopIps, fetchAccess]);

  const handleVisitSearch = () => fetchVisits(0);
  const handleAccessSearch = () => fetchAccess(0);

  const maxFeatureCount = summary?.feature_usage[0]?.count ?? 1;
  const maxRnaCount = summary?.rna_type_usage[0]?.count ?? 1;
  const maxIpCount = topIps[0]?.count ?? 1;
  const maxStatusCount = accessStats?.status_counts[0]?.count ?? 1;
  const tabLabel = (tab: "overview" | "visits" | "access" | "ips") => {
    if (tab === "overview") return "Overview";
    if (tab === "visits") return "Task Logs";
    if (tab === "access") return "All Access";
    return "Top IPs";
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Usage Statistics</h1>
        <p className="text-gray-500 mb-8">EVA Platform — visitor access and feature usage analytics</p>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {(["overview", "visits", "access", "ips"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-100"
              }`}
            >
              {tabLabel(tab)}
            </button>
          ))}
          <button
            onClick={() => { fetchSummary(); fetchVisits(visitsOffset); fetchAccess(accessOffset); fetchTopIps(); }}
            className="ml-auto px-4 py-2 rounded-lg text-sm font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-100"
          >
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading…</div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === "overview" && summary && (
              <div className="space-y-6">
                {/* KPI cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {[
                    { label: "HTTP Requests", value: (accessStats?.total_requests ?? 0).toLocaleString() },
                    { label: "Access IPs", value: (accessStats?.unique_ips ?? 0).toLocaleString() },
                    { label: "Task Submissions", value: summary.task_submissions.toLocaleString() },
                    { label: "Unique Users (IP)", value: summary.unique_ips.toLocaleString() },
                    { label: "Total Tasks in DB", value: summary.total_tasks.toLocaleString() },
                  ].map((kpi) => (
                    <div key={kpi.label} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                      <div className="text-3xl font-bold text-blue-600">{kpi.value}</div>
                      <div className="text-sm text-gray-500 mt-1">{kpi.label}</div>
                    </div>
                  ))}
                </div>

                {/* Server access status */}
                <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                  <h2 className="text-lg font-semibold text-gray-700 mb-4">Server Access Logs</h2>
                  {!accessStats?.log_available ? (
                    <p className="text-gray-400 text-sm">No Nginx access log file is available to the API yet.</p>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <h3 className="text-sm font-medium text-gray-600 mb-3">Status Codes</h3>
                        <div className="space-y-3">
                          {accessStats.status_counts.slice(0, 6).map((s) => (
                            <div key={s.status}>
                              <div className="flex justify-between text-sm text-gray-600 mb-1">
                                <span>{s.status}</span>
                                <span className="font-medium">{s.count}</span>
                              </div>
                              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-sky-500 rounded-full"
                                  style={{ width: `${(s.count / maxStatusCount) * 100}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h3 className="text-sm font-medium text-gray-600 mb-3">Top Paths</h3>
                        <div className="space-y-2">
                          {accessStats.top_paths.slice(0, 6).map((p) => (
                            <div key={p.path} className="flex items-center justify-between gap-3 text-sm">
                              <span className="font-mono text-xs text-gray-500 truncate">{p.path}</span>
                              <span className="font-medium text-gray-700">{p.count}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Feature usage */}
                <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                  <h2 className="text-lg font-semibold text-gray-700 mb-4">Feature Usage (Task Submissions)</h2>
                  {summary.feature_usage.length === 0 ? (
                    <p className="text-gray-400 text-sm">No data yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {summary.feature_usage.map((f) => (
                        <div key={f.feature}>
                          <div className="flex justify-between text-sm text-gray-600 mb-1">
                            <span>{FEATURE_LABELS[f.feature] ?? f.feature}</span>
                            <span className="font-medium">{f.count}</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${(f.count / maxFeatureCount) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* RNA type usage */}
                <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                  <h2 className="text-lg font-semibold text-gray-700 mb-4">RNA Type Usage</h2>
                  {summary.rna_type_usage.length === 0 ? (
                    <p className="text-gray-400 text-sm">No data yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {summary.rna_type_usage.map((r) => (
                        <div key={r.rna_type}>
                          <div className="flex justify-between text-sm text-gray-600 mb-1">
                            <span>{r.rna_type}</span>
                            <span className="font-medium">{r.count}</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{ width: `${(r.count / maxRnaCount) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Visit Logs Tab */}
            {activeTab === "visits" && (
              <div className="space-y-4">
                {/* Filters */}
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="Filter by IP…"
                    value={ipFilter}
                    onChange={(e) => setIpFilter(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm flex-1 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <select
                    value={featureFilter}
                    onChange={(e) => setFeatureFilter(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  >
                    <option value="">All features</option>
                    {["generate", "infill", "scoring", "evolution"].map((f) => (
                      <option key={f} value={f}>{FEATURE_LABELS[f]}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleVisitSearch}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
                  >
                    Search
                  </button>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100 text-sm text-gray-500">
                    {visitsTotal.toLocaleString()} task submission records found
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                        <tr>
                          <th className="px-4 py-3 text-left">Time</th>
                          <th className="px-4 py-3 text-left">IP Address</th>
                          <th className="px-4 py-3 text-left">Feature</th>
                          <th className="px-4 py-3 text-left">RNA Type</th>
                          <th className="px-4 py-3 text-left">Path</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {visits.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                              No records found.
                            </td>
                          </tr>
                        ) : (
                          visits.map((v) => (
                            <tr key={v.id} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-gray-500 whitespace-nowrap">
                                {new Date(v.created_at).toLocaleString()}
                              </td>
                              <td className="px-4 py-2 font-mono text-xs">{v.ip_address ?? "—"}</td>
                              <td className="px-4 py-2">
                                {v.feature ? (
                                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">
                                    {FEATURE_LABELS[v.feature] ?? v.feature}
                                  </span>
                                ) : "—"}
                              </td>
                              <td className="px-4 py-2 text-xs">{v.rna_type ?? "—"}</td>
                              <td className="px-4 py-2 text-gray-400 text-xs truncate max-w-xs">{v.path}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {visitsTotal > VISITS_LIMIT && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-sm">
                      <span className="text-gray-500">
                        Showing {visitsOffset + 1}–{Math.min(visitsOffset + VISITS_LIMIT, visitsTotal)} of {visitsTotal}
                      </span>
                      <div className="flex gap-2">
                        <button
                          disabled={visitsOffset === 0}
                          onClick={() => fetchVisits(Math.max(0, visitsOffset - VISITS_LIMIT))}
                          className="px-3 py-1 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                        >
                          ← Prev
                        </button>
                        <button
                          disabled={visitsOffset + VISITS_LIMIT >= visitsTotal}
                          onClick={() => fetchVisits(visitsOffset + VISITS_LIMIT)}
                          className="px-3 py-1 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                        >
                          Next →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* All Access Tab */}
            {activeTab === "access" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <input
                    type="text"
                    placeholder="Filter by IP..."
                    value={accessIpFilter}
                    onChange={(e) => setAccessIpFilter(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <select
                    value={accessMethodFilter}
                    onChange={(e) => setAccessMethodFilter(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  >
                    <option value="">All methods</option>
                    {["GET", "POST", "PUT", "PATCH", "DELETE"].map((method) => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="100"
                    max="599"
                    placeholder="Status"
                    value={accessStatusFilter}
                    onChange={(e) => setAccessStatusFilter(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <input
                    type="text"
                    placeholder="Path contains..."
                    value={accessPathFilter}
                    onChange={(e) => setAccessPathFilter(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <button
                    onClick={handleAccessSearch}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
                  >
                    Search
                  </button>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100 text-sm text-gray-500">
                    {accessStats?.log_available
                      ? `${accessTotal.toLocaleString()} HTTP access records found`
                      : "Nginx access log file is not available yet"}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                        <tr>
                          <th className="px-4 py-3 text-left">Time</th>
                          <th className="px-4 py-3 text-left">IP Address</th>
                          <th className="px-4 py-3 text-left">Method</th>
                          <th className="px-4 py-3 text-left">Status</th>
                          <th className="px-4 py-3 text-left">Path</th>
                          <th className="px-4 py-3 text-right">Bytes</th>
                          <th className="px-4 py-3 text-left">User Agent</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {accessEntries.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                              No records found.
                            </td>
                          </tr>
                        ) : (
                          accessEntries.map((entry, index) => (
                            <tr key={`${entry.created_at}-${entry.ip_address}-${index}`} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-gray-500 whitespace-nowrap">
                                {new Date(entry.created_at).toLocaleString()}
                              </td>
                              <td className="px-4 py-2 font-mono text-xs">{entry.ip_address || "—"}</td>
                              <td className="px-4 py-2">
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs">
                                  {entry.method || "—"}
                                </span>
                              </td>
                              <td className="px-4 py-2">
                                <span className={`px-2 py-0.5 rounded text-xs ${
                                  entry.status >= 500
                                    ? "bg-red-100 text-red-700"
                                    : entry.status >= 400
                                      ? "bg-amber-100 text-amber-700"
                                      : "bg-emerald-100 text-emerald-700"
                                }`}>
                                  {entry.status}
                                </span>
                              </td>
                              <td className="px-4 py-2 text-gray-600 text-xs truncate max-w-xs">{entry.path}</td>
                              <td className="px-4 py-2 text-right text-gray-500 text-xs">{entry.bytes_sent.toLocaleString()}</td>
                              <td className="px-4 py-2 text-gray-400 text-xs truncate max-w-xs">{entry.user_agent || "—"}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {accessTotal > ACCESS_LIMIT && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-sm">
                      <span className="text-gray-500">
                        Showing {accessOffset + 1}–{Math.min(accessOffset + ACCESS_LIMIT, accessTotal)} of {accessTotal}
                      </span>
                      <div className="flex gap-2">
                        <button
                          disabled={accessOffset === 0}
                          onClick={() => fetchAccess(Math.max(0, accessOffset - ACCESS_LIMIT))}
                          className="px-3 py-1 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                        >
                          ← Prev
                        </button>
                        <button
                          disabled={accessOffset + ACCESS_LIMIT >= accessTotal}
                          onClick={() => fetchAccess(accessOffset + ACCESS_LIMIT)}
                          className="px-3 py-1 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                        >
                          Next →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Top IPs Tab */}
            {activeTab === "ips" && (
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 text-sm text-gray-500">
                  Top {topIps.length} IP addresses by task submission count
                </div>
                {topIps.length === 0 ? (
                  <div className="px-4 py-8 text-center text-gray-400">No data yet.</div>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3 text-left w-8">#</th>
                        <th className="px-4 py-3 text-left">IP Address</th>
                        <th className="px-4 py-3 text-left">Location</th>
                        <th className="px-4 py-3 text-left">ISP / Org</th>
                        <th className="px-4 py-3 text-right">Submissions</th>
                        <th className="px-4 py-3 text-left w-36">Share</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {topIps.map((entry, i) => {
                        const flag = countryFlag(entry.countryCode ?? "");
                        const location = [entry.city, entry.regionName, entry.country]
                          .filter(Boolean)
                          .join(", ") || "Unknown";
                        return (
                          <tr key={entry.ip} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-gray-400 text-xs">{i + 1}</td>
                            <td className="px-4 py-3 font-mono text-xs">{entry.ip}</td>
                            <td className="px-4 py-3">
                              <span className="mr-1.5 text-base">{flag}</span>
                              <span className="text-gray-700 text-xs">{location}</span>
                            </td>
                            <td className="px-4 py-3 text-gray-500 text-xs truncate max-w-xs">
                              {entry.isp || "—"}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-gray-700">{entry.count}</td>
                            <td className="px-4 py-3">
                              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-violet-500 rounded-full"
                                  style={{ width: `${(entry.count / maxIpCount) * 100}%` }}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
