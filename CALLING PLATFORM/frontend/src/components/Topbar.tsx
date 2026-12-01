import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, UserCircle } from "lucide-react";
import api from "../services/api";

export default function Topbar() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      await api.post("/logout");
    } catch (error) {
      console.error("Logout API error:", error);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login", { replace: true });
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h3>Admin Panel</h3>
        <span>Manage your platform</span>
      </div>

      <div className="topbar-right">
        <div className="topbar-profile">
          <div className="profile-avatar">
            <UserCircle size={23} />
          </div>

          <div className="profile-info">
            <strong>{user.name || "Admin"}</strong>
            <small>{user.roles?.[0] || "User"}</small>
          </div>
        </div>
        <button
          type="button"
          className="topbar-logout"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut size={16} />
          <span>{loggingOut ? "Logging out..." : "Logout"}</span>
        </button>
      </div>
    </header>
  );
}
