import { useEffect, useState } from "react";
import { Search, Bot, RefreshCw, ChevronDown, SlidersHorizontal } from "lucide-react";
import api from "../services/api";

interface Agent {
  id: number;
  organization_id: number;
  name: string;
  phone_number: string | null;
  direction: "inbound" | "outbound";
  connection_type: "sip" | "web";
  voice: string | null;
  languages: string[] | null;
  call_transfer_enabled: boolean;
  call_transfer_number: string | null;
  outbound_number: string | null;
  status: "active" | "inactive";
  description: string | null;
  organization?: {
    id: number;
    name: string;
  };
}

interface Organization {
  id: number;
  name: string;
}

export default function Agents() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [direction, setDirection] = useState("");
  const [connectionType, setConnectionType] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState({
    organization_id: "",
    name: "",
    phone_number: "",
    direction: "inbound",
    connection_type: "web",
    voice: "",
    languages: ["English"],
    call_transfer_enabled: false,
    call_transfer_number: "",
    outbound_number: "",
    status: "active",
    description: "",
  });

  const fetchAgents = async () => {
    try {
      setLoading(true);

      const response = await api.get("/agents", {
        params: {
          search,
          status,
          direction,
          connection_type: connectionType,
          organization_id: organizationId,
          page: currentPage,
        },
      });

      setAgents(response.data.data);
      setCurrentPage(response.data.current_page);
      setLastPage(response.data.last_page);
      setTotal(response.data.total);
    } catch (error) {
      console.error("Failed to load agents:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOrganizations = async () => {
    try {
      const response = await api.get("/organizations");
      setOrganizations(response.data.data);
    } catch (error) {
      console.error("Failed to load organizations:", error);
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get("/agents/export", {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");

      link.href = url;
      link.setAttribute("download", "ai-agents.csv");

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("CSV export failed:", error);
      alert("Unable to export AI Agents.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);

      const payload = {
        ...form,
        organization_id: Number(form.organization_id),
      };

      if (editingId) {
        await api.put(`/agents/${editingId}`, payload);
      } else {
        await api.post("/agents", payload);
      }

      setShowModal(false);
      resetForm();
      fetchAgents();

      setForm({
        organization_id: "",
        name: "",
        phone_number: "",
        direction: "inbound",
        connection_type: "web",
        voice: "",
        languages: ["English"],
        call_transfer_enabled: false,
        call_transfer_number: "",
        outbound_number: "",
        status: "active",
        description: "",
      });

      fetchAgents();
    } catch (error: any) {
      console.error("Agent creation failed:", error);

      alert(error.response?.data?.message || "Failed to create AI agent.");
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setForm({
      organization_id: "",
      name: "",
      phone_number: "",
      direction: "inbound",
      connection_type: "web",
      voice: "",
      languages: ["English"],
      call_transfer_enabled: false,
      call_transfer_number: "",
      outbound_number: "",
      status: "active",
      description: "",
    });
    setEditingId(null);
  };

  const handleEdit = (agent: Agent) => {
    setEditingId(agent.id);

    setForm({
      organization_id: String(agent.organization_id),
      name: agent.name,
      phone_number: agent.phone_number || "",
      direction: agent.direction,
      connection_type: agent.connection_type,
      voice: agent.voice || "",
      languages: agent.languages || ["English"],
      call_transfer_enabled: agent.call_transfer_enabled,
      call_transfer_number: agent.call_transfer_number || "",
      outbound_number: agent.outbound_number || "",
      status: agent.status,
      description: agent.description || "",
    });

    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this AI agent?")) {
      return;
    }

    try {
      await api.delete(`/agents/${id}`);
      fetchAgents();
    } catch (error) {
      console.error("Agent deletion failed:", error);
      alert("Unable to delete agent.");
    }
  };

  const handleStatusChange = async (agent: Agent) => {
    const newStatus = agent.status === "active" ? "inactive" : "active";

    try {
      await api.patch(`/agents/${agent.id}/status`, {
        status: newStatus,
      });

      fetchAgents();
    } catch (error) {
      console.error("Status update failed:", error);
      alert("Unable to update agent status.");
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, []);

  useEffect(() => {
    fetchAgents();
  }, [search, status, direction, connectionType, organizationId]);

  const activeFilterCount = [status, direction, connectionType, organizationId].filter(Boolean).length;

  return (
    <div className="agents-page">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">AI Agents</h3>
          <p className="text-muted mb-0">
            Manage AI calling agents across organizations.
          </p>
        </div>
        <div>
          <button
            className="btn btn-outline-success me-2"
            onClick={handleExport}
          >
            <i className="bi bi-download me-1"></i>
            Export CSV
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
          >
            <Bot size={17} className="me-2" />
            Add Agent
          </button>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="d-flex flex-column flex-md-row align-items-md-center gap-2 mb-3">
            <div className="flex-grow-1">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0">
                  <Search size={16} className="text-secondary" />
                </span>
                <input
                  className="form-control form-control-sm border-start-0 ps-0"
                  placeholder="Search agent name or phone..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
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
              <ChevronDown size={14} style={{ transform: showFilters ? "rotate(180deg)" : undefined, transition: "transform 150ms ease" }} />
            </button>
            {activeFilterCount > 0 && (
              <button type="button" className="btn btn-sm btn-link text-secondary p-0 text-decoration-none" onClick={() => { setStatus(""); setDirection(""); setConnectionType(""); setOrganizationId(""); setCurrentPage(1); }}>
                Clear all
              </button>
            )}
          </div>

          {showFilters && (
            <div className="row g-2 mb-3 border-top pt-3">
              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label small fw-semibold text-secondary mb-1">Organization</label>
                <select className="form-select form-select-sm" value={organizationId} onChange={(e) => { setOrganizationId(e.target.value); setCurrentPage(1); }}>
                  <option value="">All Organizations</option>
                  {organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
                </select>
              </div>
              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label small fw-semibold text-secondary mb-1">Status</label>
                <select className="form-select form-select-sm" value={status} onChange={(e) => { setStatus(e.target.value); setCurrentPage(1); }}>
                  <option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label small fw-semibold text-secondary mb-1">Direction</label>
                <select className="form-select form-select-sm" value={direction} onChange={(e) => { setDirection(e.target.value); setCurrentPage(1); }}>
                  <option value="">All Directions</option><option value="inbound">Inbound</option><option value="outbound">Outbound</option>
                </select>
              </div>
              <div className="col-12 col-sm-6 col-lg-3">
                <label className="form-label small fw-semibold text-secondary mb-1">Connection</label>
                <select className="form-select form-select-sm" value={connectionType} onChange={(e) => { setConnectionType(e.target.value); setCurrentPage(1); }}>
                  <option value="">All Connections</option><option value="sip">SIP</option><option value="web">Web</option>
                </select>
              </div>
            </div>
          )}

          <div className="d-flex justify-content-end mb-3">
            <button
              className="btn btn-outline-secondary btn-sm"
              onClick={fetchAgents}
            >
              <RefreshCw size={15} className="me-2" />
              Refresh
            </button>
          </div>

          <div className="table-responsive">
            <table className="table align-middle">
              <thead className="table-light">
                <tr>
                  <th>Agent</th>
                  <th>Organization</th>
                  <th>Direction</th>
                  <th>Connection</th>
                  <th>Voice / Language</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5">
                      Loading agents...
                    </td>
                  </tr>
                ) : agents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5">
                      <Bot size={30} className="text-muted mb-2" />
                      <p className="text-muted mb-0">No AI agents found.</p>
                    </td>
                  </tr>
                ) : (
                  agents.map((agent) => (
                    <tr key={agent.id}>
                      <td>
                        <strong>{agent.name}</strong>
                        <div className="small text-muted">
                          {agent.phone_number || "No phone number"}
                        </div>
                      </td>
                      <td>{agent.organization?.name || "—"}</td>
                      <td>
                        <span className="badge bg-info-subtle text-info">
                          {agent.direction}
                        </span>
                      </td>
                      <td>{agent.connection_type.toUpperCase()}</td>
                      <td>
                        {agent.voice || "—"}
                        <div className="small text-muted">
                          {agent.languages?.join(", ") || "-"}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            agent.status === "active"
                              ? "bg-success-subtle text-success"
                              : "bg-secondary-subtle text-secondary"
                          }`}
                        >
                          {agent.status}
                        </span>
                      </td>

                      <td className="text-end">
                        <div className="d-flex justify-content-end gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleEdit(agent)}
                          >
                            Edit
                          </button>

                          <button
                            className="btn btn-sm btn-outline-warning"
                            onClick={() => handleStatusChange(agent)}
                          >
                            {agent.status === "active"
                              ? "Deactivate"
                              : "Activate"}
                          </button>

                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(agent.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <div className="d-flex justify-content-between align-items-center mt-3">
              <small className="text-muted">Total Agents: {total}</small>

              <div className="d-flex gap-2">
                <button
                  className="btn btn-outline-secondary btn-sm"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((prev) => prev - 1)}
                >
                  Previous
                </button>

                <span className="align-self-center">
                  {currentPage} / {lastPage}
                </span>

                <button
                  className="btn btn-outline-secondary btn-sm"
                  disabled={currentPage === lastPage}
                  onClick={() => setCurrentPage((prev) => prev + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <div
          className="modal d-block"
          style={{
            background: "rgba(15, 23, 42, 0.55)",
            overflowY: "auto",
            padding: "1rem 0",
          }}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content border-0 shadow">
              <form onSubmit={handleSubmit} className="d-flex flex-column flex-grow-1" style={{ minHeight: 0 }}>
                <div className="modal-header">
                  <div>
                    <h5 className="modal-title fw-bold">
                      {editingId ? "Edit AI Agent" : "Add AI Agent"}
                    </h5>
                    <p className="text-muted small mb-0">
                      Configure an organization's AI calling agent.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowModal(false)}
                  />
                </div>

                <div className="modal-body" style={{ minHeight: 0, overflowY: "auto" }}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Organization *</label>
                      <select
                        className="form-select"
                        required
                        value={form.organization_id}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            organization_id: e.target.value,
                          })
                        }
                      >
                        <option value="">Select Organization</option>
                        {organizations.map((org) => (
                          <option key={org.id} value={org.id}>
                            {org.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Agent Name *</label>
                      <input
                        className="form-control"
                        required
                        value={form.name}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            name: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Phone Number</label>
                      <input
                        className="form-control"
                        value={form.phone_number}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            phone_number: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Voice</label>
                      <input
                        className="form-control"
                        placeholder="e.g. Female - Professional"
                        value={form.voice}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            voice: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Direction *</label>
                      <select
                        className="form-select"
                        value={form.direction}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            direction: e.target.value,
                          })
                        }
                      >
                        <option value="inbound">Inbound</option>
                        <option value="outbound">Outbound</option>
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Connection Type *</label>
                      <select
                        className="form-select"
                        value={form.connection_type}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            connection_type: e.target.value,
                          })
                        }
                      >
                        <option value="web">Web</option>
                        <option value="sip">SIP</option>
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Language</label>
                      <select
                        multiple
                        className="form-select"
                        value={form.languages}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            languages: Array.from(
                              e.target.selectedOptions,
                              (option) => option.value,
                            ),
                          })
                        }
                      >
                        <option value="English">English</option>
                        <option value="Hindi">Hindi</option>
                        <option value="Spanish">Spanish</option>
                        <option value="French">French</option>
                        <option value="Arabic">Arabic</option>
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">
                        Call Transfer Enabled
                      </label>
                      <select
                        className="form-select"
                        value={String(form.call_transfer_enabled)}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            call_transfer_enabled: e.target.value === "true",
                          })
                        }
                      >
                        <option value="false">Disabled</option>
                        <option value="true">Enabled</option>
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Call Transfer Number</label>
                      <input
                        type="text"
                        className="form-control"
                        value={form.call_transfer_number}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            call_transfer_number: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Outbound Number</label>
                      <input
                        type="text"
                        className="form-control"
                        value={form.outbound_number}
                        onChange={(e) =>
                          setForm({ ...form, outbound_number: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Status</label>
                      <select
                        className="form-select"
                        value={form.status}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            status: e.target.value,
                          })
                        }
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>

                    <div className="col-12">
                      <label className="form-label">Description</label>
                      <textarea
                        className="form-control"
                        rows={3}
                        value={form.description}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            description: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => setShowModal(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={saving || organizations.length === 0}
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update Agent"
                        : "Create Agent"}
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
