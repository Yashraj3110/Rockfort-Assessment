import { useCallback, useEffect, useState } from "react";
import { Search, SlidersHorizontal, ChevronDown } from "lucide-react";
import { getUsers, updateUserRole } from "../services/userManagementService";

interface User {
  id: number;
  name: string;
  email: string;
  roles: { id: number; name: string }[];
}

interface Pagination {
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
}

const availableRoles = ["Super Admin", "Finance", "Support"];

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const currentUserId = Number(localStorage.getItem("user_id"));

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);

      const result = await getUsers({
        page,
        per_page: 10,
        search,
        role: role || undefined,
      });

      setUsers(result.data);
      setPagination({
        current_page: result.current_page,
        last_page: result.last_page,
        total: result.total,
        per_page: result.per_page,
      });
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setLoading(false);
    }
  }, [page, search, role]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (userId: number, newRole: string) => {
    try {
      setUpdatingId(userId);
      await updateUserRole(userId, newRole);
      await loadUsers();
    } catch (error) {
      console.error("Failed to update role:", error);
      alert("Unable to update user role.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="mb-1">User Management</h4>
          <p className="text-muted mb-0">Manage admin users and their roles.</p>
        </div>
        <span className="badge bg-label-primary">
          Total Users: {pagination?.total ?? 0}
        </span>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="list-filter-card mb-4">
            <div className="d-flex flex-column flex-md-row align-items-md-center gap-2">
              <div className="flex-grow-1">
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0"><Search size={16} className="text-secondary" /></span>
                  <input type="text" className="form-control form-control-sm border-start-0 ps-0" placeholder="Search name or email..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                </div>
              </div>
              <button type="button" className={`btn btn-sm ${showFilters || role ? "btn-primary" : "btn-outline-secondary"} d-inline-flex align-items-center justify-content-center gap-2`} aria-expanded={showFilters} onClick={() => setShowFilters((visible) => !visible)}>
                <SlidersHorizontal size={15} /> Filters{role ? " (1)" : ""}<ChevronDown size={14} className={showFilters ? "filter-chevron is-open" : "filter-chevron"} />
              </button>
              {role && <button type="button" className="btn btn-sm btn-link text-secondary p-0 text-decoration-none" onClick={() => { setRole(""); setPage(1); }}>Clear all</button>}
            </div>
            {showFilters && <div className="row g-2 align-items-end border-top mt-3 pt-3">
              <div className="col-12 col-sm-6 col-lg-4">
                <label className="form-label small fw-semibold text-secondary mb-1">Role</label>
                <select className="form-select form-select-sm" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
                  <option value="">All Roles</option>
                  {availableRoles.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
            </div>}
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Change Role</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="text-center py-4">
                      Loading users...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-4">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((user, index) => (
                    <tr key={user.id}>
                      <td>{(page - 1) * 10 + index + 1}</td>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td>
                        {user.roles.map((item) => (
                          <span
                            key={item.id}
                            className="badge bg-label-info me-1"
                          >
                            {item.name}
                          </span>
                        ))}
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          value={user.roles[0]?.name ?? ""}
                          disabled={
                            user.id === currentUserId || updatingId === user.id
                          }
                          onChange={(e) =>
                            handleRoleChange(user.id, e.target.value)
                          }
                        >
                          <option value="" disabled>
                            Select role
                          </option>
                          {availableRoles.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                        {updatingId === user.id && (
                          <small className="text-muted">Updating...</small>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="d-flex justify-content-between align-items-center mt-3">
            <small className="text-muted">
              Showing {users.length} of {pagination?.total ?? 0} users
            </small>

            <div className="d-flex gap-2">
              <button
                className="btn btn-outline-primary btn-sm"
                disabled={!pagination || page <= 1}
                onClick={() => setPage((prev) => prev - 1)}
              >
                Previous
              </button>

              <span className="align-self-center small">
                Page {pagination?.current_page ?? 1} of{" "}
                {pagination?.last_page ?? 1}
              </span>

              <button
                className="btn btn-outline-primary btn-sm"
                disabled={!pagination || page >= pagination.last_page}
                onClick={() => setPage((prev) => prev + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
