import { useQuery } from "@tanstack/react-query";
import {
  CircleUserRound,
  Home,
  LogIn,
  MapPin,
  Menu,
  Package,
  ShoppingBasket,
  ShoppingCart,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { getCart } from "../api/store";
import { useAuth } from "../context/AuthContext";

const navigation = [
  { to: "/", label: "Shop", icon: Home },
  { to: "/orders", label: "Orders", icon: Package, protected: true },
  { to: "/addresses", label: "Addresses", icon: MapPin, protected: true },
];

export function StorefrontLayout() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const cart = useQuery({ queryKey: ["cart"], queryFn: getCart, enabled: Boolean(user) });
  const cartCount = cart.data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">
        <div className="container header-inner">
          <Link className="brand" to="/" aria-label="DRC Krishna Gen Store home">
            <span className="brand-mark" aria-hidden="true">
              <ShoppingBasket size={25} />
            </span>
            <span>
              <strong>DRC Krishna</strong>
              <small>Gen Store</small>
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {navigation.map(({ to, label, protected: protectedLink }) =>
              protectedLink && !user ? null : (
                <NavLink key={to} className="nav-link" to={to} end={to === "/"}>
                  {label}
                </NavLink>
              ),
            )}
          </nav>

          <div className="header-actions">
            {user ? (
              <Link className="icon-link account-link" to="/profile">
                <CircleUserRound aria-hidden="true" />
                <span>{user.name.split(" ")[0]}</span>
              </Link>
            ) : (
              <Link className="button button--small button--ghost" to="/login">
                <LogIn size={18} aria-hidden="true" /> Sign in
              </Link>
            )}
            <Link className="cart-link" to={user ? "/cart" : "/login?returnTo=%2Fcart"}>
              <ShoppingCart aria-hidden="true" />
              <span>Cart</span>
              {user && <span className="cart-count">{cartCount}</span>}
            </Link>
            <button
              className="menu-button"
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((value) => !value)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="mobile-menu" aria-label="Mobile navigation">
            {navigation.map(({ to, label, protected: protectedLink }) =>
              protectedLink && !user ? null : (
                <NavLink key={to} to={to} onClick={() => setMenuOpen(false)}>
                  {label}
                </NavLink>
              ),
            )}
            <NavLink to={user ? "/profile" : "/login"} onClick={() => setMenuOpen(false)}>
              {user ? "Profile" : "Sign in"}
            </NavLink>
          </nav>
        )}
      </header>

      <main id="main-content">
        <Outlet />
      </main>

      <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
        <NavLink to="/" end>
          <Home aria-hidden="true" /> <span>Shop</span>
        </NavLink>
        <NavLink to={user ? "/orders" : "/login?returnTo=%2Forders"}>
          <Package aria-hidden="true" /> <span>Orders</span>
        </NavLink>
        <NavLink to={user ? "/cart" : "/login?returnTo=%2Fcart"}>
          <ShoppingCart aria-hidden="true" /> <span>Cart</span>
          {user && cartCount > 0 && <b>{cartCount}</b>}
        </NavLink>
        <NavLink to={user ? "/profile" : "/login"}>
          <CircleUserRound aria-hidden="true" /> <span>Account</span>
        </NavLink>
      </nav>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong>DRC Krishna Gen Store</strong>
            <p>Fresh essentials, everyday value, delivered locally.</p>
            <p style={{ marginTop: "4px" }}>
              📞 Store Support: <a href="tel:+917503797407" style={{ color: "inherit", fontWeight: 700, textDecoration: "underline" }}>+91 75037 97407</a>
            </p>
          </div>
          <p>Secure checkout · Local delivery · Trusted service</p>
        </div>
      </footer>
    </div>
  );
}
