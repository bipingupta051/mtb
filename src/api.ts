export type SessionUser = {
  id: string;
  name: string;
  email: string;
  shopName: string;
  role: "SHOPKEEPER";
};

export type InvoiceRecord = {
  id: string;
  customer: string;
  initials: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  status: "Paid" | "Pending" | "Overdue";
  color: string;
  items: InvoiceLineItem[];
};

export type InvoiceLineItem = {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type InvoiceItemInput = {
  name: string;
  quantity: number;
  unitPrice: number;
};

export type PaymentMethod = "UPI" | "CARD" | "CASH" | "BANK";

export type ProductRecord = {
  id: string;
  name: string;
  category: string;
  sku: string;
  stock: number;
  price: number;
};

export type CustomerRecord = {
  id: string;
  name: string;
  initials: string;
  orders: number;
  spent: number;
  since: string;
  color: string;
};

export type DashboardSummary = {
  salesToday: number;
  invoicesToday: number;
  averageToday: number;
  paymentsDue: number;
  pendingCount: number;
  lowStockCount: number;
  salesTrend: { day: string; total: number }[];
  paymentMethods: { method: PaymentMethod; count: number; total: number }[];
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError("Cannot reach the Myapp API. Start the backend and database, then try again.", 0);
  }

  if (response.status === 204) return undefined as T;

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : response.status >= 500
          ? "The Myapp API is unavailable. Check that the backend and database are running."
          : "The request failed. Please try again.";
    throw new ApiError(message, response.status);
  }
  return body as T;
}

export const api = {
  register: (input: { fullName: string; shopName: string; email: string; password: string }) =>
    request<{ user: SessionUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  login: (input: { email: string; password: string }) =>
    request<{ user: SessionUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  logout: () => request<void>("/auth/logout", { method: "POST" }),
  me: () => request<{ user: SessionUser }>("/auth/me"),
  shopLogo: () => request<{ dataUrl: string | null }>("/shop/logo"),
  updateShopLogo: (dataUrl: string | null) =>
    request<{ dataUrl: string | null }>("/shop/logo", {
      method: "PUT",
      body: JSON.stringify({ dataUrl }),
    }),
  summary: () => request<DashboardSummary>("/dashboard/summary"),
  invoices: () => request<InvoiceRecord[]>("/invoices"),
  createInvoice: (input: { customerName: string; items: InvoiceItemInput[]; method: PaymentMethod }) =>
    request<InvoiceRecord>("/invoices", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  products: () => request<ProductRecord[]>("/products"),
  createProduct: (input: { name: string; category: string; sku: string; stock: number; price: number }) =>
    request<ProductRecord>("/products", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  customers: () => request<CustomerRecord[]>("/customers"),
};
