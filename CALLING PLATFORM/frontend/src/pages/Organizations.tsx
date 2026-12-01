import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Plus,
  Building2,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";

interface Organization {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  company_name: string | null;
  status: "active" | "inactive";
  website: string | null;
  address: string | null;
  sms_enabled: boolean;
  call_transfer_enabled: boolean;
  caller_memory_enabled: boolean;
}

export default function Organizations() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [smsEnabled, setSmsEnabled] = useState("");
  const [callTransferEnabled, setCallTransferEnabled] = useState("");
  const [callerMemoryEnabled, setCallerMemoryEnabled] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkAction, setBulkAction] = useState("");
  const [bulkLoading, setBulkLoading] = useState(false);
  const [showPrimaryFilters, setShowPrimaryFilters] = useState(false);
  const [showFeatureFilters, setShowFeatureFilters] = useState(false);
  const navigate = useNavigate();
  const activePrimaryFilters = [status, dateFrom, dateTo].filter(
    Boolean,
  ).length;
  const activeFeatureFilters = [
    smsEnabled,
    callTransferEnabled,
    callerMemoryEnabled,
  ].filter(Boolean).length;
  const activeFilterCount = activePrimaryFilters + activeFeatureFilters;

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company_name: "",
    status: "active",
    website: "",
    address: "",
    sms_enabled: false,
    call_transfer_enabled: false,
    caller_memory_enabled: false,
  });

  const toggleOrganization = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((selectedId) => selectedId !== id)
        : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    const pageIds = organizations.map((organization) => organization.id);

    const allSelected = pageIds.every((id) => selectedIds.includes(id));

    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleBulkAction = async () => {
    if (!bulkAction || selectedIds.length === 0) {
      alert("Please select organizations and an action.");
      return;
    }

    if (
      bulkAction === "delete" &&
      !window.confirm(`Delete ${selectedIds.length} selected organizations?`)
    ) {
      return;
    }

    try {
      setBulkLoading(true);

      await api.post("/organizations/bulk-action", {
        ids: selectedIds,
        action: bulkAction,
      });

      setSelectedIds([]);
      setBulkAction("");

      await fetchOrganizations();

      alert("Bulk action completed successfully.");
    } catch (error) {
      console.error("Bulk action failed:", error);
      alert("Bulk action failed. Please try again.");
    } finally {
      setBulkLoading(false);
    }
  };
  const handleEdit = (org: Organization) => {
    setEditingId(org.id);

    setForm({
      name: org.name,
      email: org.email,
      phone: org.phone || "",
      company_name: org.company_name || "",
      status: org.status,
      website: org.website || "",
      address: org.address || "",
      sms_enabled: org.sms_enabled ?? false,
      call_transfer_enabled: org.call_transfer_enabled ?? false,
      caller_memory_enabled: org.caller_memory_enabled ?? false,
    });

    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this organization?")) {
      return;
    }

    try {
      await api.delete(`/organizations/${id}`);
      fetchOrganizations();
    } catch (error) {
      console.error("Delete failed:", error);
      alert("Unable to delete organization.");
    }
  };

  const handleStatusChange = async (org: Organization) => {
    const newStatus = org.status === "active" ? "inactive" : "active";

    try {
      await api.patch(`/organizations/${org.id}/status`, {
        status: newStatus,
      });

      fetchOrganizations();
    } catch (error) {
      console.error("Status update failed:", error);
      alert("Unable to update organization status.");
    }
  };

  const fetchOrganizations = useCallback(async () => {
    try {
      setLoading(true);

      const params: Record<string, string | number> = {
        page: currentPage,
      };

      if (search) params.search = search;
      if (status) params.status = status;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      // Send feature filters only when selected
      if (smsEnabled !== "") params.sms_enabled = smsEnabled;
      if (callTransferEnabled !== "") {
        params.call_transfer_enabled = callTransferEnabled;
      }
      if (callerMemoryEnabled !== "") {
        params.caller_memory_enabled = callerMemoryEnabled;
      }

      const response = await api.get("/organizations", { params });

      setOrganizations(response.data.data);
      setCurrentPage(response.data.current_page);
      setLastPage(response.data.last_page);
      setTotal(response.data.total);
    } catch (error) {
      console.error("Failed to load organizations:", error);
    } finally {
      setLoading(false);
    }
  }, [
    search,
    status,
    dateFrom,
    dateTo,
    smsEnabled,
    callTransferEnabled,
    callerMemoryEnabled,
    currentPage,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);

      if (editingId) {
        await api.put(`/organizations/${editingId}`, form);
      } else {
        await api.post("/organizations", form);
      }

      setShowModal(false);
      setEditingId(null);
      setForm({
        name: "",
        email: "",
        phone: "",
        company_name: "",
        status: "active",
        website: "",
        address: "",
        sms_enabled: false,
        call_transfer_enabled: false,
        caller_memory_enabled: false,
      });

      fetchOrganizations();
    } catch (error: any) {
      console.error("Organization creation failed:", error);

      alert(error.response?.data?.message || "Failed to create organization.");
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get("/organizations/export", {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");

      link.href = url;
      link.download = "organizations.csv";
      link.click();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("CSV export failed:", error);
      alert("Unable to export organizations.");
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, [fetchOrganizations]);

  return (
    <div className="organizations-page">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Organizations</h3>
          <p className="text-muted mb-0">
            Manage businesses using Call Force AI.
          </p>
        </div>
        <div>
          <button
            className="btn btn-outline-secondary me-2"
            onClick={handleExport}
          >
            Export CSV
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditingId(null);
              setForm({
                name: "",
                email: "",
                phone: "",
                company_name: "",
                status: "active",
                website: "",
                address: "",
                sms_enabled: false,
                call_transfer_enabled: false,
                caller_memory_enabled: false,
              });
              setShowModal(true);
            }}
          >
            <Plus size={17} className="me-2" />
            Add Organization
          </button>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-3">
              <div className="d-flex flex-column flex-md-row align-items-md-center gap-2">
                <div className="flex-grow-1">
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0 py-2">
                      <Search size={16} className="text-secondary" />
                    </span>
                    <input
                      type="text"
                      className="form-control form-control-sm border-start-0 ps-0"
                      placeholder="Name, email or company..."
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
                  className={`btn btn-sm ${showPrimaryFilters || activePrimaryFilters ? "btn-primary" : "btn-outline-secondary"} d-inline-flex align-items-center justify-content-center gap-2`}
                  aria-expanded={showPrimaryFilters}
                  onClick={() => setShowPrimaryFilters((visible) => !visible)}
                >
                  <SlidersHorizontal size={15} />
                  Filters
                  {activePrimaryFilters > 0 ? ` (${activePrimaryFilters})` : ""}
                  <ChevronDown
                    size={14}
                    style={{
                      transform: showPrimaryFilters
                        ? "rotate(180deg)"
                        : undefined,
                      transition: "transform 150ms ease",
                    }}
                  />
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${showFeatureFilters || activeFeatureFilters ? "btn-primary" : "btn-outline-secondary"} d-inline-flex align-items-center justify-content-center gap-2`}
                  aria-expanded={showFeatureFilters}
                  onClick={() => setShowFeatureFilters((visible) => !visible)}
                >
                  Features
                  {activeFeatureFilters > 0 ? ` (${activeFeatureFilters})` : ""}
                  <ChevronDown
                    size={14}
                    style={{
                      transform: showFeatureFilters
                        ? "rotate(180deg)"
                        : undefined,
                      transition: "transform 150ms ease",
                    }}
                  />
                </button>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-link text-secondary p-0 text-decoration-none"
                    onClick={() => {
                      setSearch("");
                      setStatus("");
                      setDateFrom("");
                      setDateTo("");
                      setSmsEnabled("");
                      setCallTransferEnabled("");
                      setCallerMemoryEnabled("");
                      setCurrentPage(1);
                    }}
                  >
                    Clear all
                  </button>
                )}
              </div>

              {showPrimaryFilters && (
                <div className="row g-2 align-items-end border-top mt-3 pt-3">
                  <div className="col-12 col-sm-4">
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
                      <option value="">All Status</option>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                  <div className="col-12 col-sm-4">
                    <label className="form-label small fw-semibold text-secondary mb-1">
                      Created From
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
                  <div className="col-12 col-sm-4">
                    <label className="form-label small fw-semibold text-secondary mb-1">
                      Created To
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

              {showFeatureFilters && (
                <div className="border-top mt-3 pt-3">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                    <span className="small fw-semibold text-secondary">
                      Feature filters
                    </span>
                  </div>

                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-sm-4">
                      <label className="form-label small text-secondary mb-1">
                        SMS
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={smsEnabled}
                        onChange={(e) => {
                          setSmsEnabled(e.target.value);
                          setCurrentPage(1);
                        }}
                      >
                        <option value="">All</option>
                        <option value="1">Enabled</option>
                        <option value="0">Disabled</option>
                      </select>
                    </div>

                    <div className="col-12 col-sm-4">
                      <label className="form-label small text-secondary mb-1">
                        Call Transfer
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={callTransferEnabled}
                        onChange={(e) => {
                          setCallTransferEnabled(e.target.value);
                          setCurrentPage(1);
                        }}
                      >
                        <option value="">All</option>
                        <option value="1">Enabled</option>
                        <option value="0">Disabled</option>
                      </select>
                    </div>

                    <div className="col-12 col-sm-4">
                      <label className="form-label small text-secondary mb-1">
                        Caller Memory
                      </label>
                      <select
                        className="form-select form-select-sm"
                        value={callerMemoryEnabled}
                        onChange={(e) => {
                          setCallerMemoryEnabled(e.target.value);
                          setCurrentPage(1);
                        }}
                      >
                        <option value="">All</option>
                        <option value="1">Enabled</option>
                        <option value="0">Disabled</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          {selectedIds.length > 0 && (
            <div className="card border-0 shadow-sm mb-3">
              <div className="card-body d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div>
                  <span className="fw-semibold">
                    {selectedIds.length} organizations selected
                  </span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-secondary ms-2"
                    onClick={() => setSelectedIds([])}
                  >
                    Clear
                  </button>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <select
                    className="form-select"
                    style={{ width: "180px" }}
                    value={bulkAction}
                    onChange={(e) => setBulkAction(e.target.value)}
                  >
                    <option value="">Choose action</option>
                    <option value="activate">Activate</option>
                    <option value="deactivate">Deactivate</option>
                    <option value="delete">Delete</option>
                  </select>

                  <button
                    type="button"
                    className={`btn ${
                      bulkAction === "delete" ? "btn-danger" : "btn-primary"
                    }`}
                    disabled={!bulkAction || bulkLoading}
                    onClick={handleBulkAction}
                  >
                    {bulkLoading ? "Processing..." : "Apply"}
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="table-responsive">
            <table className="table align-middle">
              <thead className="table-light">
                <tr>
                  <th style={{ width: "45px" }}>
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={
                        organizations.length > 0 &&
                        organizations.every((org) =>
                          selectedIds.includes(org.id),
                        )
                      }
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th>Organization</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th className="text-center">Actions</th>
                  <th>Created</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td>
                      <input
                        type="checkbox"
                        className="form-check-input"
                        checked={selectedIds.includes(organizations.id)}
                        onChange={() => toggleOrganization(organizations.id)}
                      />
                    </td>
                    <td colSpan={6} className="text-center py-5">
                      Loading organizations...
                    </td>
                  </tr>
                ) : organizations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5">
                      <Building2 size={30} className="text-muted mb-2" />
                      <p className="text-muted mb-0">No organizations found.</p>
                    </td>
                  </tr>
                ) : (
                  organizations.map((org) => (
                    <tr key={org.id}>
                      <td>
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={selectedIds.includes(org.id)}
                          onChange={() => toggleOrganization(org.id)}
                        />
                      </td>
                      <td>
                        <strong>{org.name}</strong>
                        <div className="small text-muted">
                          {org.company_name || "—"}
                        </div>
                      </td>
                      <td>{org.email}</td>
                      <td>{org.phone || "—"}</td>
                      <td>
                        <span
                          className={`badge ${
                            org.status === "active"
                              ? "bg-success-subtle text-success"
                              : "bg-secondary-subtle text-secondary"
                          }`}
                        >
                          {org.status}
                        </span>
                      </td>

                      <td className="text-end">
                        <div className="d-flex justify-content-end gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleEdit(org)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => Navigate(`/organizations/${org.id}`)}
                          >
                            View
                          </button>
                          <button
                            className="btn btn-sm btn-outline-warning"
                            onClick={() => handleStatusChange(org)}
                          >
                            {org.status === "active"
                              ? "Deactivate"
                              : "Activate"}
                          </button>

                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(org.id)}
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
              <small className="text-muted">
                Showing {organizations.length} of {total} organizations
              </small>

              <div className="d-flex gap-2">
                <button
                  className="btn btn-sm btn-outline-secondary"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((page) => page - 1)}
                >
                  Previous
                </button>

                <span className="btn btn-sm btn-light">
                  {currentPage} / {lastPage}
                </span>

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
        </div>
      </div>
      {/* Modal for add update */}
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
              <form
                onSubmit={handleSubmit}
                className="d-flex flex-column flex-grow-1"
                style={{ minHeight: 0 }}
              >
                <div className="modal-header">
                  <div>
                    <h5 className="modal-title fw-bold">
                      {editingId ? "Edit Organization" : "Add Organization"}
                    </h5>

                    <p className="text-muted small mb-0">
                      Enter business details below.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowModal(false)}
                  />
                </div>

                <div
                  className="modal-body"
                  style={{ minHeight: 0, overflowY: "auto" }}
                >
                  <div className="row g-3">
                    {[
                      ["name", "Contact Name"],
                      ["email", "Email Address"],
                      ["phone", "Phone Number"],
                      ["company_name", "Company Name"],
                      ["website", "Website"],
                    ].map(([key, label]) => (
                      <div className="col-md-6" key={key}>
                        <label className="form-label">{label}</label>

                        <input
                          className="form-control"
                          type={key === "email" ? "email" : "text"}
                          required={key === "name" || key === "email"}
                          value={String(form[key as keyof typeof form] ?? "")}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              [key]: e.target.value,
                            })
                          }
                        />
                      </div>
                    ))}

                    <div className="col-12 col-sm-4">
                      <div className="form-check mb-2">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="sms_enabled"
                          checked={form.sms_enabled}
                          onChange={(e) =>
                            setForm({ ...form, sms_enabled: e.target.checked })
                          }
                        />
                        <label
                          className="form-check-label"
                          htmlFor="sms_enabled"
                        >
                          SMS Enabled
                        </label>
                      </div>
                    </div>

                    <div className="col-12 col-sm-4">
                      <div className="form-check mb-2">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="call_transfer_enabled"
                          checked={form.call_transfer_enabled}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              call_transfer_enabled: e.target.checked,
                            })
                          }
                        />
                        <label
                          className="form-check-label"
                          htmlFor="call_transfer_enabled"
                        >
                          Call Transfer Enabled
                        </label>
                      </div>
                    </div>

                    <div className="col-12 col-sm-4">
                      <div className="form-check mb-2">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="caller_memory_enabled"
                          checked={form.caller_memory_enabled}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              caller_memory_enabled: e.target.checked,
                            })
                          }
                        />
                        <label
                          className="form-check-label"
                          htmlFor="caller_memory_enabled"
                        >
                          Caller Memory Enabled
                        </label>
                      </div>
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
                      <label className="form-label">Address</label>
                      <textarea
                        className="form-control"
                        rows={3}
                        value={form.address}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            address: e.target.value,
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
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update Organization"
                        : "Create Organization"}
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
