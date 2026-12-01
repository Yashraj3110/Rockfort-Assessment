import { useEffect, useState } from "react";
import api from "../services/api";

interface Permission {
  id: number;
  name: string;
}

interface Role {
  id: number;
  name: string;
  permissions: Permission[];
}
export default function RolePermissions() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch roles and permissions.
  const loadData = async () => {
    try {
      setLoading(true);

      const response = await api.get("/admin/roles");
      const result = response.data.data;

      setRoles(result.roles);
      setPermissions(result.permissions);

      if (result.roles.length > 0) {
        const currentRole =
          result.roles.find((role: Role) => role.id === selectedRole?.id) ??
          result.roles[0];

        setSelectedRole(currentRole);

        setSelectedPermissions(
          currentRole.permissions.map(
            (permission: Permission) => permission.name,
          ),
        );
      }
    } catch (error) {
      console.error("Failed to load roles:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Change selected role.
  const selectRole = (role: Role) => {
    setSelectedRole(role);

    setSelectedPermissions(
      role.permissions.map((permission) => permission.name),
    );
  };

  // Toggle permission checkbox.
  const togglePermission = (permissionName: string) => {
    setSelectedPermissions((previous) =>
      previous.includes(permissionName)
        ? previous.filter((item) => item !== permissionName)
        : [...previous, permissionName],
    );
  };

  // Save permissions for selected role.
  const handleSave = async () => {
    if (!selectedRole) return;

    try {
      setSaving(true);

      await api.put(`/admin/roles/${selectedRole.id}/permissions`, {
        permissions: selectedPermissions,
      });

      alert("Permissions updated successfully.");

      await loadData();
    } catch (error) {
      console.error("Failed to update permissions:", error);
      alert("Unable to update permissions.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center p-5">Loading roles and permissions...</div>
    );
  }

  return (
    <div className="container-fluid">
      {/* Page heading */}
      <div className="mb-4">
        <h4 className="mb-1">Role & Permission Management</h4>
        <p className="text-muted mb-0">
          Manage permissions assigned to each role.
        </p>
      </div>

      <div className="row g-4">
        {/* Roles list */}
        <div className="col-lg-4">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Roles</h5>
            </div>

            <div className="list-group list-group-flush">
              {roles.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  className={`list-group-item list-group-item-action ${
                    selectedRole?.id === role.id ? "active" : ""
                  }`}
                  onClick={() => selectRole(role)}
                >
                  <div className="d-flex justify-content-between align-items-center">
                    <span>{role.name}</span>

                    {/* <span className="badge bg-secondary">
                      {role.users_count} users
                    </span> */}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Permissions list */}
        <div className="col-lg-8">
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
              <div>
                <h5 className="mb-1">
                  {selectedRole?.name ?? "Select a role"}
                </h5>

                <small className="text-muted">
                  {selectedPermissions.length} permissions selected
                </small>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedRole || saving}
                onClick={handleSave}
              >
                {saving ? "Saving..." : "Save Permissions"}
              </button>
            </div>

            <div className="card-body">
              {!selectedRole ? (
                <p className="text-muted">
                  Select a role to manage permissions.
                </p>
              ) : permissions.length === 0 ? (
                <p className="text-muted">No permissions available.</p>
              ) : (
                <div className="row g-3">
                  {permissions.map((permission) => (
                    <div className="col-md-6" key={permission.id}>
                      <label className="form-check border rounded p-3 d-flex gap-2 align-items-center">
                        <input
                          className="form-check-input mt-0"
                          type="checkbox"
                          checked={selectedPermissions.includes(
                            permission.name,
                          )}
                          onChange={() => togglePermission(permission.name)}
                        />

                        <span className="form-check-label">
                          {permission.name.replace(/_/g, " ")}
                        </span>
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card-footer text-muted small">
              Permission changes are applied after saving.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
