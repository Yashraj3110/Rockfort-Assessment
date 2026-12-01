import { useEffect, useState } from "react";
import { Search, SlidersHorizontal, ChevronDown } from "lucide-react";
import api from "../services/api";

interface CallTransaction {
  id: number;
  call_id: string;
  duration: number;
  platform_cost: string | number;
  organization_revenue: string | number;
  profit: string | number;
  status: string;
  created_at: string;
  organization: { id: number; name: string };
  ai_agent: { id: number; name: string };
}
interface FinanceSummary {
  total_calls: number;
  total_revenue: string | number;
  total_cost: string | number;
  net_profit: string | number;
  loss_calls: number;
  profitable_calls: number;
}
interface OrganizationFinance {
  id: number;
  name: string;
  total_calls: number;
  total_revenue: string | number;
  total_cost: string | number;
  net_profit: string | number;
  profit_margin: string | number;
}
export default function Finance() {
  const [transactions, setTransactions] = useState<CallTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [search, setSearch] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [agentId, setAgentId] = useState("");
  const [status, setStatus] = useState("");
  const [profitType, setProfitType] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [organizationFinances, setOrganizationFinances] = useState<
    OrganizationFinance[]
  >([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [organizationPage, setOrganizationPage] = useState(1);
  const [organizationLastPage, setOrganizationLastPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const activeFilterCount = [
    organizationId,
    agentId,
    status,
    profitType,
    dateFrom,
    dateTo,
  ].filter(Boolean).length;
  const fetchTransactions = async () => {
    setLoading(true);

    try {
      const response = await api.get("/call-transactions", {
        params: {
          search: search || undefined,
          organization_id: organizationId || undefined,
          ai_agent_id: agentId || undefined,
          status: status || undefined,
          profit_type: profitType || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          page: currentPage,
        },
      });

      setTransactions(response.data.data);
      setLastPage(response.data.last_page);
    } catch (error) {
      console.error("Failed to load transactions:", error);
    } finally {
      setLoading(false);
    }
  };
  const fetchSummary = async () => {
    try {
      const response = await api.get("/call-transactions/summary", {
        params: {
          search: search || undefined,
          organization_id: organizationId || undefined,
          ai_agent_id: agentId || undefined,
          status: status || undefined,
          profit_type: profitType || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        },
      });

      setSummary(response.data.summary);
    } catch (error) {
      console.error("Failed to load finance summary:", error);
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get("/call-transactions/export", {
        params: {
          search: search || undefined,
          organization_id: organizationId || undefined,
          ai_agent_id: agentId || undefined,
          status: status || undefined,
          profit_type: profitType || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: "text/csv" }),
      );

      const link = document.createElement("a");
      link.href = url;
      link.download = "finance-transactions.csv";
      link.click();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("CSV export failed:", error);
      alert("Unable to export transactions.");
    }
  };

  const fetchOrganizationSummary = async () => {
    try {
      const response = await api.get(
        "/call-transactions/organization-summary",
        {
          params: {
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
            page: organizationPage,
          },
        },
      );

      setOrganizationFinances(response.data.data);
      setOrganizationLastPage(response.data.last_page);
    } catch (error) {
      console.error("Failed to fetch organization summary:", error);
    }
  };
  useEffect(() => {
    fetchTransactions();
    fetchSummary();
  }, [
    search,
    organizationId,
    agentId,
    status,
    profitType,
    dateFrom,
    dateTo,
    currentPage,
  ]);

  useEffect(() => {
    fetchOrganizationSummary();
  }, [dateFrom, dateTo, organizationPage]);

  useEffect(() => {
    setOrganizationPage(1);
  }, [dateFrom, dateTo]);
  const clearFilters = () => {
    setSearch("");
    setOrganizationId("");
    setAgentId("");
    setStatus("");
    setProfitType("");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
    setOrganizationPage(1);
  };
  const formatMoney = (value: string | number) =>
    `₹${Number(value).toFixed(2)}`;

  return (
    <div className="container-fluid">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">Finance &amp; Call Transactions</h3>
          <p className="text-muted mb-0">
            Track platform costs, organization revenue and profit/loss.
          </p>
        </div>
        <button className="btn btn-outline-secondary" onClick={handleExport}>
          <i className="bi bi-download me-2"></i>Export CSV
        </button>
      </div>
      <div className="row g-3 mb-4">
        {[
          {
            title: "Total Calls",
            value: summary?.total_calls ?? 0,
          },
          {
            title: "Total Revenue",
            value: `₹${Number(summary?.total_revenue ?? 0).toFixed(2)}`,
          },
          {
            title: "Platform Cost",
            value: `₹${Number(summary?.total_cost ?? 0).toFixed(2)}`,
          },
          {
            title: "Net Profit",
            value: `₹${Number(summary?.net_profit ?? 0).toFixed(2)}`,
          },
          {
            title: "Loss-making Calls",
            value: summary?.loss_calls ?? 0,
          },
        ].map((card) => (
          <div className="col-12 col-sm-6 col-xl" key={card.title}>
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <p className="small fw-semibold text-secondary mb-2">
                  {card.title}
                </p>
                <h4 className="fw-bold mb-0">{card.value}</h4>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <div className="d-flex flex-column flex-md-row align-items-md-center gap-2">
            <div className="flex-grow-1">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0">
                  <Search size={16} className="text-secondary" />
                </span>
                <input
                  className="form-control form-control-sm border-start-0 ps-0"
                  placeholder="Search call ID..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${showFilters || activeFilterCount ? "btn-primary" : "btn-outline-secondary"} d-inline-flex align-items-center justify-content-center gap-2`}
              aria-expanded={showFilters}
              onClick={() => setShowFilters((visible) => !visible)}
            >
              <SlidersHorizontal size={15} />
              Filters{activeFilterCount ? ` (${activeFilterCount})` : ""}
              <ChevronDown
                size={14}
                style={{
                  transform: showFilters ? "rotate(180deg)" : undefined,
                  transition: "transform 150ms ease",
                }}
              />
            </button>
            {activeFilterCount > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-link text-secondary p-0 text-decoration-none"
                onClick={clearFilters}
              >
                Clear all
              </button>
            )}
          </div>
          {showFilters && (
            <div className="row g-2 align-items-end border-top mt-3 pt-3">
              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label small fw-semibold text-secondary mb-1">
                  Organization ID
                </label>
                <input
                  className="form-control form-control-sm"
                  type="number"
                  min="1"
                  placeholder="Organization ID"
                  value={organizationId}
                  onChange={(e) => {
                    setOrganizationId(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>

              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label small fw-semibold text-secondary mb-1">
                  AI Agent ID
                </label>
                <input
                  className="form-control form-control-sm"
                  type="number"
                  min="1"
                  placeholder="Agent ID"
                  value={agentId}
                  onChange={(e) => {
                    setAgentId(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>

              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label small fw-semibold text-secondary mb-1">
                  Status
                </label>
                <select
                  className="form-select form-select-sm"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="">All statuses</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed</option>
                  <option value="unanswered">Unanswered</option>
                  <option value="declined">Declined</option>
                </select>
              </div>

              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label small fw-semibold text-secondary mb-1">
                  Result
                </label>
                <select
                  className="form-select form-select-sm"
                  value={profitType}
                  onChange={(e) => {
                    setProfitType(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="">All results</option>
                  <option value="profit">Profit</option>
                  <option value="loss">Loss</option>
                  <option value="break_even">Break even</option>
                </select>
              </div>

              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label small fw-semibold text-secondary mb-1">
                  From
                </label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>

              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label small fw-semibold text-secondary mb-1">
                  To
                </label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Call ID</th>
                <th>Organization</th>
                <th>AI Agent</th>
                <th>Duration</th>
                <th>Platform Cost</th>
                <th>Revenue</th>
                <th>Profit / Loss</th>
                <th>Status</th>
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
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-4">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                transactions.map((item) => {
                  const profit = Number(item.profit);

                  return (
                    <tr key={item.id}>
                      <td>{item.call_id}</td>
                      <td>{item.organization?.name || "-"}</td>
                      <td>{item.ai_agent?.name || "-"}</td>
                      <td>{item.duration}s</td>
                      <td>{formatMoney(item.platform_cost)}</td>
                      <td>{formatMoney(item.organization_revenue)}</td>
                      <td>
                        <span
                          className={
                            profit >= 0
                              ? "text-success fw-semibold"
                              : "text-danger fw-semibold"
                          }
                        >
                          {profit >= 0 ? "+" : ""}
                          {formatMoney(profit)}
                        </span>
                      </td>
                      <td>
                        <span className="badge bg-secondary">
                          {item.status}
                        </span>
                      </td>
                      <td>{new Date(item.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="card-footer d-flex justify-content-between align-items-center">
          <span className="small text-muted">
            Page {currentPage} of {lastPage}
          </span>

          <div className="d-flex gap-2">
            <button
              className="btn btn-sm btn-outline-secondary"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((page) => page - 1)}
            >
              Previous
            </button>

            <button
              className="btn btn-sm btn-outline-secondary"
              disabled={currentPage >= lastPage}
              onClick={() => setCurrentPage((page) => page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>
      <div className="mt-4 mb-3">
        <h5 className="fw-bold mb-1">Organization-wise Financial Summary</h5>
        <p className="small text-muted mb-0">
          Revenue, platform cost and profit by organization.
        </p>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Organization</th>
                <th>Total Calls</th>
                <th>Revenue</th>
                <th>Platform Cost</th>
                <th>Net Profit</th>
                <th>Profit Margin</th>
              </tr>
            </thead>

            <tbody>
              {organizationFinances.length > 0 ? (
                organizationFinances.map((org) => (
                  <tr key={org.id}>
                    <td>{org.name}</td>
                    <td>{org.total_calls}</td>
                    <td>{formatMoney(org.total_revenue)}</td>
                    <td>{formatMoney(org.total_cost)}</td>
                    <td>{formatMoney(org.net_profit)}</td>
                    <td>{Number(org.profit_margin).toFixed(2)}%</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center">
                    No organization financial data found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <div className="card-footer d-flex justify-content-between align-items-center">
            <span className="small text-muted">
              Page {organizationPage} of {organizationLastPage}
            </span>

            <div className="d-flex gap-2">
              <button
                className="btn btn-sm btn-outline-secondary"
                disabled={organizationPage <= 1}
                onClick={() => setOrganizationPage((page) => page - 1)}
              >
                Previous
              </button>

              <button
                className="btn btn-sm btn-outline-secondary"
                disabled={organizationPage >= organizationLastPage}
                onClick={() => setOrganizationPage((page) => page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>{" "}
      </div>
    </div>
  );
}
