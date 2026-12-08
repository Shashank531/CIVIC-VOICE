import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  FilePlus2,
  Landmark,
  Loader2,
  LogOut,
  MapPin,
  MessageSquare,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
} from "lucide-react";
import { CivicVoiceLogo } from "@/components/CivicVoiceLogo";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ThemeToggleButton2 } from "@/components/skiper/skiper4";
import { useAuth } from "@/context/AuthContext";
import {
  API_BASE_URL,
  deleteComplaint,
  getUserComplaints,
  type SavedComplaint,
  type UserComplaintsResponse,
} from "@/lib/api";
import { cn } from "@/lib/utils";

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function formatDateOnly(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function getDaysElapsedLabel(iso: string): string {
  try {
    const ms = Date.now() - new Date(iso).getTime();
    const days = Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
    if (days === 0) return "Filed today";
    if (days === 1) return "Filed 1 day ago";
    return `Filed ${days} days ago`;
  } catch {
    return "";
  }
}

function getUrgencyBadgeClass(level: string, isDark: boolean): string {
  const norm = level.trim().toLowerCase();
  if (norm === "critical") {
    return isDark
      ? "border-[#FF4D5A]/45 bg-[#FF4D5A]/18 text-[#FFD5D8]"
      : "border-[#C20114]/35 bg-[#C20114]/12 text-[#8E010F]";
  }
  if (norm === "high") {
    return isDark
      ? "border-[#FB923C]/45 bg-[#FB923C]/18 text-[#FFEDD5]"
      : "border-[#EA580C]/35 bg-[#EA580C]/12 text-[#9A3412]";
  }
  if (norm === "medium") {
    return isDark
      ? "border-[#FACC15]/40 bg-[#FACC15]/16 text-[#FEF9C3]"
      : "border-[#CA8A04]/35 bg-[#EAB308]/16 text-[#854D0E]";
  }
  return isDark
    ? "border-[#34D399]/40 bg-[#34D399]/16 text-[#D1FAE5]"
    : "border-[#16A34A]/35 bg-[#16A34A]/12 text-[#166534]";
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, isRestoring, updateProfile, refreshUser, logout } = useAuth();

  const [data, setData] = useState<UserComplaintsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState<string>("All");
  const [copiedCode, setCopiedCode] = useState(false);

  // Profile editor state
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Complaint delete confirmation state
  const [confirmDeleteRef, setConfirmDeleteRef] = useState<string | null>(null);
  const [deletingRef, setDeletingRef] = useState<string | null>(null);

  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const loadComplaints = useCallback(async (userCode: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getUserComplaints(userCode);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load complaints from server.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.user_code) return;
    setEditName(user.display_name);
    setEditCity(user.city || "");
    loadComplaints(user.user_code);
  }, [user?.user_code, user?.display_name, user?.city, loadComplaints]);

  const filteredComplaints = useMemo(() => {
    const items = data?.complaints ?? [];
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesUrgency =
        urgencyFilter === "All" ||
        item.result.urgency_level.toLowerCase() === urgencyFilter.toLowerCase();
      if (!matchesUrgency) return false;
      if (!q) return true;
      return (
        item.complaint_text.toLowerCase().includes(q) ||
        item.result.department.toLowerCase().includes(q) ||
        item.complaint_ref.toLowerCase().includes(q)
      );
    });
  }, [data?.complaints, searchQuery, urgencyFilter]);

  if (isRestoring) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center gap-3">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
        <span className="text-sm text-[var(--muted)]">
          Restoring citizen session...
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate to="/sign-in" state={{ redirectTo: "/dashboard" }} replace />
    );
  }

  const openComplaintResult = (item: SavedComplaint) => {
    navigate(`/results?ref=${encodeURIComponent(item.complaint_ref)}`, {
      state: {
        result: item.result,
        complaint: item.complaint_text,
      },
    });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(user.user_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editName.trim().length < 2) {
      setProfileError("Name must be at least 2 characters.");
      return;
    }
    setProfileError(null);
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      await updateProfile(editName.trim(), editCity.trim());
      setEditingProfile(false);
      setProfileMsg("Profile updated and synced to CSV.");
      setTimeout(() => setProfileMsg(null), 2500);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Could not update profile.",
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handleDeleteComplaint = async (complaintRef: string) => {
    setDeletingRef(complaintRef);
    try {
      await deleteComplaint(complaintRef, user.user_code);
      setConfirmDeleteRef(null);
      await Promise.all([loadComplaints(user.user_code), refreshUser()]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not withdraw complaint.",
      );
    } finally {
      setDeletingRef(null);
    }
  };

  const summary = data?.summary ?? {
    total: 0,
    departments_count: 0,
    feedback_count: 0,
    by_urgency: { Critical: 0, High: 0, Medium: 0, Low: 0 },
    top_departments: [],
  };
  const priorityCount =
    (summary.by_urgency.Critical ?? 0) + (summary.by_urgency.High ?? 0);
  const topDepts = (summary.top_departments ?? []).slice(0, 5);

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div aria-hidden="true" className="paper-grain-overlay" />

      <header className="relative z-10 border-b border-[var(--rule)] py-4 md:py-5">
        <div className="civic-container flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--text)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
          </button>

          <CivicVoiceLogo size="sm" />

          <div className="flex items-center gap-2.5">
            <Link
              to="/file"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:opacity-90 transition-opacity"
            >
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New complaint</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/");
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--rule-strong)] px-3.5 py-2 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
            <ThemeToggleButton2 className="size-11 p-2 shrink-0" />
          </div>
        </div>
      </header>

      <main className="relative z-10 civic-container py-10 md:py-14 space-y-8">
        {/* Citizen header + Profile Settings Card */}
        <section className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-6 md:p-7 space-y-5">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
                Citizen Profile &amp; Dashboard
              </p>
              <h1
                className="mt-2 font-display text-[clamp(2rem,4.5vw,3.15rem)] leading-[1.06] tracking-[-0.03em] text-[var(--text)]"
                style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
              >
                {user.display_name}
              </h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[var(--muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{user.city || "Default city not set"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" />
                  <span>Member since {formatDateOnly(user.created_at)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Last login {formatTimestamp(user.last_login_at)}</span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--bg)] px-4 py-2">
                <span className="text-xs text-[var(--muted)]">Code:</span>
                <span className="font-mono text-sm font-semibold text-[var(--accent)]">
                  {user.user_code}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Copy login code"
                  className="text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingProfile((p) => !p);
                  setProfileError(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{editingProfile ? "Close Editor" : "Edit Profile"}</span>
              </button>

              <a
                href={`${API_BASE_URL}/export/complaints.csv?user_code=${encodeURIComponent(user.user_code)}`}
                download={`complaints_${user.user_code}.csv`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export My CSV</span>
              </a>
            </div>
          </div>

          {profileMsg && (
            <p role="status" className="text-xs font-medium text-emerald-500">
              {profileMsg}
            </p>
          )}

          {editingProfile && (
            <form
              onSubmit={handleSaveProfile}
              className="border-t border-[var(--rule)] pt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
            >
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)] mb-1.5"
                >
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-city"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)] mb-1.5"
                >
                  Default City / State
                </label>
                <input
                  id="profile-city"
                  type="text"
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  placeholder="Auto-filled when filing"
                  className="min-h-11 w-full rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2.5">
                <PrimaryButton
                  type="submit"
                  disabled={profileSaving}
                  className="py-2 min-h-11 text-xs"
                >
                  {profileSaving ? "Saving..." : "Save Profile"}
                </PrimaryButton>
                {profileError && (
                  <span className="text-xs text-[var(--accent)]">
                    {profileError}
                  </span>
                )}
              </div>
            </form>
          )}
        </section>

        {/* Summary KPI Strip */}
        <section
          aria-label="Dashboard summary"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-5">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              Total Complaints
            </p>
            <p className="mt-2 font-display text-3xl font-medium text-[var(--text)]">
              {summary.total}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-5">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              Critical / High
            </p>
            <p className="mt-2 font-display text-3xl font-medium text-[var(--accent)]">
              {priorityCount}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-5">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              Ministries Routed
            </p>
            <p className="mt-2 font-display text-3xl font-medium text-[var(--text)]">
              {summary.departments_count}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-5">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              Feedback Logged
            </p>
            <p className="mt-2 font-display text-3xl font-medium text-[var(--text)]">
              {summary.feedback_count ?? 0}
            </p>
          </div>
        </section>

        {/* Personal Grievance Insights (User-Scoped Charts) */}
        {summary.total > 0 && (
          <section
            aria-label="Personal grievance insights"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            <div className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-5 md:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                  Your Urgency Breakdown
                </p>
                <BarChart3 className="h-4 w-4 text-[var(--accent)]" />
              </div>
              <div className="space-y-3">
                {(["Critical", "High", "Medium", "Low"] as const).map(
                  (level) => {
                    const count = summary.by_urgency[level] ?? 0;
                    const pct =
                      summary.total > 0
                        ? Math.round((count / summary.total) * 100)
                        : 0;
                    return (
                      <div key={level} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[var(--text)]">
                            {level}
                          </span>
                          <span className="font-mono text-[var(--muted)]">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[var(--rule)] overflow-hidden">
                          <div
                            className={cn(
                              "h-full transition-all duration-300",
                              level === "Critical"
                                ? "bg-[var(--accent)]"
                                : level === "High"
                                  ? "bg-orange-500"
                                  : level === "Medium"
                                    ? "bg-yellow-500"
                                    : "bg-emerald-500",
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  },
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-5 md:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                  Top Ministries Routed
                </p>
                <Landmark className="h-4 w-4 text-[var(--accent)]" />
              </div>
              <div className="space-y-3">
                {topDepts.map((d) => {
                  const pct =
                    summary.total > 0
                      ? Math.round((d.count / summary.total) * 100)
                      : 0;
                  return (
                    <div key={d.department} className="space-y-1">
                      <div className="flex justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-[var(--text)]">
                          {d.department}
                        </span>
                        <span className="font-mono text-[var(--muted)] shrink-0">
                          {d.count}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[var(--rule)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent)] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Search + Urgency Filters */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-y border-[var(--rule)] py-4">
          <div className="relative flex-1 max-w-md">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search complaints, ministries, or ref ID..."
              className="min-h-11 w-full rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] pl-10 pr-4 py-2 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {["All", "Critical", "High", "Medium", "Low"].map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setUrgencyFilter(level)}
                className={cn(
                  "min-h-11 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  urgencyFilter === level
                    ? "border-[var(--accent)] bg-[var(--tint)] text-[var(--accent)]"
                    : "border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]",
                )}
              >
                {level}
              </button>
            ))}
          </div>
        </section>

        {/* Complaints Cards */}
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-3 text-sm text-[var(--muted)]">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
            <span>Loading your filed complaints...</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-xl border border-[var(--accent)] bg-[var(--tint)] p-6 text-sm font-medium text-[var(--accent)]"
          >
            {error}
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-10 text-center space-y-4">
            <p className="font-display text-2xl text-[var(--text)]">
              {(data?.complaints.length ?? 0) === 0
                ? "No complaints filed under this code yet"
                : "No complaints match your filter"}
            </p>
            <p className="text-sm text-[var(--muted)] max-w-md mx-auto">
              {(data?.complaints.length ?? 0) === 0
                ? "File your first complaint to run the ML router and store its analysis permanently in your history."
                : "Try clearing the search query or selecting 'All' urgency levels."}
            </p>
            <div className="pt-2">
              <PrimaryButton type="button" onClick={() => navigate("/file")}>
                File a complaint
              </PrimaryButton>
            </div>
          </div>
        ) : (
          <section aria-label="Submitted complaints" className="space-y-4">
            {filteredComplaints.map((item) => {
              const confPct = Math.round(item.result.department_confidence * 100);
              const elapsedLabel = getDaysElapsedLabel(item.created_at);
              const fb = item.feedback;
              const isConfirmingDelete =
                confirmDeleteRef === item.complaint_ref;

              return (
                <article
                  key={item.complaint_ref}
                  className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-5 md:p-6 hover:border-[var(--accent)]/70 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                        {item.complaint_ref}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                          getUrgencyBadgeClass(item.result.urgency_level, isDark),
                        )}
                      >
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        <span>{item.result.urgency_level}</span>
                      </span>
                      <span className="rounded-full border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-0.5 text-xs text-[var(--muted)]">
                        {item.status}
                      </span>
                      {fb ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--rule)] bg-[var(--tint)] px-2.5 py-0.5 text-xs text-[var(--text)]">
                          <CheckCircle2 className="h-3 w-3 text-[var(--accent)]" />
                          <span>
                            {fb.is_accurate
                              ? `Accurate · ${fb.rating}/5`
                              : `Corrected → ${fb.corrected_department}`}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-0.5 text-xs text-[var(--muted)]">
                          <MessageSquare className="h-3 w-3" />
                          <span>No feedback yet</span>
                        </span>
                      )}
                    </div>

                    <span className="text-xs text-[var(--muted)]">
                      {elapsedLabel ? `${elapsedLabel} · ` : ""}
                      {formatTimestamp(item.created_at)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openComplaintResult(item)}
                    className="mt-3 w-full text-left cursor-pointer group focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    <p className="font-display text-lg md:text-xl leading-snug text-[var(--text)] line-clamp-2 group-hover:text-[var(--accent)] transition-colors">
                      &ldquo;{item.complaint_text}&rdquo;
                    </p>
                  </button>

                  <div className="mt-4 pt-3.5 border-t border-[var(--rule)] flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="flex flex-wrap items-center gap-4 text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text)] font-medium">
                        <Landmark
                          className="h-3.5 w-3.5 text-[var(--accent)]"
                          aria-hidden="true"
                        />
                        <span>{item.result.department}</span>
                        <span className="text-[var(--muted)]">
                          ({confPct}%)
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.result.resolution_days_expected}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          navigate("/file", {
                            state: { prefill: item.complaint_text },
                          })
                        }
                        className="inline-flex min-h-11 items-center gap-2 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Re-analyze</span>
                      </button>

                      {isConfirmingDelete ? (
                        <span className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={deletingRef === item.complaint_ref}
                            onClick={() =>
                              handleDeleteComplaint(item.complaint_ref)
                            }
                            className="inline-flex min-h-11 items-center font-semibold text-[var(--accent)] underline underline-offset-4 cursor-pointer"
                          >
                            {deletingRef === item.complaint_ref
                              ? "Deleting..."
                              : "Confirm Delete"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRef(null)}
                            className="inline-flex min-h-11 items-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteRef(item.complaint_ref)
                          }
                          className="inline-flex min-h-11 items-center gap-2 text-[var(--muted)] hover:text-[var(--accent)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openComplaintResult(item)}
                        className="inline-flex min-h-11 items-center gap-2 font-medium text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer"
                      >
                        <span>View result &amp; feedback</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
