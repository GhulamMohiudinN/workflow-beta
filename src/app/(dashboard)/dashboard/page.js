"use client";

import { tr, dateLocale } from "../../../i18n/tr";
import { useEffect, useState } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiCloud,
  FiRefreshCw,
  FiUsers,
  FiZap,
} from "react-icons/fi";
import workspaceAPI from "../../api/workspaceAPI";
import { userAPI } from "../../api/userAPI";
import {
  ActivityFeed } from "../dashboard/ActivityFeed";
import { Button } from "../../../components/Button";
import { DashboardActions } from "./DashboardActions";
import { DashboardMetricCard } from "./DashboardMetricCard";
import { QuickActions } from "./QuickActions";
import { TeamOverview } from "./TeamOverview";

const formatTimeAgo = (dateString) => {
  if (!dateString) return tr("Just now");

  const now = new Date();
  const past = new Date(dateString);
  const diffInMs = now - past;
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInMinutes < 1) return tr("Just now");
  if (diffInMinutes < 60) return tr("{0}m ago", [diffInMinutes]);
  if (diffInHours < 24) return tr("{0}h ago", [diffInHours]);
  if (diffInDays === 1) return tr("Yesterday");

  return past.toLocaleDateString(dateLocale("en-US"), { month: "short", day: "numeric" });
};

const safeCount = (value) => value || 0;

export default function DashboardPage() {
  const [workspace, setWorkspace] = useState(null);
  const [role, setRole] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recentMembers, setRecentMembers] = useState([]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const initDashboard = async () => {
      try {
        setLoading(true);
        setError(null);

        const storedUser = localStorage.getItem("user");
        const storedRole = localStorage.getItem("role");
        const storedWorkspace = localStorage.getItem("workspace");

        setRole(storedRole);
        if (storedUser) setUser(JSON.parse(storedUser));
        if (storedWorkspace) setWorkspace(JSON.parse(storedWorkspace));

        const overviewData = await workspaceAPI.getWorkspaceOverview();
        if (overviewData?.success || overviewData?.isSuccess) {
          setOverview(overviewData);
        } else {
          throw new Error(
            overviewData?.error ||
              overviewData?.message ||
              tr("Failed to fetch overview data"),
          );
        }

        try {
          const usersData = await userAPI.getWorkspaceUsers({ limit: 10 });
          const allUsers =
            usersData?.users || usersData?.members || usersData?.data || [];
          const currentUser = storedUser ? JSON.parse(storedUser) : {};

          setRecentMembers(
            allUsers
              .filter(
                (member) =>
                  member.role !== "admin" &&
                  member.role !== "superadmin" &&
                  member._id !== currentUser._id,
              )
              .slice(0, 3),
          );
        } catch (memberError) {
          console.error("Failed to load workspace members", memberError);
        }
      } catch (dashboardError) {
        console.error("Dashboard initialization error:", dashboardError);
        setError(tr("Unable to load latest dashboard metrics. Please try again."));
      } finally {
        setLoading(false);
      }
    };

    initDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <div className="mb-4 h-11 w-11 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-primary)]" />
        <p className="text-sm font-semibold text-[var(--color-muted)]">{tr("Preparing your command center...")}</p>
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="mx-auto max-w-lg py-12 text-center">
        <div className="app-card p-8">
          <FiAlertCircle className="mx-auto mb-4 h-11 w-11 text-red-500" />
          <h2 className="text-xl font-black text-[var(--color-text)]">{tr("Something went wrong")}</h2>
          <p className="mt-2 text-sm text-[var(--color-muted)]">{error}</p>
          <Button
            onClick={() => window.location.reload()}
            className="mt-6"
            icon={FiRefreshCw}
          >{tr("Retry")}</Button>
        </div>
      </div>
    );
  }

  const membersTotal     = safeCount(overview?.members?.total);
  const activeProcesses  = safeCount(overview?.processes?.active?.total);
  const pendingTasks     = safeCount(overview?.processes?.pending?.total);
  const completedTotal   = safeCount(overview?.processes?.completed?.total);
  // The greeting reads as a person's name, so greet the person. This used to
  // read workspace?.name — a field the workspace model does not have — so it
  // fell through to a hardcoded "Alex" for every user on every workspace.
  const firstName        = (user?.name || "").trim().split(/\s+/)[0];
  const greetingName     = firstName || workspace?.companyName || "there";
  const hour             = new Date().getHours();
  const timeOfDay        = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";

  // Resource Load: ratio of pending work to total workload (0–100), real metric
  const totalWorkload    = activeProcesses + pendingTasks + completedTotal;
  const resourceLoadPct  = totalWorkload > 0
    ? Math.round(((activeProcesses + pendingTasks) / totalWorkload) * 100)
    : 0;

  // Completion rate as a proxy for "system health" (replaces hardcoded 99.98%)
  const completionRate   = totalWorkload > 0
    ? Math.round((completedTotal / totalWorkload) * 100)
    : 0;

  // Derive sparkline values from what we have — a gentle ramp ending at the
  // real current value, so every card renders one consistent line-chart
  // style instead of a mix of bars/progress tracks/lines.
  const buildTrend = (current, steps = 5) =>
    Array.from({ length: steps }, (_, i) => Math.max(0, current - (steps - 1 - i)));

  const memberSparkline    = overview?.members?.trend || buildTrend(membersTotal);
  const workflowSparkline  = overview?.processes?.trend || buildTrend(activeProcesses);
  const completionSparkline = buildTrend(completionRate);
  const resourceSparkline   = buildTrend(resourceLoadPct);

  const activities = overview?.recentActivities?.length > 0
    ? overview.recentActivities
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-black text-[var(--color-text)]">{tr("Command Center Overview")}</h1>
          <p className="mt-1 text-sm font-medium text-[var(--color-muted)]">{tr("{0}, {1}. Here is what is happening in your workspace today.", [timeOfDay === "morning" ? tr("Good morning") : timeOfDay === "afternoon" ? tr("Good afternoon") : tr("Good evening"), greetingName === "there" ? tr("there") : greetingName])}</p>
        </div>
        <DashboardActions role={role} />
      </div>

      {overview?.fallback && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">{tr("Limited metrics are shown because your role cannot access the full workspace overview endpoint.")}</div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardMetricCard
          title={tr("Total Members")}
          value={membersTotal.toLocaleString()}
          detail={membersTotal > 0 ? tr(membersTotal !== 1 ? "{0} workspace members" : "{0} workspace member", [membersTotal]) : tr("No members yet")}
          icon={FiUsers}
          tone="primary"
          chart="line"
          chartValues={memberSparkline}
        />
        <DashboardMetricCard
          title={tr("Active Workflows")}
          value={activeProcesses}
          detail={tr(pendingTasks !== 1 ? "{0} pending tasks" : "{0} pending task", [pendingTasks])}
          icon={FiZap}
          tone="secondary"
          chart="line"
          chartValues={workflowSparkline}
        />
        <DashboardMetricCard
          title={tr("Completion Rate")}
          value={`${completionRate}%`}
          detail={tr(completedTotal !== 1 ? "{0} completed processes" : "{0} completed process", [completedTotal])}
          icon={FiCheckCircle}
          tone="success"
          chart="line"
          chartValues={completionSparkline}
        />
        <DashboardMetricCard
          title={tr("Resource Load")}
          value={`${resourceLoadPct}%`}
          detail={resourceLoadPct > 75 ? tr("High load") : resourceLoadPct > 40 ? tr("Moderate") : tr("Capacity available")}
          icon={FiCloud}
          tone="warning"
          chart="line"
          chartValues={resourceSparkline}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <ActivityFeed activities={activities} formatTimeAgo={formatTimeAgo} />
        <div className="space-y-5">
          <QuickActions />
          <TeamOverview members={recentMembers} totalMembers={membersTotal} />
        </div>
      </div>
    </div>
  );
}
