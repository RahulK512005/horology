import { cookies } from "next/headers";
import type { AddressView, AdminMetrics, CategoryView, OrderView, ProductView, UserView } from "./types";

function getBackendOrigin(): string {
  return process.env.BACKEND_URL || "http://localhost:4000";
}

export class BackendApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function cookieHeader(): Promise<string> {
  try {
    const jar = await cookies();
    const list = jar.getAll();
    return list.map((c) => `${c.name}=${encodeURIComponent(c.value)}`).join("; ");
  } catch {
    return "";
  }
}

export async function backendFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const cookie = await cookieHeader();
  const headers = new Headers(init.headers);
  if (cookie && !headers.has("cookie")) headers.set("cookie", cookie);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");

  const url = new URL(path, getBackendOrigin());
  const response = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new BackendApiError(response.status, payload.error || "Backend request failed.");
  }
  return payload as T;
}

export async function listProducts(ids?: string[]): Promise<ProductView[]> {
  const query = ids && ids.length ? `?ids=${encodeURIComponent(ids.join(","))}` : "";
  const data = await backendFetch<{ products: ProductView[] }>(`/api/catalog${query}`);
  return data.products;
}

export async function getProduct(slug: string): Promise<ProductView | null> {
  try {
    const data = await backendFetch<{ product: ProductView }>(`/api/catalog/${encodeURIComponent(slug)}`);
    return data.product;
  } catch (error) {
    if (error instanceof BackendApiError && error.status === 404) return null;
    throw error;
  }
}

export async function listCategories(): Promise<CategoryView[]> {
  const data = await backendFetch<{ categories: CategoryView[] }>("/api/catalog/categories");
  return data.categories;
}

export async function currentUser(): Promise<UserView | null> {
  const data = await backendFetch<{ user: UserView | null }>("/api/auth/me");
  return data.user;
}

export async function getAccountData(): Promise<{ user: UserView; addresses: AddressView[] } | null> {
  try {
    return await backendFetch<{ user: UserView; addresses: AddressView[] }>("/api/account");
  } catch (error) {
    if (error instanceof BackendApiError && error.status === 401) return null;
    throw error;
  }
}

export async function listUserOrders(): Promise<OrderView[] | null> {
  try {
    const data = await backendFetch<{ orders: OrderView[] }>("/api/account/orders");
    return data.orders;
  } catch (error) {
    if (error instanceof BackendApiError && error.status === 401) return null;
    throw error;
  }
}

export async function getUserOrder(id: string): Promise<{ order: OrderView | null; unauthorized: boolean }> {
  try {
    const data = await backendFetch<{ order: OrderView }>(`/api/account/orders/${encodeURIComponent(id)}`);
    return { order: data.order, unauthorized: false };
  } catch (error) {
    if (error instanceof BackendApiError) {
      if (error.status === 401) return { order: null, unauthorized: true };
      if (error.status === 404) return { order: null, unauthorized: false };
    }
    throw error;
  }
}

export async function getCheckoutStatus(): Promise<boolean> {
  const data = await backendFetch<{ paymentConfigured: boolean }>("/api/checkout/status");
  return data.paymentConfigured;
}

export async function getAdminOverview(section: string, page: number) {
  return backendFetch<{
    metrics: AdminMetrics;
    section: string;
    sections: readonly string[];
    page: number;
    pageSize: number;
    records: Record<string, unknown>[];
    hasNext: boolean;
    categories: CategoryView[];
  }>(`/api/admin/overview?section=${encodeURIComponent(section)}&page=${page}`);
}
