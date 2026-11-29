import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CircleUserRound,
  Home,
  LogIn,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingBasket,
  ShoppingCart,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { getCart, getProducts } from "../api/store";
import { useAuth } from "../context/AuthContext";
import { resolveMediaUrl } from "../lib/api";
import { formatMoney } from "../lib/format";
import { useStoreInfo } from "../lib/useStoreInfo";

const navigation = [
  { to: "/", label: "Shop", icon: Home },
  { to: "/orders", label: "Orders", icon: Package, protected: true },
  { to: "/addresses", label: "Addresses", icon: MapPin, protected: true },
];

export function StorefrontLayout() {
  const { user } = useAuth();
  const store = useStoreInfo();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const cart = useQuery({ queryKey: ["cart"], queryFn: getCart, enabled: Boolean(user) });
  const cartCount = cart.data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const cartTotal = cart.data?.total ?? 0;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchText.trim()), 240);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const suggestions = useQuery({
    queryKey: ["live-search", debouncedSearch],
    queryFn: () => getProducts({ q: debouncedSearch, page: 0, size: 6 }),
    enabled: debouncedSearch.length >= 2,
  });

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    const trimmed = searchText.trim();
    navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
  };

  const hideFloatingCart =
    cartCount === 0 ||
    location.pathname.startsWith("/cart") ||
    location.pathname.startsWith("/checkout");

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <div className="drc-topbar">
        <div className="container drc-topbar-inner">
          <span>
            <Truck size={14} aria-hidden="true" />
            {store
              ? `Fresh local delivery within ${store.deliveryRadiusKm} km · Free delivery above ${formatMoney(store.freeDeliveryAbove)}`
              : "Fresh neighbourhood kirana delivered to your doorstep"}
          </span>
          <span className="drc-topbar-pill">
            <Sparkles size={13} aria-hidden="true" /> Live Store Inventory
          </span>
        </div>
      </div>

      <header className="site-header drc-header">
        <div className="container header-inner">
          <Link className="brand" to="/" aria-label="DRC Krishna Gen Store home">
            <span className="brand-mark drc-brand-mark" aria-hidden="true">
              <ShoppingBasket size={24} />
            </span>
            <span>
              <strong>DRC Krishna</strong>
              <small>Fresh Kirana</small>
            </span>
          </Link>

          <div className="drc-header-search" ref={searchRef}>
            <form onSubmit={submitSearch} className="drc-search-box" role="search">
              <Search size={17} className="drc-search-icon" aria-hidden="true" />
              <input
                type="search"
                value={searchText}
                placeholder="Search atta, dal, milk, snacks…"
                aria-label="Search groceries"
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setSearchFocused(true);
                }}
              />
              {searchText && (
                <button
                  type="button"
                  className="drc-search-clear"
                  aria-label="Clear search"
                  onClick={() => setSearchText("")}
                >
                  <X size={15} />
                </button>
              )}
            </form>

            {searchFocused && debouncedSearch.length >= 2 && (
              <div className="drc-search-dropdown" role="listbox">
                {suggestions.isPending ? (
                  <div className="drc-search-empty">Searching store…</div>
                ) : suggestions.data?.content.length ? (
                  <>
                    {suggestions.data.content.map((p) => (
                      <Link
                        key={p.id}
                        to={`/products/${p.id}`}
                        className="drc-search-item"
                        onClick={() => setSearchFocused(false)}
                      >
                        <div className="drc-search-thumb">
                          {p.imageUrl ? (
                            <img src={resolveMediaUrl(p.imageUrl)} alt="" />
                          ) : (
                            <span>{p.name.charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="drc-search-meta">
                          <strong>{p.name}</strong>
                          <small>{p.categoryName ?? "Grocery"}{p.unit ? ` · ${p.unit}` : ""}</small>
                        </div>
                        <span className="drc-search-price">{formatMoney(p.price)}</span>
                      </Link>
                    ))}
                    <button
                      type="button"
                      className="drc-search-all"
                      onClick={() => {
                        setSearchFocused(false);
                        navigate(`/?q=${encodeURIComponent(debouncedSearch)}`);
                      }}
                    >
                      View all results for “{debouncedSearch}” <ArrowRight size={14} />
                    </button>
                  </>
                ) : (
                  <div className="drc-search-empty">No products found for “{debouncedSearch}”</div>
                )}
              </div>
            )}
          </div>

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
            <Link className="cart-link drc-cart-pill" to={user ? "/cart" : "/login?returnTo=%2Fcart"}>
              <ShoppingCart size={18} aria-hidden="true" />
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

      {!hideFloatingCart && (
        <div className="drc-floating-cart-wrap">
          <Link to="/cart" className="drc-floating-cart">
            <div className="drc-floating-cart-info">
              <span className="drc-floating-count">{cartCount} {cartCount === 1 ? "item" : "items"}</span>
              <strong>{formatMoney(cartTotal)}</strong>
            </div>
            <span className="drc-floating-cta">
              View Cart <ArrowRight size={17} />
            </span>
          </Link>
        </div>
      )}

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong>DRC Krishna Gen Store</strong>
            <p>Heritage-modern neighbourhood kirana — fresh staples, dairy, and daily essentials.</p>
          </div>
          <div className="footer-links">
            <Link to="/">Catalog</Link>
            {user && <Link to="/orders">Your orders</Link>}
            {user && <Link to="/addresses">Delivery addresses</Link>}
            <Link to="/privacy">Privacy Policy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
