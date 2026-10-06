import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ProtectedRoute } from "./ProtectedRoute";

function CurrentLocation() {
  const location = useLocation();
  return <div>{location.pathname}{location.search}</div>;
}

describe("ProtectedRoute", () => {
  it("redirects signed-out visitors and preserves a safe return path", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <MemoryRouter initialEntries={["/orders/42?tab=payment"]}>
        <QueryClientProvider client={client}>
          <AuthProvider>
            <Routes>
              <Route element={<ProtectedRoute />}><Route path="/orders/:id" element={<div>Private order</div>} /></Route>
              <Route path="/login" element={<CurrentLocation />} />
            </Routes>
          </AuthProvider>
        </QueryClientProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText("/login?returnTo=%2Forders%2F42%3Ftab%3Dpayment")).toBeInTheDocument();
  });
});
