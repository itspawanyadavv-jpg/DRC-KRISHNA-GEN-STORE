import { Product } from "../types";

export type AuthStackParamList = {
  Login: { initialRole?: "CUSTOMER" | "ADMIN" } | undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: { token?: string } | undefined;
};

export type CustomerTabParamList = {
  HomeTab: undefined;
  CategoriesTab: undefined;
  CartTab: undefined;
  OrdersTab: undefined;
  ProfileTab: undefined;
};

export type CustomerStackParamList = {
  MainTabs: undefined;
  Search: { categoryId?: number; query?: string } | undefined;
  ProductDetails: { product: Product };
  Addresses: undefined;
  Checkout: undefined;
  OrderDetails: { orderId: number };
  ChangePassword: undefined;
};

export type OwnerTabParamList = {
  DashboardTab: undefined;
  OrdersTab: undefined;
  ProductsTab: undefined;
  CategoriesTab: undefined;
  ProfileTab: undefined;
};

export type OwnerStackParamList = {
  OwnerTabs: undefined;
  OwnerOrderDetails: { orderId: number };
  OwnerProductForm: { product?: Product };
  OwnerCategories: undefined;
};
