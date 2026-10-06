import { apiRequest } from "./client";
import { Address, AddressInput, DeliveryCheck } from "../types";

export const addressApi = {
  getAddresses: () => apiRequest<Address[]>("/api/addresses"),

  addAddress: (address: AddressInput) =>
    apiRequest<Address>("/api/addresses", {
      method: "POST",
      body: JSON.stringify(address),
    }),

  updateAddress: (id: number, address: AddressInput) =>
    apiRequest<Address>(`/api/addresses/${id}`, {
      method: "PUT",
      body: JSON.stringify(address),
    }),

  deleteAddress: (id: number) =>
    apiRequest<void>(`/api/addresses/${id}`, {
      method: "DELETE",
    }),

  checkDelivery: (latitude: number, longitude: number) =>
    apiRequest<DeliveryCheck>(
      `/api/addresses/check?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(longitude)}`
    ),
};
