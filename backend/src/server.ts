import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type ErrorRequestHandler, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { z } from "zod";
import { clearSessionCookie, requireAuthContext, requireShopkeeper, setSessionCookie } from "./auth.js";
import { pool } from "./db.js";

const port = Number(process.env.PORT ?? 4000);
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be configured with at least 32 characters.");
}

const app = express();
const api = express.Router();
const allowedOrigins = new Set(
  (process.env.WEB_ORIGINS ?? "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("This web origin is not allowed by the API."));
  },
  credentials: true,
}));
app.put("/api/shop/logo", express.json({ limit: "720kb" }));
app.use(express.json({ limit: "64kb" }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

const registerSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  shopName: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

const invoiceItemSchema = z.object({
  name: z.string().trim().min(1).max(160),
  quantity: z.number().int().min(1).max(100000),
  unitPrice: z.number().finite().positive().max(9999999999.99)
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, "Item prices can have at most two decimal places."),
});

const invoiceSchema = z.object({
  customerName: z.string().trim().min(1).max(160),
  items: z.array(invoiceItemSchema).min(1).max(100),
  method: z.enum(["UPI", "CARD", "CASH", "BANK"]).default("UPI"),
});

const shopLogoSchema = z.object({
  dataUrl: z.string().max(700000).nullable(),
});

const productSchema = z.object({
  name: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(80),
  sku: z.string().trim().max(64).optional(),
  stock: z.number().int().min(0).max(10000000),
  price: z.number().finite().positive().max(999999999),
});

type UserRow = {
  id: string;
  shop_id: string;
  full_name: string;
  email: string;
  password_hash: string;
  role: "SHOPKEEPER";
  shop_name: string;
};

function publicUser(row: UserRow) {
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    shopName: row.shop_name,
    role: row.role,
  };
}

function issueSession(response: Response, user: UserRow): void {
  setSessionCookie(response, {
    userId: user.id,
    shopId: user.shop_id,
    role: user.role,
  });
}

function zodErrorMessage(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join(". ");
}

function decodeShopLogo(dataUrl: string): Buffer | null {
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) return null;
  const encoded = match[1];
  const image = Buffer.from(encoded, "base64");
  if (
    image.length > 512 * 1024 ||
    image.toString("base64") !== encoded ||
    image[0] !== 0xff ||
    image[1] !== 0xd8 ||
    image[2] !== 0xff
  ) {
    return null;
  }
  return image;
}

function isPostgresError(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error &&
    (error as { code?: string }).code === code;
}

type InvoiceItemResponse = {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

type InvoiceRow = {
  id: string;
  invoice_code: string;
  customer_name: string;
  amount: string | number;
  payment_method: string;
  status: string;
  created_at: Date;
};

function invoiceResponse(row: InvoiceRow, items: InvoiceItemResponse[] = []) {
  const initials = row.customer_name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return {
    id: row.invoice_code,
    customer: row.customer_name,
    initials,
    date: new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(row.created_at)),
    amount: Number(row.amount),
    method: row.payment_method,
    status: row.status[0] + row.status.slice(1).toLowerCase(),
    color: "mint",
    items,
  };
}

api.get("/health", async (_request, response) => {
  await pool.query("SELECT 1");
  response.json({ status: "ok", database: "connected" });
});

api.post("/auth/register", authLimiter, async (request, response) => {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }

  const { fullName, shopName, password } = parsed.data;
  const email = parsed.data.email.toLowerCase();
  const client = await pool.connect();
  try {
    const shopId = randomUUID();
    const userId = randomUUID();
    const passwordHash = await bcrypt.hash(password, 12);
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO shops (id, name) VALUES ($1, $2)",
      [shopId, shopName],
    );
    await client.query(
      `INSERT INTO shopkeepers (id, shop_id, full_name, email, password_hash)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, shopId, fullName, email, passwordHash],
    );
    await client.query("COMMIT");

    const user: UserRow = {
      id: userId,
      shop_id: shopId,
      full_name: fullName,
      email,
      password_hash: passwordHash,
      role: "SHOPKEEPER",
      shop_name: shopName,
    };
    issueSession(response, user);
    response.status(201).json({ user: publicUser(user) });
  } catch (error) {
    await client.query("ROLLBACK");
    if (isPostgresError(error, "23505")) {
      response.status(409).json({ error: "An account with this email already exists." });
      return;
    }
    throw error;
  } finally {
    client.release();
  }
});

api.post("/auth/login", authLimiter, async (request, response) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const result = await pool.query<UserRow>(
    `SELECT u.id, u.shop_id, u.full_name, u.email, u.password_hash, u.role, s.name AS shop_name
     FROM shopkeepers u
     JOIN shops s ON s.id = u.shop_id
     WHERE lower(u.email) = $1`,
    [email],
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
    response.status(401).json({ error: "Email or password is incorrect." });
    return;
  }

  issueSession(response, user);
  response.json({ user: publicUser(user) });
});

api.post("/auth/logout", (_request, response) => {
  clearSessionCookie(response);
  response.status(204).end();
});

api.get("/shop/logo", requireShopkeeper, async (request, response) => {
  const { shopId } = requireAuthContext(request);
  const result = await pool.query<{ shop_logo: Buffer | null }>(
    "SELECT shop_logo FROM shops WHERE id = $1",
    [shopId],
  );
  const logo = result.rows[0]?.shop_logo ?? null;
  response.json({
    dataUrl: logo ? `data:image/jpeg;base64,${logo.toString("base64")}` : null,
  });
});

api.put("/shop/logo", requireShopkeeper, async (request, response) => {
  const parsed = shopLogoSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Choose a JPG or PNG shop image to upload." });
    return;
  }

  const logo = parsed.data.dataUrl === null ? null : decodeShopLogo(parsed.data.dataUrl);
  if (parsed.data.dataUrl !== null && !logo) {
    response.status(400).json({ error: "The shop image is invalid or too large. Choose a JPG or PNG image under 512 KB after optimization." });
    return;
  }

  const { shopId } = requireAuthContext(request);
  const result = await pool.query(
    "UPDATE shops SET shop_logo = $1 WHERE id = $2",
    [logo, shopId],
  );
  if (result.rowCount === 0) {
    response.status(404).json({ error: "Shop profile not found." });
    return;
  }
  response.json({ dataUrl: parsed.data.dataUrl });
});

api.get("/auth/me", requireShopkeeper, async (request, response) => {
  const auth = requireAuthContext(request);
  const result = await pool.query<UserRow>(
    `SELECT u.id, u.shop_id, u.full_name, u.email, u.password_hash, u.role, s.name AS shop_name
     FROM shopkeepers u
     JOIN shops s ON s.id = u.shop_id
     WHERE u.id = $1 AND u.shop_id = $2`,
    [auth.userId, auth.shopId],
  );
  const user = result.rows[0];
  if (!user) {
    clearSessionCookie(response);
    response.status(401).json({ error: "Account not found. Please sign in again." });
    return;
  }
  response.json({ user: publicUser(user) });
});

api.get("/dashboard/summary", requireShopkeeper, async (request, response) => {
  const { shopId } = requireAuthContext(request);
  const [result, trend] = await Promise.all([pool.query<{
    sales_today: string;
    invoices_today: number;
    average_today: string;
    payments_due: string;
    pending_count: number;
    low_stock_count: number;
    upi_count: number;
    upi_total: string;
    card_count: number;
    card_total: string;
    cash_count: number;
    cash_total: string;
    bank_count: number;
    bank_total: string;
  }>(
    `SELECT
       COALESCE(SUM(amount) FILTER (WHERE created_at >= CURRENT_DATE), 0)::text AS sales_today,
       COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE)::int AS invoices_today,
       COALESCE(AVG(amount) FILTER (WHERE created_at >= CURRENT_DATE), 0)::text AS average_today,
       COALESCE(SUM(amount) FILTER (WHERE status IN ('PENDING', 'OVERDUE')), 0)::text AS payments_due,
       COUNT(*) FILTER (WHERE status IN ('PENDING', 'OVERDUE'))::int AS pending_count,
       COUNT(*) FILTER (WHERE payment_method = 'UPI')::int AS upi_count,
       COALESCE(SUM(amount) FILTER (WHERE payment_method = 'UPI'), 0)::text AS upi_total,
       COUNT(*) FILTER (WHERE payment_method = 'CARD')::int AS card_count,
       COALESCE(SUM(amount) FILTER (WHERE payment_method = 'CARD'), 0)::text AS card_total,
       COUNT(*) FILTER (WHERE payment_method = 'CASH')::int AS cash_count,
       COALESCE(SUM(amount) FILTER (WHERE payment_method = 'CASH'), 0)::text AS cash_total,
       COUNT(*) FILTER (WHERE payment_method = 'BANK')::int AS bank_count,
       COALESCE(SUM(amount) FILTER (WHERE payment_method = 'BANK'), 0)::text AS bank_total,
       (SELECT COUNT(*)::int FROM products WHERE shop_id = $1 AND stock <= 5) AS low_stock_count
     FROM invoices
     WHERE shop_id = $1`,
    [shopId],
  ), pool.query<{ day: string; total: string }>(
    `SELECT to_char(calendar.day, 'YYYY-MM-DD') AS day,
       COALESCE(SUM(i.amount), 0)::text AS total
     FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, INTERVAL '1 day')
       AS calendar(day)
     LEFT JOIN invoices i
       ON i.shop_id = $1
       AND i.created_at >= calendar.day
       AND i.created_at < calendar.day + INTERVAL '1 day'
     GROUP BY calendar.day
     ORDER BY calendar.day`,
    [shopId],
  )]);
  const row = result.rows[0];
  response.json({
    salesToday: Number(row.sales_today),
    invoicesToday: Number(row.invoices_today),
    averageToday: Number(row.average_today),
    paymentsDue: Number(row.payments_due),
    pendingCount: Number(row.pending_count),
    lowStockCount: Number(row.low_stock_count),
    salesTrend: trend.rows.map((item) => ({ day: item.day, total: Number(item.total) })),
    paymentMethods: [
      { method: "UPI", count: Number(row.upi_count), total: Number(row.upi_total) },
      { method: "CARD", count: Number(row.card_count), total: Number(row.card_total) },
      { method: "CASH", count: Number(row.cash_count), total: Number(row.cash_total) },
      { method: "BANK", count: Number(row.bank_count), total: Number(row.bank_total) },
    ],
  });
});

api.get("/invoices", requireShopkeeper, async (request, response) => {
  const { shopId } = requireAuthContext(request);
  const result = await pool.query<InvoiceRow>(
    `SELECT id, invoice_code, customer_name, amount, payment_method, status, created_at
     FROM invoices
     WHERE shop_id = $1
     ORDER BY created_at DESC
     LIMIT 200`,
    [shopId],
  );
  const invoiceIds = result.rows.map((row) => row.id);
  const items = invoiceIds.length
    ? await pool.query<{
      invoice_id: string;
      name: string;
      quantity: number;
      unit_price: string;
      line_total: string;
    }>(
      `SELECT invoice_id, name, quantity, unit_price::text AS unit_price, line_total::text AS line_total
       FROM invoice_items
       WHERE shop_id = $1 AND invoice_id = ANY($2::uuid[])
       ORDER BY invoice_id, sort_order`,
      [shopId, invoiceIds],
    )
    : { rows: [] };
  const itemsByInvoice = new Map<string, InvoiceItemResponse[]>();
  for (const item of items.rows) {
    const invoiceItems = itemsByInvoice.get(item.invoice_id) ?? [];
    invoiceItems.push({
      name: item.name,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unit_price),
      lineTotal: Number(item.line_total),
    });
    itemsByInvoice.set(item.invoice_id, invoiceItems);
  }
  response.json(result.rows.map((row) => invoiceResponse(row, itemsByInvoice.get(row.id) ?? [])));
});

api.post("/invoices", requireShopkeeper, async (request, response) => {
  const parsed = invoiceSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }

  const auth = requireAuthContext(request);
  const { customerName, method } = parsed.data;
  const invoiceItems = parsed.data.items.map((item) => {
    const unitPriceCents = Math.round(item.unitPrice * 100);
    return {
      name: item.name,
      quantity: item.quantity,
      unitPriceCents,
      unitPrice: (unitPriceCents / 100).toFixed(2),
      lineTotal: unitPriceCents * item.quantity / 100,
    };
  });
  const totalCents = invoiceItems.reduce((total, item) => total + item.unitPriceCents * item.quantity, 0);
  if (!Number.isSafeInteger(totalCents) || totalCents < 1 || totalCents > 999999999999) {
    response.status(400).json({ error: "The invoice total is outside the supported range." });
    return;
  }
  const amount = (totalCents / 100).toFixed(2);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const customer = await client.query<{ id: string }>(
      `INSERT INTO customers (id, shop_id, name, name_key)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (shop_id, name_key) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [randomUUID(), auth.shopId, customerName, customerName.toLowerCase()],
    );
    const invoiceId = randomUUID();
    const invoiceCode = `INV-${randomBytes(10).toString("hex").toUpperCase()}`;
    const result = await client.query<InvoiceRow>(
      `INSERT INTO invoices
         (id, invoice_code, shop_id, customer_id, customer_name, amount, payment_method, status, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING', $8)
       RETURNING id, invoice_code, customer_name, amount, payment_method, status, created_at`,
      [invoiceId, invoiceCode, auth.shopId, customer.rows[0].id, customerName, amount, method, auth.userId],
    );
    const lineParameters: (string | number)[] = [];
    const lineValues = invoiceItems.map((item, index) => {
      const offset = index * 7;
      lineParameters.push(randomUUID(), invoiceId, auth.shopId, index, item.name, item.quantity, item.unitPrice);
      return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6}, $${offset + 7})`;
    });
    await client.query(
      `INSERT INTO invoice_items (id, invoice_id, shop_id, sort_order, name, quantity, unit_price)
       VALUES ${lineValues.join(", ")}`,
      lineParameters,
    );
    await client.query("COMMIT");
    response.status(201).json(invoiceResponse(result.rows[0], invoiceItems.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPriceCents / 100,
      lineTotal: item.lineTotal,
    }))));
  } catch (error) {
    await client.query("ROLLBACK");
    if (isPostgresError(error, "23505")) {
      response.status(409).json({ error: "Could not assign a unique invoice number. Please try again." });
      return;
    }
    throw error;
  } finally {
    client.release();
  }
});

api.get("/products", requireShopkeeper, async (request, response) => {
  const { shopId } = requireAuthContext(request);
  const result = await pool.query(
    `SELECT id, name, category, sku, stock, price::text AS price
     FROM products
     WHERE shop_id = $1
     ORDER BY name`,
    [shopId],
  );
  response.json(result.rows.map((row) => ({ ...row, price: Number(row.price) })));
});

api.post("/products", requireShopkeeper, async (request, response) => {
  const parsed = productSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: zodErrorMessage(parsed.error) });
    return;
  }

  const auth = requireAuthContext(request);
  const { name, category, stock, price } = parsed.data;
  const sku = parsed.data.sku?.trim() || `SKU-${randomUUID().slice(0, 8).toUpperCase()}`;
  try {
    const result = await pool.query(
      `INSERT INTO products (id, shop_id, name, category, sku, stock, price)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, category, sku, stock, price::text AS price`,
      [randomUUID(), auth.shopId, name, category, sku, stock, price],
    );
    response.status(201).json({ ...result.rows[0], price: Number(result.rows[0].price) });
  } catch (error) {
    if (isPostgresError(error, "23505")) {
      response.status(409).json({ error: "That SKU is already in use in this shop." });
      return;
    }
    throw error;
  }
});

api.get("/customers", requireShopkeeper, async (request, response) => {
  const { shopId } = requireAuthContext(request);
  const result = await pool.query(
    `SELECT c.id, c.name, c.created_at,
       COUNT(i.invoice_number)::int AS orders,
       COALESCE(SUM(i.amount), 0)::text AS spent
     FROM customers c
     LEFT JOIN invoices i ON i.customer_id = c.id AND i.shop_id = c.shop_id
     WHERE c.shop_id = $1
     GROUP BY c.id
     ORDER BY c.created_at DESC`,
    [shopId],
  );
  response.json(result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    initials: row.name.trim().split(/\s+/).slice(0, 2).map((part: string) => part[0]).join("").toUpperCase(),
    orders: Number(row.orders),
    spent: Number(row.spent),
    since: new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(new Date(row.created_at)),
    color: "mint",
  })));
});

app.use("/api", api);

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  console.error("API request failed:", error);
  if (response.headersSent) return;
  if (typeof error === "object" && error !== null && "status" in error && error.status === 413) {
    response.status(413).json({ error: "Shop images must be at most 512 KB after optimization." });
    return;
  }
  response.status(500).json({ error: "The server could not complete the request." });
};
app.use(errorHandler);

const server = app.listen(port, () => {
  console.log(`Myapp API listening on http://localhost:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void pool.end().then(() => process.exit(0));
    });
  });
}
