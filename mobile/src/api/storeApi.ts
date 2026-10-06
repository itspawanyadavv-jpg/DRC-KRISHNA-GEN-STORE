import { apiRequest } from "./client";
import { StoreInfo } from "../types";

export const storeApi = {
  getStoreInfo: () =>
    apiRequest<StoreInfo>("/api/store").catch(() => ({
      deliveryRadiusKm: 3,
      minOrderValue: 100,
      deliveryFee: 30,
      freeDeliveryAbove: 500,
    })),
};
