import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { ResetPasswordPage } from "./ResetPasswordPage";

describe("ResetPasswordPage", () => {
  it("disables password submission when the reset token is missing", () => {
    render(
      <MemoryRouter initialEntries={["/reset-password"]}>
        <QueryClientProvider client={new QueryClient()}><ResetPasswordPage /></QueryClientProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText(/reset link is invalid/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /save new password/i })).toBeDisabled();
  });
});
