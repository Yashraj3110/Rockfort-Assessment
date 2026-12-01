import { useEffect, useState } from "react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";

interface Campaign {
  id: number;
  name: string;
  outbound_number: string;
  status: string;
  total_contacts: number;
  contacts_count: number;
  created_at: string;
  organization?: { id: number; name: string };
  agent?: { id: number; name: string };
}

interface Organization {
  id: number;
  name: string;
}

interface Agent {
  id: number;
  name: string;
  organization_id: number;
  status: string;
}

export default function Campaigns() {
  const navigate = useNavigate();

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  // Search and filters
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filterOrganization, setFilterOrganization] = useState("");
  const [filterAgent, setFilterAgent] = useState("");
  const [filterAgents, setFilterAgents] = useState<Agent[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalCampaigns, setTotalCampaigns] = useState(0);
  const [perPage, setPerPage] = useState(15);

  // Create campaign modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState({
    name: "",
    organization_id: "",
    ai_agent_id: "",
    outbound_number: "",
  });

  // Count active advanced filters
  const activeFilterCount = [
    filterOrganization,
    filterAgent,
    startDate,
    endDate,
  ].filter(Boolean).length;

  // Fetch campaign history
  const fetchCampaigns = async () => {
    try {
      setLoading(true);

      const response = await api.get("/campaigns", {
        params: {
          search: search || undefined,
          status: status || undefined,
          organization_id: filterOrganization || undefined,
          ai_agent_id: filterAgent || undefined,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          page: currentPage,
          per_page: perPage,
        },
      });

      const result = response.data.campaigns;

      setCampaigns(result?.data || []);
      setLastPage(result?.last_page || 1);
      setTotalCampaigns(result?.total || 0);
    } catch (error) {
      console.error("Failed to fetch campaigns:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch organizations
  const fetchOrganizations = async () => {
    try {
      const response = await api.get("/organizations");
      setOrganizations(response.data.data || []);
    } catch (error) {
      console.error("Failed to load organizations:", error);
    }
  };

  // Fetch agents for advanced filters
  const fetchFilterAgents = async (organizationId: string) => {
    setFilterAgent("");
    setFilterAgents([]);

    if (!organizationId) return;

    try {
      const response = await api.get("/agents", {
        params: { organization_id: organizationId },
      });

      setFilterAgents(response.data.data || []);
    } catch (error) {
      console.error("Failed to load filter agents:", error);
    }
  };

  // Clear advanced filters
  const clearAllFilters = () => {
    setSearch("");
    setStatus("");
    setFilterOrganization("");
    setFilterAgent("");
    setFilterAgents([]);
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
    setShowFilters(false);
  };

  // Apply filters
  const applyFilters = () => {
    setCurrentPage(1);
    setShowFilters(false);
  };

  // Open create campaign modal
  const openCreateModal = async () => {
    setFormError("");

    setForm({
      name: "",
      organization_id: "",
      ai_agent_id: "",
      outbound_number: "",
    });

    setAgents([]);

    try {
      if (organizations.length === 0) {
        await fetchOrganizations();
      }

      setShowCreateModal(true);
    } catch (error) {
      console.error(error);
      setFormError("Unable to load organizations.");
    }
  };

  // Organization change in create modal
  const handleOrganizationChange = async (organizationId: string) => {
    setForm((prev) => ({
      ...prev,
      organization_id: organizationId,
      ai_agent_id: "",
    }));

    setAgents([]);

    if (!organizationId) return;

    try {
      const response = await api.get("/agents", {
        params: { organization_id: organizationId },
      });

      setAgents(response.data.data || []);
    } catch (error) {
      console.error(error);
      setFormError("Unable to load agents.");
    }
  };

  // Create campaign
  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    try {
      setSaving(true);

      await api.post("/campaigns", {
        ...form,
        organization_id: Number(form.organization_id),
        ai_agent_id: Number(form.ai_agent_id),
      });

      setShowCreateModal(false);
      setCurrentPage(1);
      fetchCampaigns();
    } catch (error: any) {
      setFormError(
        error.response?.data?.message || "Unable to create campaign.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Fetch data on filter and pagination changes
  useEffect(() => {
    fetchCampaigns();
  }, [
    search,
    status,
    filterOrganization,
    filterAgent,
    startDate,
    endDate,
    currentPage,
    perPage,
  ]);

  // Load organizations once
  useEffect(() => {
    fetchOrganizations();
  }, []);

  // Status badge styling
  const getStatusClass = (value: string) => {
    const classes: Record<string, string> = {
      draft: "bg-label-secondary",
      queued: "bg-label-info",
      running: "bg-label-success",
      paused: "bg-label-warning",
      stopped: "bg-label-danger",
      completed: "bg-label-primary",
      failed: "bg-label-danger",
    };

    return classes[value] || "bg-label-secondary";
  };

  return (
    <div className="container-fluid">
      {/* Page heading */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="mb-1">Campaigns</h4>
          <p className="text-muted mb-0">
            Manage outbound calling campaigns and contacts.
          </p>
        </div>

        <button className="btn btn-primary" onClick={openCreateModal}>
          <i className="bx bx-plus me-1"></i>
          Create Campaign
        </button>
      </div>

      {/* Campaign listing */}
      <div className="card">
        <div className="card-body">
          {/* Search and filter controls */}
          <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
            <div className="flex-grow-1" style={{ minWidth: "220px" }}>
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bx bx-search"></i>
                </span>

                <input
                  type="text"
                  className="form-control"
                  placeholder="Search campaign name..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>

            <div style={{ minWidth: "160px" }}>
              <select
                className="form-select"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="queued">Queued</option>
                <option value="running">Running</option>
                <option value="paused">Paused</option>
                <option value="stopped">Stopped</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <button
              className={`btn ${
                activeFilterCount > 0 ? "btn-primary" : "btn-outline-secondary"
              }`}
              onClick={() => setShowFilters(true)}
            >
              <i className="bx bx-filter-alt me-1"></i>
              Filters
              {activeFilterCount > 0 && (
                <span className="badge bg-white text-primary ms-2">
                  {activeFilterCount}
                </span>
              )}
              <i className="bx bx-chevron-down ms-1"></i>
            </button>

            {(search || status || activeFilterCount > 0) && (
              <button
                className="btn btn-sm btn-outline-danger"
                onClick={clearAllFilters}
              >
                <i className="bx bx-x me-1"></i>
                Clear All
              </button>
            )}
          </div>

          {/* Active filter summary */}
          {activeFilterCount > 0 && (
            <div className="d-flex flex-wrap gap-2 mb-3">
              {filterOrganization && (
                <span className="badge bg-label-primary">
                  Organization:{" "}
                  {organizations.find(
                    (org) => String(org.id) === filterOrganization,
                  )?.name || filterOrganization}
                </span>
              )}

              {filterAgent && (
                <span className="badge bg-label-info">
                  Agent:{" "}
                  {filterAgents.find(
                    (agent) => String(agent.id) === filterAgent,
                  )?.name || filterAgent}
                </span>
              )}

              {startDate && (
                <span className="badge bg-label-secondary">
                  From: {startDate}
                </span>
              )}

              {endDate && (
                <span className="badge bg-label-secondary">To: {endDate}</span>
              )}
            </div>
          )}

          {/* Campaign table */}
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Organization</th>
                  <th>AI Agent</th>
                  <th>Outbound Number</th>
                  <th>Contacts</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-4">
                      <div className="spinner-border spinner-border-sm me-2"></div>
                      Loading campaigns...
                    </td>
                  </tr>
                ) : campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-4 text-muted">
                      No campaigns found.
                    </td>
                  </tr>
                ) : (
                  campaigns.map((campaign) => (
                    <tr key={campaign.id}>
                      <td>
                        <strong>{campaign.name}</strong>
                      </td>

                      <td>{campaign.organization?.name || "-"}</td>

                      <td>{campaign.agent?.name || "-"}</td>

                      <td>{campaign.outbound_number}</td>

                      <td>
                        {campaign.contacts_count ?? campaign.total_contacts}
                      </td>

                      <td>
                        <span
                          className={`badge ${getStatusClass(campaign.status)}`}
                        >
                          {campaign.status}
                        </span>
                      </td>

                      <td>
                        {new Date(campaign.created_at).toLocaleDateString()}
                      </td>

                      <td className="text-end">
                        <button
                          className="btn btn-sm btn-icon btn-outline-primary"
                          title="View Campaign"
                          onClick={() => navigate(`/campaigns/${campaign.id}`)}
                        >
                          <i className="bx bx-show"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="d-flex flex-wrap justify-content-between align-items-center mt-3 gap-3">
            <div className="d-flex align-items-center gap-2">
              <small className="text-muted">Rows per page:</small>

              <select
                className="form-select form-select-sm"
                style={{ width: "75px" }}
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>

              <small className="text-muted">
                Total: {totalCampaigns} campaigns
              </small>
            </div>

            <div className="d-flex align-items-center gap-2">
              <button
                className="btn btn-sm btn-outline-secondary"
                disabled={currentPage <= 1 || loading}
                onClick={() => setCurrentPage((prev) => prev - 1)}
              >
                <i className="bx bx-chevron-left"></i>
                Previous
              </button>

              <span className="small text-muted">
                Page {currentPage} of {lastPage}
              </span>

              <button
                className="btn btn-sm btn-outline-secondary"
                disabled={currentPage >= lastPage || loading}
                onClick={() => setCurrentPage((prev) => prev + 1)}
              >
                Next
                <i className="bx bx-chevron-right"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Advanced filter modal */}
      {showFilters && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <div>
                  <h5 className="modal-title mb-0">Campaign Filters</h5>
                  <small className="text-muted">
                    Narrow down your campaign history.
                  </small>
                </div>

                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowFilters(false)}
                ></button>
              </div>

              <div className="modal-body">
                {/* Organization */}
                <div className="mb-3">
                  <label className="form-label">Organization</label>

                  <select
                    className="form-select"
                    value={filterOrganization}
                    onChange={(e) => {
                      const value = e.target.value;
                      setFilterOrganization(value);
                      setCurrentPage(1);
                      fetchFilterAgents(value);
                    }}
                  >
                    <option value="">All Organizations</option>

                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* AI Agent */}
                <div className="mb-3">
                  <label className="form-label">AI Agent</label>

                  <select
                    className="form-select"
                    value={filterAgent}
                    disabled={!filterOrganization}
                    onChange={(e) => {
                      setFilterAgent(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="">All Agents</option>

                    {filterAgents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name}
                      </option>
                    ))}
                  </select>

                  {!filterOrganization && (
                    <small className="text-muted">
                      Select an organization first.
                    </small>
                  )}
                </div>

                {/* Date range */}
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Start Date</label>

                    <input
                      type="date"
                      className="form-control"
                      value={startDate}
                      max={endDate || undefined}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setCurrentPage(1);
                      }}
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label">End Date</label>

                    <input
                      type="date"
                      className="form-control"
                      value={endDate}
                      min={startDate || undefined}
                      onChange={(e) => {
                        setEndDate(e.target.value);
                        setCurrentPage(1);
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer justify-content-between">
                <button
                  className="btn btn-outline-danger"
                  onClick={() => {
                    setFilterOrganization("");
                    setFilterAgent("");
                    setFilterAgents([]);
                    setStartDate("");
                    setEndDate("");
                    setCurrentPage(1);
                  }}
                >
                  Clear Advanced Filters
                </button>

                <button className="btn btn-primary" onClick={applyFilters}>
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create campaign modal */}
      {showCreateModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={handleCreateCampaign}>
                <div className="modal-header">
                  <h5 className="modal-title">Create Campaign</h5>

                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowCreateModal(false)}
                  ></button>
                </div>

                <div className="modal-body">
                  {formError && (
                    <div className="alert alert-danger">{formError}</div>
                  )}

                  <div className="mb-3">
                    <label className="form-label">Campaign Name</label>

                    <input
                      type="text"
                      className="form-control"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Organization</label>

                    <select
                      className="form-select"
                      required
                      value={form.organization_id}
                      onChange={(e) => handleOrganizationChange(e.target.value)}
                    >
                      <option value="">Select Organization</option>

                      {organizations.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">AI Agent</label>

                    <select
                      className="form-select"
                      required
                      value={form.ai_agent_id}
                      disabled={!form.organization_id}
                      onChange={(e) =>
                        setForm({ ...form, ai_agent_id: e.target.value })
                      }
                    >
                      <option value="">Select AI Agent</option>

                      {agents.map((agent) => (
                        <option key={agent.id} value={agent.id}>
                          {agent.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Outbound Number</label>

                    <input
                      type="text"
                      className="form-control"
                      placeholder="+919876543210"
                      required
                      value={form.outbound_number}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          outbound_number: e.target.value,
                        })
                      }
                    />

                    <small className="text-muted">
                      Use international E.164 format.
                    </small>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowCreateModal(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={saving}
                  >
                    {saving ? "Creating..." : "Create Campaign"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
