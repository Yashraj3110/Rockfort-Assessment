import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";

interface Campaign {
  id: number;
  name: string;
  outbound_number: string;
  status: string;
  total_contacts: number;
  organization?: { name: string };
  agent?: { name: string };
}

interface Contact {
  id: number;
  phone_number: string;
  name: string | null;
  status: string;
  attempts: number;
  duration: number;
  failure_reason?: string;
}

interface CampaignProgress {
  total: number;
  processed: number;
  remaining: number;
  percentage: number;
  statuses: Record<string, number>;
}

const contactStatuses = [
  "pending",
  "dialing",
  "in_progress",
  "ended",
  "declined",
  "unanswered",
  "failed",
  "cancelled",
];

const getStatusClass = (status: string) => {
  const classes: Record<string, string> = {
    draft: "bg-label-secondary",
    queued: "bg-label-info",
    running: "bg-label-primary",
    paused: "bg-label-warning",
    stopped: "bg-label-danger",
    completed: "bg-label-success",
    failed: "bg-label-danger",
    pending: "bg-label-secondary",
    dialing: "bg-label-info",
    in_progress: "bg-label-primary",
    ended: "bg-label-success",
    declined: "bg-label-warning",
    unanswered: "bg-label-warning",
    cancelled: "bg-label-danger",
  };

  return classes[status] || "bg-label-secondary";
};

const formatStatus = (status: string) =>
  status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

export default function CampaignDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [progress, setProgress] = useState<CampaignProgress | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [contactStatus, setContactStatus] = useState("");
  const [contactSearch, setContactSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Debounce contact search.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(contactSearch);
    }, 350);

    return () => clearTimeout(timer);
  }, [contactSearch]);

  // Fetch campaign details.
  const fetchCampaign = useCallback(
    async (showLoader = false) => {
      try {
        if (showLoader) setLoading(true);

        const response = await api.get("/campaigns", {
          params: { per_page: 100 },
        });

        const campaigns = response.data.campaigns?.data || [];

        const selected = campaigns.find(
          (item: Campaign) => item.id === Number(id),
        );

        setCampaign(selected || null);
      } catch (err) {
        console.error("Failed to load campaign:", err);
        setError("Unable to load campaign details.");
      } finally {
        if (showLoader) setLoading(false);
      }
    },
    [id],
  );

  // Fetch campaign contacts.
  const fetchContacts = useCallback(async () => {
    try {
      setContactsLoading(true);

      const response = await api.get(`/campaigns/${id}/contacts`, {
        params: {
          status: contactStatus || undefined,
          search: debouncedSearch || undefined,
        },
      });

      setContacts(response.data.contacts?.data || []);
    } catch (err) {
      console.error("Failed to load contacts:", err);
    } finally {
      setContactsLoading(false);
    }
  }, [id, contactStatus, debouncedSearch]);

  // Fetch live campaign progress.
  const fetchProgress = useCallback(async () => {
    try {
      const response = await api.get(`/campaigns/${id}/progress`);

      const { campaign: campaignData, contact_counts } = response.data;

      setProgress({
        total: campaignData.total_contacts,
        processed: campaignData.processed_contacts,
        remaining: campaignData.remaining_contacts,
        percentage: campaignData.progress_percentage,
        statuses: contact_counts,
      });
    } catch (err) {
      console.error("Failed to load campaign progress:", err);
    }
  }, [id]);

  // Initial loading and conditional live polling.
  useEffect(() => {
    fetchCampaign(true);
  }, [fetchCampaign]);

  // Stop polling when campaign is not actively processing.
  useEffect(() => {
    if (!campaign) return;

    // Only queued and running campaigns need live polling.
    const shouldPoll = ["queued", "running"].includes(campaign.status);

    // Draft, paused and terminal campaigns only need one refresh.
    if (!shouldPoll) {
      fetchProgress();
      fetchContacts();
      return;
    }

    const refreshCampaignData = () => {
      fetchCampaign();
      fetchProgress();
      fetchContacts();
    };

    refreshCampaignData();

    const interval = setInterval(refreshCampaignData, 5000);

    return () => clearInterval(interval);
  }, [campaign?.status, fetchCampaign, fetchProgress, fetchContacts]);
  // Perform campaign actions.
  const handleCampaignAction = async (
    action: "start" | "pause" | "resume" | "stop",
  ) => {
    if (
      action === "stop" &&
      !window.confirm("Are you sure you want to stop this campaign?")
    ) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      const response = await api.post(`/campaigns/${id}/${action}`);

      setMessage(response.data.message || `Campaign ${action} successful.`);

      await Promise.all([fetchCampaign(), fetchProgress(), fetchContacts()]);
    } catch (err: any) {
      setError(err.response?.data?.message || `Unable to ${action} campaign.`);
    } finally {
      setActionLoading(false);
    }
  };

  // Import campaign contacts.
  const handleUpload = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!file || !campaign) {
      setError("Please select a CSV or Excel file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);
      setError("");
      setMessage("");

      const response = await api.post(
        `/campaigns/${campaign.id}/contacts/import`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      setMessage(response.data.message || "Contacts imported successfully.");
      setFile(null);

      const fileInput = document.getElementById(
        "campaign-contact-file",
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";

      await Promise.all([fetchCampaign(), fetchProgress(), fetchContacts()]);
    } catch (err: any) {
      setError(err.response?.data?.message || "Contact upload failed.");
    } finally {
      setUploading(false);
    }
  };

  // Export campaign report.
  const handleExport = async (format: "csv" | "xlsx") => {
    try {
      setExporting(true);
      setError("");

      const response = await api.get(`/campaigns/${id}/export`, {
        params: { format },
        responseType: "blob",
      });

      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `campaign-${id}-report.${format}`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setMessage("Report exported successfully.");
    } catch (err) {
      console.error("Campaign export failed:", err);
      setError("Unable to export campaign report.");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="container-fluid py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <p className="text-muted mt-3 mb-0">Loading campaign details...</p>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="container-fluid">
        <div className="alert alert-warning">
          Campaign not found or unavailable.
        </div>

        <button
          className="btn btn-outline-secondary"
          onClick={() => navigate("/campaigns")}
        >
          <i className="bx bx-arrow-back me-1" />
          Back to Campaigns
        </button>
      </div>
    );
  }

  const isActive = ["queued", "running", "paused"].includes(campaign.status);

  return (
    <div className="container-fluid">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-2">
            <button
              className="btn btn-sm btn-icon btn-outline-secondary"
              onClick={() => navigate("/campaigns")}
              title="Back to campaigns"
            >
              <i className="bx bx-arrow-back" />
            </button>

            <span className="text-muted small">Campaigns / Details</span>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <h4 className="mb-0">{campaign.name}</h4>

            <span className={`badge ${getStatusClass(campaign.status)}`}>
              {formatStatus(campaign.status)}
            </span>
          </div>

          <p className="text-muted mb-0 mt-1">
            Monitor campaign activity, contacts and calling progress.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <div className="dropdown">
            <button
              className="btn btn-outline-primary dropdown-toggle"
              data-bs-toggle="dropdown"
              disabled={exporting}
            >
              {exporting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" />
                  Exporting...
                </>
              ) : (
                <>
                  <i className="bx bx-download me-1" />
                  Export Report
                </>
              )}
            </button>

            <ul className="dropdown-menu dropdown-menu-end">
              <li>
                <button
                  className="dropdown-item"
                  onClick={() => handleExport("csv")}
                  disabled={exporting}
                >
                  <i className="bx bx-file me-2" />
                  Export CSV
                </button>
              </li>

              <li>
                <button
                  className="dropdown-item"
                  onClick={() => handleExport("xlsx")}
                  disabled={exporting}
                >
                  <i className="bx bx-spreadsheet me-2" />
                  Export Excel
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {message && (
        <div className="alert alert-success alert-dismissible mb-3">
          <i className="bx bx-check-circle me-2" />
          {message}
          <button
            type="button"
            className="btn-close"
            onClick={() => setMessage("")}
          />
        </div>
      )}

      {error && (
        <div className="alert alert-danger alert-dismissible mb-3">
          <i className="bx bx-error-circle me-2" />
          {error}
          <button
            type="button"
            className="btn-close"
            onClick={() => setError("")}
          />
        </div>
      )}

      {/* Campaign Information */}
      <div className="row g-3 mb-4">
        <div className="col-md-6 col-xl-3">
          <div className="card h-100">
            <div className="card-body">
              <div className="d-flex align-items-center gap-2 mb-2">
                <i className="bx bx-buildings fs-4 text-primary" />
                <small className="text-muted">Organization</small>
              </div>
              <h6 className="mb-0">{campaign.organization?.name || "-"}</h6>
            </div>
          </div>
        </div>

        <div className="col-md-6 col-xl-3">
          <div className="card h-100">
            <div className="card-body">
              <div className="d-flex align-items-center gap-2 mb-2">
                <i className="bx bx-bot fs-4 text-primary" />
                <small className="text-muted">AI Agent</small>
              </div>
              <h6 className="mb-0">{campaign.agent?.name || "-"}</h6>
            </div>
          </div>
        </div>

        <div className="col-md-6 col-xl-3">
          <div className="card h-100">
            <div className="card-body">
              <div className="d-flex align-items-center gap-2 mb-2">
                <i className="bx bx-phone fs-4 text-primary" />
                <small className="text-muted">Outbound Number</small>
              </div>
              <h6 className="mb-0">{campaign.outbound_number}</h6>
            </div>
          </div>
        </div>

        <div className="col-md-6 col-xl-3">
          <div className="card h-100">
            <div className="card-body">
              <div className="d-flex align-items-center gap-2 mb-2">
                <i className="bx bx-group fs-4 text-primary" />
                <small className="text-muted">Total Contacts</small>
              </div>
              <h6 className="mb-0">{campaign.total_contacts}</h6>
            </div>
          </div>
        </div>
      </div>

      {/* Campaign Controls */}
      <div className="card mb-4">
        <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h6 className="mb-1">Campaign Controls</h6>
            <small className="text-muted">Manage the campaign execution.</small>
          </div>

          <div className="d-flex flex-wrap gap-2">
            {campaign.status === "draft" && (
              <button
                className="btn btn-success"
                disabled={actionLoading || campaign.total_contacts === 0}
                onClick={() => handleCampaignAction("start")}
              >
                <i className="bx bx-play me-1" />
                Start Campaign
              </button>
            )}

            {["queued", "running"].includes(campaign.status) && (
              <button
                className="btn btn-warning"
                disabled={actionLoading}
                onClick={() => handleCampaignAction("pause")}
              >
                <i className="bx bx-pause me-1" />
                Pause
              </button>
            )}

            {campaign.status === "paused" && (
              <button
                className="btn btn-success"
                disabled={actionLoading}
                onClick={() => handleCampaignAction("resume")}
              >
                <i className="bx bx-play me-1" />
                Resume
              </button>
            )}

            {isActive && (
              <button
                className="btn btn-danger"
                disabled={actionLoading}
                onClick={() => handleCampaignAction("stop")}
              >
                <i className="bx bx-stop me-1" />
                Stop
              </button>
            )}

            {actionLoading && (
              <span className="align-self-center text-muted small">
                Processing...
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Import Contacts */}
      {campaign.status === "draft" && (
        <div className="card mb-4">
          <div className="card-header">
            <h5 className="mb-0">Import Contacts</h5>
          </div>

          <div className="card-body">
            <form onSubmit={handleUpload}>
              <div className="row align-items-end g-3">
                <div className="col-lg-8">
                  <label className="form-label">Select CSV or Excel File</label>

                  <input
                    id="campaign-contact-file"
                    type="file"
                    className="form-control"
                    accept=".csv,.txt,.xlsx,.xls"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    required
                  />

                  <small className="text-muted d-block mt-2">
                    Maximum 10 MB and 5,000 contacts. Required column:
                    <strong> phone_number</strong>. Phone numbers must use E.164
                    format.
                  </small>
                </div>

                <div className="col-lg-4">
                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={!file || uploading}
                  >
                    {uploading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" />
                        Importing Contacts...
                      </>
                    ) : (
                      <>
                        <i className="bx bx-upload me-1" />
                        Upload Contacts
                      </>
                    )}
                  </button>
                </div>
              </div>

              {file && (
                <div className="mt-3 d-flex align-items-center gap-2">
                  <i className="bx bx-file text-primary fs-5" />
                  <span className="small">{file.name}</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-icon btn-outline-secondary"
                    onClick={() => {
                      setFile(null);
                      const input = document.getElementById(
                        "campaign-contact-file",
                      ) as HTMLInputElement | null;
                      if (input) input.value = "";
                    }}
                    title="Remove file"
                  >
                    <i className="bx bx-x" />
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Progress Summary */}
      <div className="row g-3 mb-4">
        {[
          {
            label: "Total Contacts",
            value: progress?.total ?? campaign.total_contacts,
            icon: "bx-group",
          },
          {
            label: "Processed",
            value: progress?.processed ?? 0,
            icon: "bx-check-circle",
          },
          {
            label: "Remaining",
            value: progress?.remaining ?? campaign.total_contacts,
            icon: "bx-time",
          },
          {
            label: "Pending",
            value: progress?.statuses?.pending ?? 0,
            icon: "bx-hourglass",
          },
          {
            label: "Failed",
            value: progress?.statuses?.failed ?? 0,
            icon: "bx-error-circle",
          },
        ].map((item) => (
          <div className="col-6 col-md-4 col-xl" key={item.label}>
            <div className="card h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <small className="text-muted">{item.label}</small>
                  <i className={`bx ${item.icon} fs-4 text-primary`} />
                </div>
                <h4 className="mb-0">{item.value}</h4>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Campaign Progress */}
      <div className="card mb-4">
        <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h5 className="mb-0">Campaign Progress</h5>
            <small className="text-muted">Live contact processing status</small>
          </div>

          <span className="badge bg-label-primary">
            {progress?.percentage ?? 0}% completed
          </span>
        </div>

        <div className="card-body">
          <div className="d-flex justify-content-between mb-2">
            <span className="text-muted small">Overall progress</span>
            <strong>{progress?.percentage ?? 0}%</strong>
          </div>

          <div
            className="progress"
            style={{ height: "12px" }}
            role="progressbar"
            aria-valuenow={progress?.percentage ?? 0}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="progress-bar"
              style={{
                width: `${progress?.percentage ?? 0}%`,
                transition: "width 0.4s ease",
              }}
            />
          </div>

          <div className="row g-3 mt-3">
            {contactStatuses.map((status) => (
              <div className="col-6 col-md-3 col-xl" key={status}>
                <div className="border rounded p-2 h-100">
                  <small className="text-muted d-block">
                    {formatStatus(status)}
                  </small>
                  <strong>{progress?.statuses?.[status] ?? 0}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Contacts Table */}
      <div className="card mb-4">
        <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h5 className="mb-0">Campaign Contacts</h5>
            <small className="text-muted">
              View and filter imported contacts and their call results.
            </small>
          </div>

          <span className="badge bg-label-secondary">
            {contacts.length} displayed
          </span>
        </div>

        <div className="card-body">
          {/* Contact Filters */}
          <div className="row g-3 mb-3">
            <div className="col-md-7 col-lg-6">
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bx bx-search" />
                </span>

                <input
                  type="text"
                  className="form-control"
                  placeholder="Search by name or phone number..."
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                />

                {contactSearch && (
                  <button
                    className="btn btn-outline-secondary"
                    type="button"
                    onClick={() => setContactSearch("")}
                    title="Clear search"
                  >
                    <i className="bx bx-x" />
                  </button>
                )}
              </div>
            </div>

            <div className="col-md-5 col-lg-3">
              <select
                className="form-select"
                value={contactStatus}
                onChange={(e) => setContactStatus(e.target.value)}
              >
                <option value="">All Statuses</option>

                {contactStatuses.map((status) => (
                  <option key={status} value={status}>
                    {formatStatus(status)}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-lg-3 text-lg-end">
              <button
                className="btn btn-outline-secondary w-100"
                onClick={() => {
                  setContactSearch("");
                  setContactStatus("");
                }}
              >
                <i className="bx bx-refresh me-1" />
                Clear Filters
              </button>
            </div>
          </div>

          {/* Contacts Table */}
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone Number</th>
                  <th>Status</th>
                  <th>Attempts</th>
                  <th>Duration</th>
                  <th>Failure Reason</th>
                </tr>
              </thead>

              <tbody>
                {contactsLoading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5">
                      <div
                        className="spinner-border spinner-border-sm text-primary"
                        role="status"
                      />
                      <p className="text-muted mb-0 mt-2">
                        Loading contacts...
                      </p>
                    </td>
                  </tr>
                ) : contacts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5">
                      <i className="bx bx-user-x fs-1 text-muted" />
                      <h6 className="mt-2">No contacts found</h6>
                      <p className="text-muted mb-0">
                        Try changing your search or status filter.
                      </p>
                    </td>
                  </tr>
                ) : (
                  contacts.map((contact) => (
                    <tr key={contact.id}>
                      <td>
                        <strong>{contact.name || "-"}</strong>
                      </td>

                      <td>{contact.phone_number}</td>

                      <td>
                        <span
                          className={`badge ${getStatusClass(contact.status)}`}
                        >
                          {formatStatus(contact.status)}
                        </span>
                      </td>

                      <td>{contact.attempts}</td>

                      <td>{contact.duration}s</td>

                      <td>
                        {contact.failure_reason || (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
