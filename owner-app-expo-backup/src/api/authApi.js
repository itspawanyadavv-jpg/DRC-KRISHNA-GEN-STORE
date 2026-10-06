import { apiRequest } from "./api";

export async function loginOwner(email, password) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
}
