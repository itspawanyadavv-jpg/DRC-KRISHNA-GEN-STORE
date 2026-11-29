import {
  Boxes,
  ChartNoAxesCombined,
  Layers3,
  LogOut,
  Menu,
  PackageSearch,
  Store,
  Tag,
  UserRound,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navigation = [
  { to: "/", label: "Dashboard", icon: ChartNoAxesCombined, end: true },
  { to: "/orders", label: "Orders", icon: PackageSearch },
  { to: "/products", label: "Products", icon: Boxes },
  { to: "/inventory", label: "Smart Inventory", icon: Warehouse },
  { to: "/categories", label: "Categories", icon: Layers3 },
  { to: "/coupons", label: "Coupons & Offers", icon: Tag },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/profile", label: "Account", icon: UserRound },
];

const titles: Record<string, string> = {
  "/": "Store overview & analytics",
  "/inventory": "Smart Inventory Management",
  "/products": "Products & pricing",
  "/categories": "Categories",
  "/orders": "Order management",
  "/coupons": "Coupons & discounts",
  "/customers": "Customer directory",
  "/profile": "Owner account",
};

export function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const title = location.pathname.startsWith("/orders/")
    ? "Order details"
    : titles[location.pathname] ?? "Owner portal";

  return (
    <div className="admin-shell">
      {menuOpen && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          type="button"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={menuOpen ? "sidebar sidebar--open" : "sidebar"}>
        <div className="brand">
          <span className="brand-mark"><Store /></span>
          <span>
            <strong>DRC Krishna</strong>
            <small>Owner portal</small>
          </span>
          <button
            className="icon-button sidebar-close"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          >
            <X />
          </button>
        </div>
        <nav className="sidebar-nav" aria-label="Owner navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              <Icon />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="owner-identity">
            <span>{user?.name.charAt(0).toUpperCase()}</span>
            <div>
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
            </div>
          </div>
          <button type="button" onClick={logout}>
            <LogOut /> Sign out
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="topbar">
          <button
            className="icon-button menu-button"
            type="button"
            aria-label="Open navigation"
            onClick={() => setMenuOpen(true)}
          >
            <Menu />
          </button>
          <div>
            <span className="eyebrow">DRC Krishna Gen Store</span>
            <h1>{title}</h1>
          </div>
          <NavLink className="topbar-account" to="/profile">
            <UserRound />
            <span>{user?.name}</span>
          </NavLink>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
