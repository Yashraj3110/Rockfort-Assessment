import { useEffect, useState } from "react";
import api from "../services/api";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import {
  Building2,
  Bot,
  PhoneCall,
  IndianRupee,
  ArrowUpRight,
  CalendarDays,
  Activity,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

interface DashboardSummary {
  active_organizations: number;
  inactive_organizations: number;
  active_agents: number;
  calls_this_month: number;
  revenue_this_month: string | number;
  cost_this_month: string | number;
  profit_this_month: string | number;
}

interface MonthlyFinance {
  month: string;
  revenue: number;
  cost: number;
}

interface RecentTransaction {
  id: number;
  call_id: string;
  duration: number;
  platform_cost: string | number;
  organization_revenue: string | number;
  profit: string | number;
  status: "completed" | "failed" | "unanswered" | "declined";
  started_at: string | null;
  created_at: string;
  organization: {
    id: number;
    name: string;
  } | null;
  ai_agent: {
    id: number;
    name: string;
  } | null;
}

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [monthlyFinance, setMonthlyFinance] = useState<MonthlyFinance[]>([]);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  const [recentTransactions, setRecentTransactions] = useState<
    RecentTransaction[]
  >([]);

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const getLocalDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Default start date: first day of current month.
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(1);

    return getLocalDate(date);
  });

  // Default end date: today.
  const [endDate, setEndDate] = useState(() => getLocalDate(new Date()));

  // Applied dates are separate from input dates.
  const [appliedStartDate, setAppliedStartDate] = useState(startDate);
  const [appliedEndDate, setAppliedEndDate] = useState(endDate);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setDashboardError("");

        const dateParams = {
          start_date: appliedStartDate,
          end_date: appliedEndDate,
        };

        const [summaryResponse, financeResponse, transactionsResponse] =
          await Promise.all([
            api.get("/dashboard/summary", {
              params: dateParams,
            }),

            api.get("/dashboard/monthly-finance", {
              params: dateParams,
            }),

            api.get("/dashboard/recent-transactions", {
              params: dateParams,
            }),
          ]);

        setSummary(summaryResponse.data.summary);
        setMonthlyFinance(financeResponse.data.chart);
        setRecentTransactions(transactionsResponse.data.transactions);
      } catch (error) {
        console.error("Failed to load dashboard:", error);
        setDashboardError("Unable to load dashboard analytics.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [appliedStartDate, appliedEndDate]);

  const formatMoney = (value: string | number | undefined) =>
    `₹${Number(value ?? 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes}m ${remainingSeconds}s`;
  };

  const formatDateTime = (date: string | null) => {
    if (!date) return "—";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const totalOrganizations =
    (summary?.active_organizations ?? 0) +
    (summary?.inactive_organizations ?? 0);

  const stats = [
    {
      title: "Total Organizations",
      value: loading ? "..." : totalOrganizations,
      description: "Registered businesses",
      icon: Building2,
      color: "blue",
    },
    {
      title: "Active AI Agents",
      value: loading ? "..." : (summary?.active_agents ?? 0),
      description: "Currently active agents",
      icon: Bot,
      color: "purple",
    },
    {
      title: "Calls This Month",
      value: loading ? "..." : (summary?.calls_this_month ?? 0),
      description: "Processed call transactions",
      icon: PhoneCall,
      color: "orange",
    },
    {
      title: "Revenue This Month",
      value: loading ? "..." : formatMoney(summary?.revenue_this_month),
      description: "Organization call revenue",
      icon: IndianRupee,
      color: "green",
    },
    {
      title: "Inactive Organizations",
      value: loading ? "..." : (summary?.inactive_organizations ?? 0),
      description: "Currently inactive",
      icon: Building2,
      color: "orange",
    },
    {
      title: "Platform Cost",
      value: loading ? "..." : formatMoney(summary?.cost_this_month),
      description: "Monthly calling cost",
      icon: TrendingDown,
      color: "purple",
    },
    {
      title: "Net Profit",
      value: loading ? "..." : formatMoney(summary?.profit_this_month),
      description: "Monthly net profit",
      icon: TrendingUp,
      color: "green",
    },
  ];

  return (
    <div className="dashboard-page">
      {/* Dashboard Header */}
      <div className="dashboard-header">
        <div>
          <h2>Dashboard</h2>

          <p>
            Welcome back, {user.name || "Admin"}. Here's what's happening with
            your platform.
          </p>
        </div>

        <div className="dashboard-header-actions">
          <div className="dashboard-date">
            <CalendarDays size={17} />
            {new Date().toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </div>
        </div>
      </div>

      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div>
          <span className="welcome-tag">
            <Activity size={14} />
            PLATFORM OVERVIEW
          </span>

          <h3>Manage your AI calling platform</h3>

          <p>
            Monitor organizations, AI agents, calls and platform financial
            performance from one place.
          </p>
        </div>

        <div className="welcome-icon">
          <PhoneCall size={55} />
        </div>
      </div>

      {/* Statistics */}

      <div className="section-heading">
        <div>
          <h4>Platform Statistics</h4>
          <p>
            Analytics from {appliedStartDate} to {appliedEndDate}
          </p>
        </div>
      </div>

      {/* Dashboard Date Filter */}
      <div className="card border-0 shadow-sm mb-4 dashboard-filter-card">
        <div className="card-body p-3">
          <div className="d-flex flex-column flex-md-row align-items-md-end gap-3">
            <div className="flex-grow-1">
              <label className="form-label small fw-semibold text-secondary mb-1">
                From
              </label>

              <input
                type="date"
                className="form-control form-control-sm"
                value={startDate}
                max={getLocalDate(new Date())}
                onChange={(e) => {
                  const value = e.target.value;
                  setStartDate(value);
                  if (value > endDate) setEndDate(value);
                }}
              />
            </div>

            <div className="flex-grow-1">
              <label className="form-label small fw-semibold text-secondary mb-1">
                To
              </label>

              <input
                type="date"
                className="form-control form-control-sm"
                value={endDate}
                max={getLocalDate(new Date())}
                onChange={(e) => {
                  const value = e.target.value;
                  setEndDate(value);
                  if (value < startDate) setStartDate(value);
                }}
              />
            </div>

            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={
                  loading || !startDate || !endDate || startDate > endDate
                }
                onClick={() => {
                  setAppliedStartDate(startDate);
                  setAppliedEndDate(endDate);
                }}
              >
                Apply filters
              </button>

              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                disabled={loading}
                onClick={() => {
                  const today = new Date();
                  const firstDay = new Date(
                    today.getFullYear(),
                    today.getMonth(),
                    1,
                  );

                  const start = getLocalDate(firstDay);
                  const end = getLocalDate(today);

                  setStartDate(start);
                  setEndDate(end);

                  setAppliedStartDate(start);
                  setAppliedEndDate(end);
                }}
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {dashboardError && (
        <div className="alert alert-danger">{dashboardError}</div>
      )}

      <div className="stats-grid">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={item.title}>
              <div className="stat-card-top">
                <div className={`stat-icon ${item.color}`}>
                  <Icon size={22} />
                </div>

                <ArrowUpRight size={18} className="stat-arrow" />
              </div>

              <div className="stat-info">
                <p>{item.title}</p>
                <h2>{item.value}</h2>
                <span>{item.description}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Monthly Finance Chart */}
      <div className="card mt-4">
        <div className="card-header">
          <h5 className="mb-0">Revenue vs Platform Cost</h5>{" "}
          <small className="text-muted">
            {appliedStartDate} to {appliedEndDate}
          </small>{" "}
        </div>

        <div className="card-body">
          {loading ? (
            <div className="text-center py-5">Loading financial chart...</div>
          ) : monthlyFinance.length === 0 ? (
            <div className="text-center py-5 text-muted">
              No monthly financial data available.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <BarChart
                data={monthlyFinance}
                margin={{
                  top: 10,
                  right: 20,
                  left: 10,
                  bottom: 5,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="month" />

                <YAxis
                  tickFormatter={(value) =>
                    `₹${Number(value).toLocaleString("en-IN")}`
                  }
                />

                <Tooltip formatter={(value) => formatMoney(value as number)} />

                <Legend />

                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill="#696cff"
                  radius={[4, 4, 0, 0]}
                />

                <Bar
                  dataKey="cost"
                  name="Platform Cost"
                  fill="#ff9f43"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent Call Transactions */}
      <div className="card mt-4">
        <div className="card-header d-flex justify-content-between align-items-center">
          <div>
            <h5 className="mb-0">Recent Call Transactions</h5>
            <small className="text-muted">Latest 10 processed calls</small>
          </div>

          <span className="badge bg-label-primary">
            {recentTransactions.length} Calls
          </span>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Call ID</th>
                <th>Organization</th>
                <th>AI Agent</th>
                <th>Status</th>
                <th>Duration</th>
                <th>Revenue</th>
                <th>Cost</th>
                <th>Profit</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-4">
                    Loading transactions...
                  </td>
                </tr>
              ) : recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-muted">
                    No call transactions found.
                  </td>
                </tr>
              ) : (
                recentTransactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>
                      <span className="fw-semibold">{transaction.call_id}</span>
                    </td>

                    <td>{transaction.organization?.name || "Unknown"}</td>

                    <td>{transaction.ai_agent?.name || "Unknown"}</td>

                    <td>
                      <span
                        className={`badge ${
                          transaction.status === "completed"
                            ? "bg-label-success"
                            : transaction.status === "failed"
                              ? "bg-label-danger"
                              : transaction.status === "unanswered"
                                ? "bg-label-warning"
                                : "bg-label-secondary"
                        }`}
                      >
                        {transaction.status}
                      </span>
                    </td>

                    <td>{formatDuration(transaction.duration)}</td>

                    <td className="text-success">
                      {formatMoney(transaction.organization_revenue)}
                    </td>

                    <td className="text-danger">
                      {formatMoney(transaction.platform_cost)}
                    </td>

                    <td className="fw-semibold">
                      {formatMoney(transaction.profit)}
                    </td>

                    <td className="text-nowrap">
                      {formatDateTime(
                        transaction.started_at || transaction.created_at,
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="dashboard-bottom mt-4">
        <div className="dashboard-info-card">
          <div className="info-card-icon">
            <Activity size={21} />
          </div>

          <div>
            <h5>Platform Activity</h5>
            <p>
              {loading
                ? "Loading platform activity..."
                : `${summary?.calls_this_month ?? 0} call transactions recorded this month.`}
            </p>
          </div>
        </div>

        <div className="dashboard-info-card">
          <div className="info-card-icon user-icon">
            <Building2 size={21} />
          </div>

          <div>
            <h5>Account Information</h5>
            <p>{user.email || "Admin account"}</p>

            <span className="role-badge">
              {user.roles?.[0] || "Administrator"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
