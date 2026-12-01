import { useEffect, useState } from "react";
import { Search, SlidersHorizontal, ChevronDown } from "lucide-react";
import api from "../services/api";

interface Package {
  id: number;
  name: string;
  description: string | null;
  credits: number;
  price: string | number;
  is_active: boolean;
}
interface Organization {
  id: number;
  name: string;
}
export default function Packages() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [showFilters, setShowFilters] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [organizationId, setOrganizationId] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    credits: "",
    price: "",
    is_active: true,
  });
  const fetchOrganizations = async () => {
    try {
      const response = await api.get("/organizations");

      setOrganizations(response.data.data);
    } catch (error) {
      console.error("Failed to load organizations:", error);
    }
  };
  const fetchPackages = async () => {
    setLoading(true);

    try {
      const response = await api.get("/packages", {
        params: {
          search: search || undefined,
          status: status || undefined,
          page: currentPage,
        },
      });

      setPackages(response.data.data);
      setLastPage(response.data.last_page);
    } catch (error) {
      console.error("Failed to load packages:", error);
    } finally {
      setLoading(false);
    }
  };
  const handlePurchase = async (packageId: number) => {
    try {
      const response = await api.post(
        `/organizations/${organizationId}/checkout`,
        { package_id: packageId },
      );

      window.location.href = response.data.checkout_url;
    } catch (error) {
      console.error("Package purchase failed:", error);
      alert("Unable to start checkout. Please try again.");
    }
  };

  useEffect(() => {
    fetchPackages();
  }, [search, status, currentPage]);

  useEffect(() => {
    fetchOrganizations();
  }, []);
  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      credits: "",
      price: "",
      is_active: true,
    });

    setEditingId(null);
  };

  const handleEdit = (item: Package) => {
    setEditingId(item.id);

    setFormData({
      name: item.name,
      description: item.description || "",
      credits: String(item.credits),
      price: String(item.price),
      is_active: item.is_active,
    });

    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const payload = {
        ...formData,
        credits: Number(formData.credits),
        price: Number(formData.price),
      };

      if (editingId) {
        await api.put(`/packages/${editingId}`, payload);
      } else {
        await api.post("/packages", payload);
      }

      setShowModal(false);
      resetForm();
      fetchPackages();
    } catch (error) {
      console.error("Failed to save package:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this package?")) {
      return;
    }

    try {
      await api.delete(`/packages/${id}`);
      fetchPackages();
    } catch (error) {
      console.error("Failed to delete package:", error);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setCurrentPage(1);
  };

  const activeFilterCount = status ? 1 : 0;

  return (
      <div className="container-fluid packages-page">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3>Packages</h3>
          <p className="text-muted mb-0">Manage credit packages</p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
        >
          + Add Package
        </button>
      </div>

      {/* Search and filters */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body p-3">
          <div className="d-flex flex-column flex-md-row align-items-md-center gap-2">
            <div className="flex-grow-1">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0"><Search size={16} className="text-secondary" /></span>
                <input type="text" className="form-control form-control-sm border-start-0 ps-0" placeholder="Search packages..." value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} />
              </div>
            </div>
            <button type="button" className={`btn btn-sm ${showFilters || activeFilterCount ? "btn-primary" : "btn-outline-secondary"} d-inline-flex align-items-center justify-content-center gap-2`} aria-expanded={showFilters} onClick={() => setShowFilters((visible) => !visible)}>
              <SlidersHorizontal size={15} /> Filters{activeFilterCount ? ` (${activeFilterCount})` : ""}<ChevronDown size={14} className={showFilters ? "filter-chevron is-open" : "filter-chevron"} />
            </button>
            {(search || activeFilterCount > 0) && <button type="button" className="btn btn-sm btn-link text-secondary p-0 text-decoration-none" onClick={clearFilters}>Clear all</button>}
          </div>
          {showFilters && <div className="row g-2 align-items-end border-top mt-3 pt-3">
            <div className="col-12 col-sm-6 col-lg-4">
              <label className="form-label small fw-semibold text-secondary mb-1">Status</label>
              <select className="form-select form-select-sm" value={status} onChange={(e) => { setStatus(e.target.value); setCurrentPage(1); }}>
                <option value="">All Statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
              </select>
            </div>
          </div>}
        </div>
      </div>
      <div className="d-flex align-items-center gap-2 mb-3 packages-purchase-context">
        <label htmlFor="package-organization" className="small fw-semibold text-secondary mb-0">Purchase for</label>
        <select id="package-organization" className="form-select form-select-sm" style={{ maxWidth: "320px" }} value={organizationId} onChange={(e) => setOrganizationId(e.target.value)}>
          <option value="">Select Organization</option>
          {organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
        </select>
      </div>
      {/* Packages table */}
      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead>
              <tr>
                <th>Name</th>
                <th>Credits</th>
                <th>Price</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-4">
                    Loading packages...
                  </td>
                </tr>
              ) : packages.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-4">
                    No packages found.
                  </td>
                </tr>
              ) : (
                packages.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      <div className="text-muted small">{item.description}</div>
                    </td>

                    <td>{item.credits.toLocaleString()}</td>

                    <td>₹{Number(item.price).toFixed(2)}</td>

                    <td>
                      <span
                        className={`badge ${
                          item.is_active ? "bg-success" : "bg-secondary"
                        }`}
                      >
                        {item.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="text-end">
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-sm btn-outline-success"
                          disabled={!item.is_active || !organizationId}
                          onClick={() => handlePurchase(item.id)}
                        >
                          Purchase
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(item.id)}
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
        </div>

        {/* Pagination */}
        <div className="card-footer d-flex justify-content-between align-items-center">
          <span className="small text-muted">
            Page {currentPage} of {lastPage}
          </span>

          <div className="d-flex gap-2">
            <button
              className="btn btn-sm btn-outline-secondary"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(currentPage - 1)}
            >
              Previous
            </button>

            <button
              className="btn btn-sm btn-outline-secondary"
              disabled={currentPage >= lastPage}
              onClick={() => setCurrentPage(currentPage + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit modal */}
      {showModal && (
        <div
          className="modal d-block"
          tabIndex={-1}
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editingId ? "Edit Package" : "Add Package"}
                </h5>

                <button
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                />
              </div>

              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Package Name</label>
                  <input
                    className="form-control"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        name: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        description: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Credits</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={formData.credits}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        credits: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-control"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        price: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="form-check">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={formData.is_active}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        is_active: e.target.checked,
                      })
                    }
                  />

                  <label className="form-check-label">Active</label>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button
                  className="btn btn-primary"
                  disabled={saving}
                  onClick={handleSave}
                >
                  {saving ? "Saving..." : "Save Package"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
