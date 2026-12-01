"use client";

import * as React from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/components/ui/toast";
import {
  Activity,
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Download,
  Globe,
  HelpCircle,
  Info,
  KeyRound,
  LogOut,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";

interface SessionItem {
  id: string;
  device_label: string;
  ip_address: string;
  last_active_at: string;
  expires_at: string;
  isCurrent: boolean;
}

interface NotificationPrefs {
  medicineAlerts: boolean;
  rescueEscalations: boolean;
  dailyDigest: boolean;
}

const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  medicineAlerts: true,
  rescueEscalations: true,
  dailyDigest: true,
};

export default function SettingsPage() {
  const { user, isPlatformAdmin, permissions, activeOrgName, logout, refreshSession } = useAuth();
  const { theme, setTheme, language, setLanguage, reducedMotion, setReducedMotion } = useTheme();
  const { showToast } = useToast();

  const [activeSection, setActiveSection] = React.useState<
    null | "preferences" | "notifications" | "sessions" | "privacy" | "help" | "about"
  >(null);

  const [sessions, setSessions] = React.useState<SessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = React.useState(false);
  const [confirmLogoutAllOpen, setConfirmLogoutAllOpen] = React.useState(false);
  const [revokingAll, setRevokingAll] = React.useState(false);

  const [notifPrefs, setNotifPrefs] = React.useState<NotificationPrefs>(DEFAULT_NOTIF_PREFS);
  const [healthInfo, setHealthInfo] = React.useState<{
    status: string;
    latencyMs?: number;
    env?: string;
  } | null>(null);

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem("eldercare_notification_prefs");
      if (saved) {
        setNotifPrefs({ ...DEFAULT_NOTIF_PREFS, ...JSON.parse(saved) });
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  const loadSessions = React.useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await fetch("/api/auth/sessions");
      if (res.ok) {
        const data = await res.json();
        setSessions(Array.isArray(data.sessions) ? data.sessions : []);
      }
    } catch {
      showToast("Failed to load active sessions", "error");
    } finally {
      setLoadingSessions(false);
    }
  }, [showToast]);

  const loadHealth = React.useCallback(async () => {
    try {
      const res = await fetch("/api/health");
      const data = await res.json().catch(() => ({}));
      setHealthInfo({
        status: data.status || (res.ok ? "ok" : "degraded"),
        latencyMs: data.database?.latencyMs,
        env: data.config?.environment,
      });
    } catch {
      setHealthInfo({ status: "unreachable" });
    }
  }, []);

  const openSection = (
    section: "preferences" | "notifications" | "sessions" | "privacy" | "help" | "about"
  ) => {
    setActiveSection(section);
    if (section === "sessions") loadSessions();
    if (section === "about") loadHealth();
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/auth/sessions/${sessionId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not revoke session");
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      showToast("Session revoked", "success");
    } catch {
      showToast("Failed to revoke session", "error");
    }
  };

  const handleRevokeAll = async () => {
    setRevokingAll(true);
    try {
      const res = await fetch("/api/auth/revoke-all-sessions", { method: "POST" });
      if (!res.ok) throw new Error("Failed to sign out all devices");
      showToast("Signed out across all devices", "success");
      setConfirmLogoutAllOpen(false);
      await refreshSession();
      window.location.href = "/login";
    } catch {
      showToast("Unable to sign out all devices", "error");
    } finally {
      setRevokingAll(false);
    }
  };

  const handleSaveNotifPrefs = (next: NotificationPrefs) => {
    setNotifPrefs(next);
    try {
      localStorage.setItem("eldercare_notification_prefs", JSON.stringify(next));
      showToast("Notification preferences saved", "success");
    } catch {
      showToast("Could not persist preferences locally", "error");
    }
  };

  const initials = (user?.displayName || "EC")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const canReadOrgSettings = Boolean(permissions.includes("org:settings:read"));
  const canReadBilling = Boolean(permissions.includes("org:subscription:read"));
  const canExportAudit = Boolean(permissions.includes("audit:export"));

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-lg font-extrabold text-[#172B3A] dark:text-slate-100">
          Settings & Security
        </h1>
        {/* Profile Header Card */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800 shadow-card flex items-center gap-3.5">
          <div className="h-14 w-14 rounded-2xl bg-[#123B4A] text-white flex items-center justify-center font-bold text-lg shadow-soft shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold text-[#172B3A] dark:text-slate-100 truncate">
              {user?.displayName || "Authenticated User"}
            </h2>
            <p className="text-xs text-[#556B7A] dark:text-slate-400 truncate">
              {user?.email || "Account active"}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <Badge variant="default" className="text-[10px]">
                {isPlatformAdmin
                  ? "Platform Owner"
                  : activeOrgName || "NGO Workspace"}
              </Badge>
              {user?.role && (
                <Badge variant="secondary" className="text-[10px] capitalize">
                  {user.role.replace(/_/g, " ")}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Workspace & Organization Administration */}
        {(isPlatformAdmin || canReadOrgSettings || canReadBilling || canExportAudit) && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800 shadow-card divide-y divide-[#DCE4EA] dark:divide-slate-800">
            <div className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#556B7A] dark:text-slate-400">
              Workspace & Governance
            </div>
            {isPlatformAdmin && (
              <Link
                href="/platform/settings"
                className="flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-[#168C83]" />
                  <div>
                    <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                      Platform Owner Settings & Security
                    </p>
                    <p className="text-xs text-[#556B7A] dark:text-slate-400">
                      Plan pricing, AI limits, and platform-level security policies
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#556B7A]" />
              </Link>
            )}
            {!isPlatformAdmin && canReadOrgSettings && (
              <Link
                href="/setup"
                className="flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-[#168C83]" />
                  <div>
                    <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                      Organization & Branch Setup
                    </p>
                    <p className="text-xs text-[#556B7A] dark:text-slate-400">
                      Configure branches, NGO details, and onboarding checklist
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#556B7A]" />
              </Link>
            )}
            {!isPlatformAdmin && canReadBilling && (
              <Link
                href="/settings/billing"
                className="flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="h-5 w-5 text-[#168C83]" />
                  <div>
                    <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                      Subscription & Billing
                    </p>
                    <p className="text-xs text-[#556B7A] dark:text-slate-400">
                      Plan quotas, invoices, and payment history
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#556B7A]" />
              </Link>
            )}
            {!isPlatformAdmin && canExportAudit && (
              <Link
                href="/settings/exports"
                className="flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Download className="h-5 w-5 text-[#168C83]" />
                  <div>
                    <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                      Data Exports & Audit Bundles
                    </p>
                    <p className="text-xs text-[#556B7A] dark:text-slate-400">
                      Download compliance records and resident datasets
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#556B7A]" />
              </Link>
            )}
          </div>
        )}

        {/* Personalization, Notifications & Security */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800 shadow-card divide-y divide-[#DCE4EA] dark:divide-slate-800">
          <div className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#556B7A] dark:text-slate-400">
            Personalization & Security
          </div>

          <button
            onClick={() => openSection("preferences")}
            className="w-full flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              {theme === "dark" ? (
                <Moon className="h-5 w-5 text-[#168C83]" />
              ) : (
                <Sun className="h-5 w-5 text-[#168C83]" />
              )}
              <div>
                <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                  Theme, Language & Accessibility
                </p>
                <p className="text-xs text-[#556B7A] dark:text-slate-400">
                  {theme === "dark" ? "Dark theme" : "Light theme"} •{" "}
                  {language === "hi" ? "हिन्दी (Hindi)" : "English"} •{" "}
                  {reducedMotion ? "Reduced motion" : "Standard motion"}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#556B7A]" />
          </button>

          <button
            onClick={() => openSection("notifications")}
            className="w-full flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-[#168C83]" />
              <div>
                <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                  Notification Preferences
                </p>
                <p className="text-xs text-[#556B7A] dark:text-slate-400">
                  Medication due alerts, rescue escalations, daily summaries
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#556B7A]" />
          </button>

          <button
            onClick={() => openSection("sessions")}
            className="w-full flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5 text-[#168C83]" />
              <div>
                <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                  Active Devices & Sessions
                </p>
                <p className="text-xs text-[#556B7A] dark:text-slate-400">
                  Inspect and revoke logged-in web and Android app sessions
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#556B7A]" />
          </button>

          {isPlatformAdmin ? (
            <Link
              href="/platform/mfa"
              className="flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <KeyRound className="h-5 w-5 text-[#168C83]" />
                <div>
                  <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                    Multi-Factor Authentication (MFA)
                  </p>
                  <p className="text-xs text-[#556B7A] dark:text-slate-400">
                    Manage TOTP authenticator and recovery codes
                  </p>
                </div>
              </div>
              <Badge variant="default">Manage</Badge>
            </Link>
          ) : (
            <Link
              href="/forgot-password"
              className="flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <KeyRound className="h-5 w-5 text-[#168C83]" />
                <div>
                  <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                    Password & Account Recovery
                  </p>
                  <p className="text-xs text-[#556B7A] dark:text-slate-400">
                    Request a secure password reset email anytime
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#556B7A]" />
            </Link>
          )}
        </div>

        {/* Privacy, Help & Diagnostics */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800 shadow-card divide-y divide-[#DCE4EA] dark:divide-slate-800">
          <div className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#556B7A] dark:text-slate-400">
            Compliance, Support & Diagnostics
          </div>

          <button
            onClick={() => openSection("privacy")}
            className="w-full flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-[#168C83]" />
              <div>
                <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                  Tenant Isolation & Data Privacy
                </p>
                <p className="text-xs text-[#556B7A] dark:text-slate-400">
                  Postgres RLS enforcement and clinical access separation
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#556B7A]" />
          </button>

          <button
            onClick={() => openSection("help")}
            className="w-full flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <HelpCircle className="h-5 w-5 text-[#168C83]" />
              <div>
                <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                  Help & Operational Support
                </p>
                <p className="text-xs text-[#556B7A] dark:text-slate-400">
                  Workflow guides, role permissions, and escalation support
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#556B7A]" />
          </button>

          <button
            onClick={() => openSection("about")}
            className="w-full flex items-center justify-between p-4 hover:bg-[#F5F7FA] dark:hover:bg-slate-800/50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <Info className="h-5 w-5 text-[#168C83]" />
              <div>
                <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-100">
                  About ElderCare OS & System Health
                </p>
                <p className="text-xs text-[#556B7A] dark:text-slate-400">
                  App version 2.0 • Live backend connectivity check
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#556B7A]" />
          </button>
        </div>

        {/* Sign Out Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <Button
            variant="outline"
            onClick={() => logout()}
            className="w-full rounded-2xl border-[#DC3545]/30 text-[#DC3545] hover:bg-[#DC3545]/10"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out This Device
          </Button>
          <Button
            variant="destructive"
            onClick={() => setConfirmLogoutAllOpen(true)}
            className="w-full rounded-2xl"
          >
            <ShieldCheck className="h-4 w-4 mr-2" />
            Sign Out All Devices
          </Button>
        </div>
      </div>

      {/* Preferences Modal */}
      <Modal
        isOpen={activeSection === "preferences"}
        onClose={() => setActiveSection(null)}
        title="Theme, Language & Accessibility"
        description="Display settings are saved immediately across this browser or Android WebView."
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-[#172B3A] dark:text-slate-100 mb-2">
              Color Theme
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTheme("light");
                  showToast("Light theme enabled", "success");
                }}
                className={`p-3 rounded-xl border flex items-center gap-2 font-semibold transition-all ${
                  theme === "light"
                    ? "border-[#168C83] bg-[#E6F4F3] text-[#123B4A]"
                    : "border-[#DCE4EA] dark:border-slate-700 text-[#556B7A] dark:text-slate-300"
                }`}
              >
                <Sun className="h-4 w-4" /> Light Healthcare
              </button>
              <button
                type="button"
                onClick={() => {
                  setTheme("dark");
                  showToast("Dark theme enabled", "success");
                }}
                className={`p-3 rounded-xl border flex items-center gap-2 font-semibold transition-all ${
                  theme === "dark"
                    ? "border-[#168C83] bg-[#168C83]/20 text-[#2DD4BF]"
                    : "border-[#DCE4EA] dark:border-slate-700 text-[#556B7A] dark:text-slate-300"
                }`}
              >
                <Moon className="h-4 w-4" /> Dark Mode
              </button>
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#172B3A] dark:text-slate-100 mb-2 flex items-center gap-1.5">
              <Globe className="h-4 w-4 text-[#168C83]" /> Language Preference
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setLanguage("en");
                  showToast("Language preference set to English", "success");
                }}
                className={`p-2.5 rounded-xl border font-semibold ${
                  language === "en"
                    ? "border-[#168C83] bg-[#E6F4F3] text-[#123B4A] dark:bg-[#168C83]/20 dark:text-[#2DD4BF]"
                    : "border-[#DCE4EA] dark:border-slate-700"
                }`}
              >
                English (US/IN)
              </button>
              <button
                type="button"
                onClick={() => {
                  setLanguage("hi");
                  showToast("भाषा वरीयता हिन्दी पर सेट की गई", "success");
                }}
                className={`p-2.5 rounded-xl border font-semibold ${
                  language === "hi"
                    ? "border-[#168C83] bg-[#E6F4F3] text-[#123B4A] dark:bg-[#168C83]/20 dark:text-[#2DD4BF]"
                    : "border-[#DCE4EA] dark:border-slate-700"
                }`}
              >
                हिन्दी (Hindi)
              </button>
            </div>
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl border border-[#DCE4EA] dark:border-slate-800 cursor-pointer">
            <div>
              <span className="font-bold block text-[#172B3A] dark:text-slate-100">
                Reduced Motion Accessibility
              </span>
              <span className="text-[11px] text-[#556B7A] dark:text-slate-400">
                Disables decorative transitions and animations
              </span>
            </div>
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => {
                setReducedMotion(e.target.checked);
                showToast(
                  e.target.checked ? "Reduced motion enabled" : "Standard animations restored",
                  "info"
                );
              }}
              className="h-4 w-4 accent-[#168C83]"
            />
          </label>
        </div>
      </Modal>

      {/* Notifications Modal */}
      <Modal
        isOpen={activeSection === "notifications"}
        onClose={() => setActiveSection(null)}
        title="Notification Preferences"
        description="Control operational alerts on your device."
      >
        <div className="space-y-3 text-xs">
          {(
            [
              {
                key: "medicineAlerts",
                label: "Medication Due & Follow-Up Alerts",
                desc: "Show nurse dose reminders and physician follow-up prompts",
              },
              {
                key: "rescueEscalations",
                label: "Rescue & Intake Escalations",
                desc: "Highlight urgent shelter admissions and intake reviews",
              },
              {
                key: "dailyDigest",
                label: "Daily Shift & Care Summary",
                desc: "Surface end-of-shift diary and pending task counters",
              },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3 rounded-xl border border-[#DCE4EA] dark:border-slate-800 cursor-pointer"
            >
              <div className="pr-3">
                <span className="font-bold block text-[#172B3A] dark:text-slate-100">
                  {item.label}
                </span>
                <span className="text-[11px] text-[#556B7A] dark:text-slate-400">
                  {item.desc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={notifPrefs[item.key]}
                onChange={(e) =>
                  handleSaveNotifPrefs({ ...notifPrefs, [item.key]: e.target.checked })
                }
                className="h-4 w-4 accent-[#168C83]"
              />
            </label>
          ))}
        </div>
      </Modal>

      {/* Active Sessions Modal */}
      <Modal
        isOpen={activeSection === "sessions"}
        onClose={() => setActiveSection(null)}
        title="Active Devices & Sessions"
        description="Revoke unrecognized browsers or Android sessions immediately."
      >
        <div className="space-y-3 text-xs">
          {loadingSessions ? (
            <p className="text-[#556B7A] py-4 text-center">Loading active sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="text-[#556B7A] py-4 text-center">No active session records found.</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl border border-[#DCE4EA] dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#172B3A] dark:text-slate-100 truncate">
                        {s.device_label || "Web / Android Client"}
                      </span>
                      {s.isCurrent && <Badge variant="success">Current</Badge>}
                    </div>
                    <p className="text-[11px] text-[#556B7A] dark:text-slate-400">
                      IP: {s.ip_address || "masked"} • Active{" "}
                      {new Date(s.last_active_at).toLocaleString()}
                    </p>
                  </div>
                  {!s.isCurrent && (
                    <button
                      onClick={() => handleRevokeSession(s.id)}
                      className="p-2 rounded-lg text-[#DC3545] hover:bg-[#DC3545]/10"
                      title="Revoke session"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Privacy Info Modal */}
      <Modal
        isOpen={activeSection === "privacy"}
        onClose={() => setActiveSection(null)}
        title="Tenant Isolation & Data Privacy"
      >
        <div className="space-y-2.5 text-xs text-[#556B7A] dark:text-slate-300 leading-relaxed">
          <p>
            Every NGO workspace operates inside strict PostgreSQL Row-Level Security (RLS) scoped
            to your active `organization_id` and verified server session.
          </p>
          <p>
            Platform Owner accounts manage tenant provisioning and plans, and are prevented by
            backend RBAC from reading clinical notes, vitals, or medical prescriptions.
          </p>
          <p>
            Uploaded identity and clinical documents use short-lived signed storage URLs and server-side
            OCR validation.
          </p>
        </div>
      </Modal>

      {/* Help Modal */}
      <Modal
        isOpen={activeSection === "help"}
        onClose={() => setActiveSection(null)}
        title="Help & Operational Guides"
      >
        <div className="space-y-2.5 text-xs text-[#556B7A] dark:text-slate-300">
          <div className="p-3 rounded-xl bg-[#F5F7FA] dark:bg-slate-800/60">
            <p className="font-bold text-[#172B3A] dark:text-slate-100">Need role or branch access?</p>
            <p className="mt-1">
              Ask your NGO Administrator to send a workspace invitation or assign your branch from Staff Management.
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#F5F7FA] dark:bg-slate-800/60">
            <p className="font-bold text-[#172B3A] dark:text-slate-100">AI Document Scanning & Forms</p>
            <p className="mt-1">
              Every AI extraction and generated form creates a draft that requires human verification before writing to resident files.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/ai-assistant">
              <Button size="sm" variant="secondary">
                <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Open AI Assistant
              </Button>
            </Link>
            <Link href="/documents/intelligence">
              <Button size="sm" variant="outline">Open Review Center</Button>
            </Link>
          </div>
        </div>
      </Modal>

      {/* About Modal */}
      <Modal
        isOpen={activeSection === "about"}
        onClose={() => setActiveSection(null)}
        title="About ElderCare OS"
      >
        <div className="space-y-3 text-xs">
          <div className="p-3 rounded-xl border border-[#DCE4EA] dark:border-slate-800 flex items-center justify-between">
            <span className="font-semibold text-[#172B3A] dark:text-slate-100">Platform Version</span>
            <Badge variant="default">ElderCare OS 2.0 (Stage 4G)</Badge>
          </div>
          <div className="p-3 rounded-xl border border-[#DCE4EA] dark:border-slate-800 flex items-center justify-between">
            <span className="font-semibold text-[#172B3A] dark:text-slate-100 flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-[#168C83]" /> Live Health Probe
            </span>
            {healthInfo ? (
              <Badge variant={healthInfo.status === "ok" ? "success" : "warning"}>
                {healthInfo.status.toUpperCase()}
                {typeof healthInfo.latencyMs === "number" ? ` (${healthInfo.latencyMs}ms)` : ""}
              </Badge>
            ) : (
              <span className="text-[#556B7A]">Checking...</span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#168C83]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Responsive Web PWA + Capacitor Android Ready</span>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmLogoutAllOpen}
        onClose={() => setConfirmLogoutAllOpen(false)}
        onConfirm={handleRevokeAll}
        loading={revokingAll}
        title="Sign Out All Devices?"
        description="This immediately revokes every active browser and Android session associated with your account."
        confirmLabel="Revoke All Sessions"
        destructive
      />
    </AppShell>
  );
}
