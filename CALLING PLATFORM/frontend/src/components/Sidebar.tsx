import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Bot,
  Users,
  Settings,
  FileBarChart,
  Megaphone,
} from "lucide-react";

import { hasPermission, getUser } from "../services/auth";

const menuItems = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    permission: "view_dashboard",
  },
  {
    name: "Organizations",
    path: "/organizations",
    icon: Building2,
    permission: "view_organizations",
  },
  {
    name: "AI Agents",
    path: "/agents",
    icon: Bot,
    permission: "view_agents",
  },
  {
    name: "Campaigns",
    path: "/campaigns",
    icon: Megaphone,
    permission: "manage_campaigns",
  },
  {
    name: "Packages",
    path: "/packages",
    icon: Bot,
    permission: "view_agents",
  },
  {
    name: "Financial Reports",
    path: "/finance",
    icon: FileBarChart,
    permission: "view_financial_reports",
  },
  {
    name: "Users",
    path: "/users",
    icon: Users,
    role: "Super Admin",
  },
  {
    name: "Role & Permissions",
    path: "/role-permissions",
    icon: Settings,
    role: "Super Admin",
  },
];

export default function Sidebar() {
  const user = getUser();

  // Check whether the logged-in user is Super Admin.
  const isSuperAdmin = user?.roles?.includes("Super Admin") ?? false;

  return (
    <aside className="sidebar">
      <h3 className="brand">Call Force AI</h3>

      <nav>
        {menuItems
          .filter((item) =>
            "role" in item ? isSuperAdmin : hasPermission(item.permission),
          )
          .map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  isActive ? "nav-item active" : "nav-item"
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
      </nav>

      {/* <div className="sidebar-user">
        <strong>{user?.name}</strong>
        <small>{user?.roles?.[0]}</small>
      </div> */}
    </aside>
  );
}
