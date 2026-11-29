import { useQuery } from "@tanstack/react-query";
import { Search, Users } from "lucide-react";
import { useState } from "react";
import { getCustomers } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { formatDateTime, formatMoney } from "../lib/format";

export function CustomersPage() {
  const customers = useQuery({ queryKey: ["admin-customers"], queryFn: getCustomers });
  const [search, setSearch] = useState("");

  if (customers.isPending) return <LoadingState label="Loading customers…" />;
  if (customers.isError) return <ErrorState message={customers.error.message} retry={() => void customers.refetch()} />;

  const q = search.trim().toLowerCase();
  const filtered = customers.data.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone && c.phone.toLowerCase().includes(q)),
  );

  return (
    <div className="stack">
      <div className="section-heading">
        <div>
          <h2>Customer Directory ({customers.data.length})</h2>
          <p>View customer order history, lifetime spend, and contact details.</p>
        </div>
        <div className="search-inline">
          <Search size={17} />
          <input
            type="search"
            placeholder="Search name, email or phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {!filtered.length ? (
        <EmptyState title="No customers found" message="Try clearing your search filter." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Lifetime Spend</th>
                <th>Last Order</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong><Users size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />{c.name}</strong>
                    <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>{c.email}</div>
                  </td>
                  <td>{c.phone || "—"}</td>
                  <td><strong>{c.orderCount}</strong></td>
                  <td><strong style={{ color: "var(--leaf)" }}>{formatMoney(c.totalSpent)}</strong></td>
                  <td>{c.lastOrderAt ? formatDateTime(c.lastOrderAt) : "No orders yet"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
