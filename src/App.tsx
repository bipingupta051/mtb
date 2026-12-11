import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Boxes,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Download,
  Eye,
  EyeOff,
  FileText,
  Gauge,
  LayoutDashboard,
  LogOut,
  LogIn,
  LockKeyhole,
  Mail,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  UsersRound,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import { api, ApiError, type CustomerRecord, type DashboardSummary, type InvoiceRecord, type PaymentMethod, type ProductRecord, type SessionUser } from "./api";
import { downloadInvoicePdf } from "./invoicePdf";

type Role = "admin" | "shopkeeper";
type AuthMode = "choose" | "signin" | "register";
type Page = "Overview" | "Invoices" | "Products" | "Customers" | "Team" | "Reports";
type InvoiceDraftItem = { id: number; name: string; quantity: string; unitPrice: string };

const emptyDashboardSummary: DashboardSummary = {
  salesToday: 0,
  invoicesToday: 0,
  averageToday: 0,
  paymentsDue: 0,
  pendingCount: 0,
  lowStockCount: 0,
  salesTrend: [],
  paymentMethods: [],
};

function isPaymentMethod(value: string): value is PaymentMethod {
  return value === "UPI" || value === "CARD" || value === "CASH" || value === "BANK";
}

const team = [
  { name: "Alex Morgan", initials: "AM", role: "Store owner", email: "alex@littleandco.in", status: "Active", color: "lavender" },
  { name: "Sam Patel", initials: "SP", role: "Sales associate", email: "sam@littleandco.in", status: "Active", color: "mint" },
  { name: "Priya Das", initials: "PD", role: "Sales associate", email: "priya@littleandco.in", status: "Active", color: "peach" },
];

const adminNav: { label: Page; icon: typeof Gauge; section: string }[] = [
  { label: "Overview", icon: LayoutDashboard, section: "WORKSPACE" },
  { label: "Invoices", icon: FileText, section: "WORKSPACE" },
  { label: "Products", icon: Boxes, section: "WORKSPACE" },
  { label: "Customers", icon: UsersRound, section: "WORKSPACE" },
  { label: "Team", icon: ShieldCheck, section: "MANAGE" },
  { label: "Reports", icon: BarChart3, section: "MANAGE" },
];

const shopkeeperNav: { label: Page; icon: typeof Gauge; section: string }[] = [
  { label: "Overview", icon: LayoutDashboard, section: "WORKSPACE" },
  { label: "Invoices", icon: FileText, section: "WORKSPACE" },
  { label: "Products", icon: Boxes, section: "WORKSPACE" },
  { label: "Customers", icon: UsersRound, section: "WORKSPACE" },
];

const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const preciseCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

const compactCurrency = (amount: number) => {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}k`;
  return `₹${Math.round(amount)}`;
};

async function optimizeShopImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png"].includes(file.type)) {
    throw new Error("Choose a JPG or PNG image.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Choose an image smaller than 5 MB.");
  }

  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not process the shop image.");

    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    const scale = 512 / Math.max(image.width, image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    context.drawImage(image, (512 - width) / 2, (512 - height) / 2, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const encoded = dataUrl.slice(dataUrl.indexOf(",") + 1);
    if (Math.ceil(encoded.length * 3 / 4) > 512 * 1024) {
      throw new Error("This image could not be reduced enough. Try a simpler photo.");
    }
    return dataUrl;
  } finally {
    image.close();
  }
}

function App() {
  const [signedIn, setSignedIn] = useState(false);
  const [role, setRole] = useState<Role>("shopkeeper");
  const [authMode, setAuthMode] = useState<AuthMode>("choose");
  const [profileName, setProfileName] = useState("");
  const [storeName, setStoreName] = useState("");
  const [shopLogo, setShopLogo] = useState<string | null>(null);
  const [page, setPage] = useState<Page>("Overview");
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>(emptyDashboardSummary);
  const [search, setSearch] = useState("");
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savingShopLogo, setSavingShopLogo] = useState(false);
  const [shopLogoError, setShopLogoError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [authError, setAuthError] = useState("");
  const [dataError, setDataError] = useState("");
  const [dataLoading, setDataLoading] = useState(false);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [invoiceItems, setInvoiceItems] = useState<InvoiceDraftItem[]>([{ id: 0, name: "", quantity: "1", unitPrice: "" }]);
  const [invoiceMethod, setInvoiceMethod] = useState<PaymentMethod>("UPI");
  const [productName, setProductName] = useState("");
  const [productCategory, setProductCategory] = useState("");
  const [productSku, setProductSku] = useState("");
  const [productStock, setProductStock] = useState("0");
  const [productPrice, setProductPrice] = useState("");
  const dataRequestId = useRef(0);
  const shopLogoRequestId = useRef(0);
  const nextInvoiceItemId = useRef(1);
  const nav = role === "admin" ? adminNav : shopkeeperNav;
  const person = role === "admin"
    ? { name: "Alex Morgan", title: "Store owner", initials: "AM" }
    : {
      name: profileName,
      title: "Shopkeeper",
      initials: profileName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
    };

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return invoices;
    return invoices.filter((invoice) =>
      `${invoice.id} ${invoice.customer} ${invoice.method} ${invoice.status}`
        .toLowerCase()
        .includes(query),
    );
  }, [invoices, search]);
  const invoiceTotalCents = invoiceItems.reduce((total, item) => {
    const price = Number(item.unitPrice);
    const quantity = Number(item.quantity);
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(quantity) || quantity < 1) return total;
    return total + Math.round(price * 100) * quantity;
  }, 0);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }

  async function loadShopData(): Promise<void> {
    const requestId = ++dataRequestId.current;
    setDataLoading(true);
    setDataError("");
    try {
      const [nextSummary, nextInvoices, nextProducts, nextCustomers] = await Promise.all([
        api.summary(),
        api.invoices(),
        api.products(),
        api.customers(),
      ]);
      if (requestId !== dataRequestId.current) return;
      setSummary(nextSummary);
      setInvoices(nextInvoices);
      setProducts(nextProducts);
      setCustomers(nextCustomers);
    } catch (error) {
      if (requestId !== dataRequestId.current) return;
      setDataError(error instanceof Error ? error.message : "Could not load shop data.");
    } finally {
      if (requestId === dataRequestId.current) setDataLoading(false);
    }
  }

  function applySessionUser(user: SessionUser): void {
    dataRequestId.current += 1;
    setSummary(emptyDashboardSummary);
    setInvoices([]);
    setProducts([]);
    setCustomers([]);
    setDataError("");
    setProfileName(user.name);
    setStoreName(user.shopName);
    setShopLogo(null);
    setShopLogoError("");
    setSavingShopLogo(false);
    const logoRequestId = ++shopLogoRequestId.current;
    void api.shopLogo().then(({ dataUrl }) => {
      if (logoRequestId === shopLogoRequestId.current) setShopLogo(dataUrl);
    }).catch((error: unknown) => {
      if (logoRequestId === shopLogoRequestId.current) {
        showToast(error instanceof Error ? `Could not load the shop image: ${error.message}` : "Could not load the shop image.");
      }
    });
    setRole("shopkeeper");
    setPage("Overview");
    setSearch("");
    setSignedIn(true);
    void loadShopData();
  }

  useEffect(() => {
    let active = true;
    api.me().then(({ user }) => {
      if (active) applySessionUser(user);
    }).catch((error: unknown) => {
      if (!active || (error instanceof ApiError && error.status === 401)) return;
      setAuthError(error instanceof Error ? error.message : "Could not check the current session.");
    });
    return () => {
      active = false;
    };
  }, []);

  async function createInvoice(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const items = invoiceItems.map((item) => ({
      name: item.name.trim(),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
    }));
    if (!customerName.trim() || items.some((item) =>
      !item.name || !Number.isInteger(item.quantity) || item.quantity < 1 ||
      !Number.isFinite(item.unitPrice) || item.unitPrice <= 0 ||
      Math.abs(item.unitPrice * 100 - Math.round(item.unitPrice * 100)) >= 0.000001,
    )) return;
    if (!Number.isSafeInteger(invoiceTotalCents) || invoiceTotalCents > 999999999999) {
      setDataError("The invoice total is outside the supported range.");
      return;
    }
    setSavingInvoice(true);
    try {
      await api.createInvoice({ customerName: customerName.trim(), items, method: invoiceMethod });
      setInvoiceOpen(false);
      setCustomerName("");
      setInvoiceItems([{ id: 0, name: "", quantity: "1", unitPrice: "" }]);
      nextInvoiceItemId.current = 1;
      setInvoiceMethod("UPI");
      setPage("Invoices");
      await loadShopData();
      showToast("Invoice saved.");
    } catch (error) {
      setDataError(error instanceof Error ? error.message : "Could not save the invoice.");
    } finally {
      setSavingInvoice(false);
    }
  }

  function addInvoiceItem(): void {
    setInvoiceItems((items) => [...items, { id: nextInvoiceItemId.current++, name: "", quantity: "1", unitPrice: "" }]);
  }

  function updateInvoiceItem(id: number, patch: Partial<Omit<InvoiceDraftItem, "id">>): void {
    setInvoiceItems((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  }

  function removeInvoiceItem(id: number): void {
    setInvoiceItems((items) => items.length > 1 ? items.filter((item) => item.id !== id) : items);
  }

  async function downloadInvoice(invoice: InvoiceRecord): Promise<void> {
    try {
      await downloadInvoicePdf(invoice, storeName, shopLogo);
      showToast("Invoice PDF downloaded.");
    } catch (error) {
      showToast(error instanceof Error ? `Could not create PDF: ${error.message}` : "Could not create the invoice PDF.");
    }
  }

  async function uploadShopLogo(event: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const requestId = ++shopLogoRequestId.current;
    setSavingShopLogo(true);
    setShopLogoError("");
    try {
      const dataUrl = await optimizeShopImage(file);
      const result = await api.updateShopLogo(dataUrl);
      if (requestId !== shopLogoRequestId.current) return;
      setShopLogo(result.dataUrl);
      showToast("Shop image saved and will appear on invoices.");
    } catch (error) {
      if (requestId === shopLogoRequestId.current) {
        setShopLogoError(error instanceof Error ? error.message : "Could not save the shop image.");
      }
    } finally {
      if (requestId === shopLogoRequestId.current) setSavingShopLogo(false);
    }
  }

  async function removeShopLogo(): Promise<void> {
    const requestId = ++shopLogoRequestId.current;
    setSavingShopLogo(true);
    setShopLogoError("");
    try {
      const result = await api.updateShopLogo(null);
      if (requestId !== shopLogoRequestId.current) return;
      setShopLogo(result.dataUrl);
      showToast("Shop image removed.");
    } catch (error) {
      if (requestId === shopLogoRequestId.current) {
        setShopLogoError(error instanceof Error ? error.message : "Could not remove the shop image.");
      }
    } finally {
      if (requestId === shopLogoRequestId.current) setSavingShopLogo(false);
    }
  }

  async function createProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const stock = Number(productStock);
    const price = Number(productPrice);
    if (!productName.trim() || !productCategory.trim() || !Number.isInteger(stock) || stock < 0 || !Number.isFinite(price) || price <= 0) return;
    setSavingProduct(true);
    try {
      await api.createProduct({
        name: productName.trim(),
        category: productCategory.trim(),
        sku: productSku.trim(),
        stock,
        price,
      });
      setProductOpen(false);
      setProductName("");
      setProductCategory("");
      setProductSku("");
      setProductStock("0");
      setProductPrice("");
      await loadShopData();
      showToast("Product saved.");
    } catch (error) {
      setDataError(error instanceof Error ? error.message : "Could not save the product.");
    } finally {
      setSavingProduct(false);
    }
  }

  async function signOut(): Promise<void> {
    try {
      await api.logout();
      dataRequestId.current += 1;
      shopLogoRequestId.current += 1;
      setSignedIn(false);
      setAuthMode("choose");
      setPage("Overview");
      setSummary(emptyDashboardSummary);
      setInvoices([]);
      setProducts([]);
      setCustomers([]);
      setShopLogo(null);
      setSettingsOpen(false);
      setDataLoading(false);
      setDataError("");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not sign out.");
    }
  }

  const pageTitle: Record<Page, string> = {
    Overview: "Good morning",
    Invoices: "Invoices",
    Products: "Products",
    Customers: "Customers",
    Team: "Your team",
    Reports: "Reports & insights",
  };
  const heading = page === "Overview" ? `${pageTitle[page]}, ${person.name.split(" ")[0]}` : pageTitle[page];

  if (!signedIn) {
    return (
      <LoginScreen
        mode={authMode}
        authError={authError}
        onModeChange={(mode) => {
          setAuthError("");
          setAuthMode(mode);
        }}
        onSignIn={async (email, password) => {
          const { user } = await api.login({ email, password });
          setAuthError("");
          applySessionUser(user);
        }}
        onRegister={async (name, shop, email, password) => {
          const { user } = await api.register({
            fullName: name,
            shopName: shop,
            email,
            password,
          });
          setAuthError("");
          applySessionUser(user);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><ShoppingBag size={21} strokeWidth={2.2} /></div>
          <span>myapp<span className="brand-period">.</span></span>
          <button className="icon-button sidebar-close" aria-label="Close menu" onClick={() => setMobileNavOpen(false)}><X size={19} /></button>
        </div>
        <div className="store-switcher">
          <div className="store-avatar">{shopLogo
            ? <img className="store-avatar-image" src={shopLogo} alt="" />
            : storeName.trim().slice(0, 1).toUpperCase() || "S"}</div>
          <div className="store-copy"><strong>{storeName}</strong><span>Shopkeeper workspace</span></div>
          <ChevronDown size={15} className="store-chevron" />
        </div>
        <div className="nav-groups">
          {Array.from(new Set(nav.map((item) => item.section))).map((section) => (
            <div className="nav-group" key={section}>
              <p className="nav-label">{section}</p>
              {nav.filter((item) => item.section === section).map(({ label, icon: Icon }) => (
                <button
                  className={`nav-link ${page === label ? "nav-link-active" : ""}`}
                  key={label}
                  onClick={() => { setPage(label); setSearch(""); setMobileNavOpen(false); }}
                >
                  <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon"><Sparkles size={16} /></div>
            <p><strong>A little tip</strong><span>Keep your stock updated to never miss a sale.</span></p>
            <ArrowRight size={15} />
          </div>
          <button className="nav-link settings-link" onClick={() => { setShopLogoError(""); setSettingsOpen(true); }}><Settings size={18} /><span>Settings</span></button>
          <div className="profile">
            <div className="avatar avatar-lavender">{person.initials}</div>
            <div className="profile-copy"><strong>{person.name}</strong><span>{person.title}</span></div>
          </div>
          <button className="nav-link logout-link" onClick={() => { setMobileNavOpen(false); void signOut(); }}><LogOut size={18} /><span>Log out</span></button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-button" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={21} /></button>
            <div className="breadcrumbs"><span>{storeName}</span><span className="crumb-slash">/</span><strong>{page}</strong></div>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={17} />
              <input aria-label="Search current page" placeholder="Search anything..." value={search} onChange={(event) => setSearch(event.target.value)} />
              <kbd>⌘ K</kbd>
            </label>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => showToast("You're all caught up.")}>
              <Bell size={18} /><span className="notification-dot" />
            </button>
            <div className="topbar-divider" />
            <div className={`access-badge access-${role}`}>
              <ShieldCheck size={14} />
              <span>{role === "admin" ? "ADMIN" : "SHOPKEEPER"}</span>
              <span className="badge-demo">LIVE DATA</span>
            </div>
          </div>
        </header>

        <div className="content">
          <div className="page-intro">
            <div>
              <div className="date-line"><CalendarDays size={14} /> {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).toUpperCase()}</div>
              <h1>{heading}<span className="heading-period">.</span></h1>
              <p>{page === "Overview" ? "Here's what's happening at your store today." : pageDescription(page, role)}</p>
            </div>
            <div className="page-actions">
              {(page === "Overview" || page === "Invoices") && (
                <button className="button button-primary" onClick={() => setInvoiceOpen(true)}><Plus size={17} /> New invoice</button>
              )}
              {page === "Products" && role === "admin" && (
                <button className="button button-primary" onClick={() => showToast("Product form will be connected soon.")}><Plus size={17} /> Add product</button>
              )}
              {page === "Products" && role === "shopkeeper" && (
                <button className="button button-primary" onClick={() => setProductOpen(true)}><Plus size={17} /> Add product</button>
              )}
              {page === "Team" && role === "admin" && (
                <button className="button button-primary" onClick={() => showToast("Team invites will be connected soon.")}><Plus size={17} /> Invite member</button>
              )}
              {page === "Reports" && role === "admin" && (
                <button className="button button-secondary" onClick={() => showToast("Your report is ready to export.")}><Download size={16} /> Export</button>
              )}
              {page === "Overview" && <button className="button button-secondary date-button" onClick={() => showToast("Showing this week's activity.")}><CalendarDays size={15} /> This week <ChevronDown size={14} /></button>}
            </div>
          </div>

          {dataLoading && <div className="data-notice" role="status">Loading your shop data…</div>}
          {dataError && <div className="data-error" role="alert"><span>{dataError}</span><button onClick={() => void loadShopData()}>Retry</button></div>}

          {page === "Overview" && (
            <Overview invoices={invoices} products={products} summary={summary} onOpenInvoices={() => setPage("Invoices")} onManageStock={() => setPage("Products")} onChangePeriod={() => showToast("Showing this week from PostgreSQL.")} />
          )}
          {page === "Invoices" && <InvoicesPage invoices={filteredInvoices} search={search} onDownload={downloadInvoice} />}
          {page === "Products" && <ProductsPage products={products} search={search} />}
          {page === "Customers" && <CustomersPage customers={customers} search={search} />}
          {page === "Team" && role === "admin" && <TeamPage search={search} />}
          {page === "Reports" && role === "admin" && <ReportsPage />}
          {page === "Team" && role !== "admin" && <Overview invoices={invoices} products={products} summary={summary} onOpenInvoices={() => setPage("Invoices")} onManageStock={() => setPage("Products")} onChangePeriod={() => showToast("Showing this week from PostgreSQL.")} />}
          {page === "Reports" && role !== "admin" && <Overview invoices={invoices} products={products} summary={summary} onOpenInvoices={() => setPage("Invoices")} onManageStock={() => setPage("Products")} onChangePeriod={() => showToast("Showing this week from PostgreSQL.")} />}

          <footer className="page-footer"><span>Made for the little things that make your shop.</span><span>Need a hand? <button onClick={() => showToast("Support is coming soon.")}>Talk to us <ArrowRight size={12} /></button></span></footer>
        </div>
      </main>

      {invoiceOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setInvoiceOpen(false); }}>
          <form className="invoice-modal invoice-modal-wide" onSubmit={createInvoice}>
            <div className="modal-heading">
              <div className="modal-icon"><FileText size={20} /></div>
              <button type="button" className="icon-button" aria-label="Close" onClick={() => setInvoiceOpen(false)}><X size={19} /></button>
            </div>
            <h2>Create a new invoice</h2>
            <p>Start a sale and keep your books up to date.</p>
            <label className="field-label" htmlFor="customer-name">Customer name</label>
            <input id="customer-name" className="form-input" placeholder="e.g. Jamie Lee" value={customerName} onChange={(event) => setCustomerName(event.target.value)} required autoFocus />
            <div className="invoice-items">
              <div className="invoice-item-grid invoice-items-heading" aria-hidden="true"><span>ITEM</span><span>QTY</span><span>PRICE</span><span>TOTAL</span><span /></div>
              {invoiceItems.map((item, index) => {
                const itemTotal = Math.round((Number(item.unitPrice) || 0) * 100) * (Number(item.quantity) || 0) / 100;
                return <div className="invoice-item-grid invoice-item-row" key={item.id}>
                  <input className="form-input" aria-label={`Item ${index + 1} name`} placeholder="Item name" value={item.name} onChange={(event) => updateInvoiceItem(item.id, { name: event.target.value })} maxLength={160} required />
                  <input className="form-input invoice-quantity" aria-label={`Item ${index + 1} quantity`} type="number" min="1" max="100000" step="1" value={item.quantity} onChange={(event) => updateInvoiceItem(item.id, { quantity: event.target.value })} required />
                  <div className="amount-input invoice-item-price"><span>₹</span><input aria-label={`Item ${index + 1} price`} type="number" min="0.01" max="9999999999.99" step="0.01" placeholder="0.00" value={item.unitPrice} onChange={(event) => updateInvoiceItem(item.id, { unitPrice: event.target.value })} required /></div>
                  <strong className="invoice-line-total">{preciseCurrency(itemTotal)}</strong>
                  <button type="button" className="row-menu invoice-remove" aria-label={`Remove item ${index + 1}`} onClick={() => removeInvoiceItem(item.id)} disabled={invoiceItems.length === 1}><Trash2 size={15} /></button>
                </div>;
              })}
              <div className="invoice-items-footer">
                <button type="button" className="text-button" onClick={addInvoiceItem}><Plus size={14} /> Add item</button>
                <div className="invoice-total"><span>Total</span><strong>{preciseCurrency(invoiceTotalCents / 100)}</strong></div>
              </div>
            </div>
            <label className="field-label" htmlFor="invoice-method">Payment method</label>
            <select id="invoice-method" className="form-input" value={invoiceMethod} onChange={(event) => {
              const method = event.target.value;
              if (isPaymentMethod(method)) setInvoiceMethod(method);
            }}>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
              <option value="CASH">Cash</option>
              <option value="BANK">Bank transfer</option>
            </select>
            <button className="button button-primary modal-submit" type="submit" disabled={savingInvoice}>{savingInvoice ? "Saving…" : <><Plus size={16} /> Create invoice</>}</button>
          </form>
        </div>
      )}
      {settingsOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingShopLogo) setSettingsOpen(false); }}>
          <section className="invoice-modal shop-settings-modal" role="dialog" aria-modal="true" aria-labelledby="shop-settings-title">
            <div className="modal-heading">
              <div className="modal-icon"><ShoppingBag size={20} /></div>
              <button type="button" className="icon-button" aria-label="Close settings" onClick={() => setSettingsOpen(false)}><X size={19} /></button>
            </div>
            <h2 id="shop-settings-title">Shop profile</h2>
            <p>Add a shop photo or logo. It appears beside your shop name and on downloaded invoices.</p>
            <div className="shop-logo-preview">
              {shopLogo ? <img src={shopLogo} alt={`${storeName} shop image preview`} /> : <ShoppingBag size={36} />}
            </div>
            <label className="field-label" htmlFor="shop-logo-file">Shop image</label>
            <input
              id="shop-logo-file"
              className="form-input shop-logo-file"
              type="file"
              accept="image/jpeg,image/png"
              aria-describedby="shop-image-help"
              disabled={savingShopLogo}
              onChange={(event) => void uploadShopLogo(event)}
            />
            <span id="shop-image-help" className="shop-image-help">JPG or PNG, up to 5 MB. Images are resized and optimized before saving.</span>
            {shopLogo && <button type="button" className="text-button shop-logo-remove" onClick={() => void removeShopLogo()} disabled={savingShopLogo}>Remove shop image</button>}
            {savingShopLogo && <p className="shop-image-status" role="status">Saving shop image…</p>}
            {shopLogoError && <p className="auth-error" role="alert">{shopLogoError}</p>}
          </section>
        </div>
      )}
      {productOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setProductOpen(false); }}>
          <form className="invoice-modal" onSubmit={createProduct}>
            <div className="modal-heading">
              <div className="modal-icon"><Boxes size={20} /></div>
              <button type="button" className="icon-button" aria-label="Close" onClick={() => setProductOpen(false)}><X size={19} /></button>
            </div>
            <h2>Add a product</h2>
            <p>Save product details to your shop inventory.</p>
            <label className="field-label" htmlFor="product-name">Product name</label>
            <input id="product-name" className="form-input" value={productName} onChange={(event) => setProductName(event.target.value)} required maxLength={160} />
            <label className="field-label" htmlFor="product-category">Category</label>
            <input id="product-category" className="form-input" value={productCategory} onChange={(event) => setProductCategory(event.target.value)} required maxLength={80} />
            <label className="field-label" htmlFor="product-sku">SKU <span className="optional-label">optional</span></label>
            <input id="product-sku" className="form-input" value={productSku} onChange={(event) => setProductSku(event.target.value)} maxLength={64} />
            <div className="product-form-row">
              <div><label className="field-label" htmlFor="product-stock">Stock</label><input id="product-stock" className="form-input" type="number" min="0" step="1" value={productStock} onChange={(event) => setProductStock(event.target.value)} required /></div>
              <div><label className="field-label" htmlFor="product-price">Price</label><div className="amount-input"><span>₹</span><input id="product-price" type="number" min="0.01" step="0.01" value={productPrice} onChange={(event) => setProductPrice(event.target.value)} required /></div></div>
            </div>
            <button className="button button-primary modal-submit" type="submit" disabled={savingProduct}>{savingProduct ? "Saving…" : <><Plus size={16} /> Save product</>}</button>
          </form>
        </div>
      )}
      {toast && <div role="status" className="toast"><span className="toast-check"><Check size={14} /></span>{toast}</div>}
    </div>
  );
}

function LoginScreen({
  mode,
  authError,
  onModeChange,
  onSignIn,
  onRegister,
}: {
  mode: AuthMode;
  authError: string;
  onModeChange: (mode: AuthMode) => void;
  onSignIn: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, shop: string, email: string, password: string) => Promise<void>;
}) {
  const [fullName, setFullName] = useState("");
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      if (mode === "register") {
        await onRegister(fullName.trim(), shopName.trim(), email.trim(), password);
      } else {
        await onSignIn(email.trim(), password);
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The request could not be completed.");
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode: AuthMode): void {
    setFormError("");
    onModeChange(nextMode);
  }

  return (
    <main className="login-shell">
      <section className="login-story">
        <div className="login-brand">
          <div className="brand-mark"><ShoppingBag size={21} strokeWidth={2.2} /></div>
          <span>myapp<span className="brand-period">.</span></span>
        </div>
        <div className="login-story-copy">
          <span className="login-eyebrow"><Sparkles size={14} /> YOUR SHOP, IN A GOOD PLACE</span>
          <h1>Make room for<br />the good stuff.</h1>
          <p>Less time juggling numbers.<br />More time doing what you love.</p>
        </div>
        <div className="login-preview-card">
          <div className="preview-heading"><span className="preview-dot" /> SAMPLE DASHBOARD PREVIEW <MoreHorizontal size={17} /></div>
          <div className="preview-sales"><strong>₹ 48,290</strong><span><ArrowUpRight size={13} /> 12.8%</span></div>
          <span className="preview-caption">Illustrative sales view</span>
          <div className="preview-chart" aria-hidden="true">{[24, 42, 34, 57, 46, 73, 55, 87, 67, 100, 79, 91].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>
        </div>
        <div className="login-story-footer"><ShieldCheck size={14} /> Thoughtful tools for independent shops</div>
        <div className="login-orbit login-orbit-one" />
        <div className="login-orbit login-orbit-two" />
      </section>

      <section className="login-area">
        <div className="login-card">
          <div className="login-mobile-brand">
            <div className="brand-mark"><ShoppingBag size={20} /></div>
            <span>myapp<span className="brand-period">.</span></span>
          </div>
          <div className="login-heading">
            <span className="login-kicker">{mode === "register" ? "NEW SHOP SETUP" : mode === "signin" ? "SHOPKEEPER ACCESS" : "WELCOME TO MYAPP"}</span>
            <h2>{mode === "register" ? "Create your account" : mode === "signin" ? "Sign in to your shop" : "Let's get you started"}</h2>
            <p>{mode === "register" ? "Set up your shop profile to get started." : mode === "signin" ? "Enter your details to open your shop workspace." : "Are you new here, or do you already have an account?"}</p>
          </div>

          {mode === "choose" ? (
            <div className="auth-choice-list">
              <button type="button" className="auth-choice" onClick={() => changeMode("register")}>
                <span className="auth-choice-icon"><UserPlus size={19} /></span>
                <span><strong>I'm new — create an account</strong><small>Register your shop and set up your profile.</small></span>
                <ArrowRight size={17} />
              </button>
              <button type="button" className="auth-choice auth-choice-secondary" onClick={() => changeMode("signin")}>
                <span className="auth-choice-icon"><LogIn size={19} /></span>
                <span><strong>I already have an account</strong><small>Sign in to continue to your shop.</small></span>
                <ArrowRight size={17} />
              </button>
            </div>
          ) : (
            <>
              <button type="button" className="auth-back" onClick={() => changeMode("choose")}><ArrowLeft size={14} /> Back</button>
              <form className="login-form" onSubmit={submit}>
                {mode === "register" && (
                  <>
                    <label htmlFor="register-name">Your name</label>
                    <div className="login-input-wrap">
                      <UsersRound size={17} />
                      <input id="register-name" autoComplete="name" placeholder="e.g. Sam Patel" value={fullName} onChange={(event) => setFullName(event.target.value)} required />
                    </div>
                    <label className="register-shop-label" htmlFor="register-shop">Shop name</label>
                    <div className="login-input-wrap">
                      <ShoppingBag size={17} />
                      <input id="register-shop" autoComplete="organization" placeholder="e.g. Little & Co." value={shopName} onChange={(event) => setShopName(event.target.value)} required />
                    </div>
                  </>
                )}
                <label className={mode === "register" ? "register-email-label" : ""} htmlFor="login-email">Email address</label>
                <div className="login-input-wrap">
                  <Mail size={17} />
                  <input id="login-email" type="email" autoComplete="username" placeholder="you@yourshop.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
                </div>
                <div className="password-label-row">
                  <label htmlFor="login-password">Password</label>
                  {mode === "signin" && <span className="forgot-copy">Forgot password? Contact support.</span>}
                </div>
                <div className="login-input-wrap">
                  <LockKeyhole size={17} />
                  <input id="login-password" type={showPassword ? "text" : "password"} autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={mode === "register" ? 8 : undefined} placeholder={mode === "register" ? "Create a password (8+ characters)" : "Enter your password"} value={password} onChange={(event) => setPassword(event.target.value)} required />
                  <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </div>
                <button type="submit" className="button button-primary login-submit" disabled={submitting}>{submitting ? "Please wait…" : mode === "register" ? "Create shop account" : "Sign in as Shopkeeper"} {!submitting && <ArrowRight size={16} />}</button>
              </form>
              <div className="demo-note"><span className="demo-note-dot" /><p>Shop accounts, products and invoices are saved in PostgreSQL.</p></div>
              <p className="login-help">{mode === "register" ? "Already registered?" : "New to Myapp?"} <button type="button" onClick={() => changeMode(mode === "register" ? "signin" : "register")}>{mode === "register" ? "Sign in" : "Create an account"}</button></p>
            </>
          )}
          {authError && <p className="auth-error" role="alert">{authError}</p>}
          {formError && <p className="auth-error" role="alert">{formError}</p>}
        </div>
        <div className="login-legal">© 2026 Myapp <span>·</span> Made for the little things that make your shop.</div>
      </section>
    </main>
  );
}

function pageDescription(page: Page, role: Role) {
  const descriptions: Record<Page, string> = {
    Overview: "Here's what's happening at your store today.",
    Invoices: role === "admin" ? "Keep every sale, payment and due date in one place." : "Create invoices and keep track of your sales.",
    Products: "A little overview of everything on your shelves.",
    Customers: "Get to know the people who make your shop special.",
    Team: "Manage store access and see who's behind the counter.",
    Reports: "A clearer picture of how your shop is growing.",
  };
  return descriptions[page];
}

function Overview({
  invoices,
  products,
  summary,
  onOpenInvoices,
  onManageStock,
  onChangePeriod,
}: {
  invoices: InvoiceRecord[];
  products: ProductRecord[];
  summary: DashboardSummary;
  onOpenInvoices: () => void;
  onManageStock: () => void;
  onChangePeriod: () => void;
}) {
  const trend = summary.salesTrend;
  const chartMax = Math.max(...trend.map((item) => item.total), 1000);
  const chartPoints = trend.map((item, index) => {
    const x = trend.length > 1 ? (index / (trend.length - 1)) * 640 : 320;
    const y = 160 - (item.total / chartMax) * 130;
    return { x, y };
  });
  const chartLine = chartPoints.map((point) => `${point.x},${point.y}`).join(" ");
  const chartFill = chartPoints.length
    ? `M ${chartLine.replaceAll(" ", " L ")} L 640 180 L 0 180 Z`
    : "";
  const miniBars = trend.map((item) => Math.max((item.total / chartMax) * 100, item.total > 0 ? 8 : 0));
  const paymentMethods = summary.paymentMethods;
  const paymentCount = paymentMethods.reduce((total, item) => total + item.count, 0);
  const paymentColors = ["#84a965", "#e8bc8d", "#d4dfc8", "#a99bc7"];
  let paymentStart = 0;
  const paymentGradient = paymentCount
    ? paymentMethods.map((item, index) => {
      const end = paymentStart + (item.count / paymentCount) * 100;
      const segment = `${paymentColors[index]} ${paymentStart}% ${end}%`;
      paymentStart = end;
      return segment;
    }).join(", ")
    : "#e8eee5 0 100%";
  const paymentTotal = paymentMethods.reduce((total, item) => total + item.total, 0);
  const lowStock = products.filter((product) => product.stock <= 5).slice(0, 3);

  return (
    <>
      <div className="stats-grid">
        {[
          { label: "Sales this week", value: currency(trend.reduce((total, item) => total + item.total, 0)), change: `${summary.invoicesToday} today`, note: `${summary.invoicesToday} invoices today`, icon: CircleDollarSign, tone: "green" },
          { label: "Invoices today", value: String(summary.invoicesToday), change: "today", note: "created in your shop", icon: FileText, tone: "blue" },
          { label: "Average sale today", value: currency(summary.averageToday), change: "today", note: "per invoice", icon: Wallet, tone: "peach" },
          { label: "Payments due", value: currency(summary.paymentsDue), change: `${summary.pendingCount} invoices`, note: "need follow-up", icon: Clock3, tone: "purple" },
        ].map(({ label, value, change, note, icon: Icon, tone }) => (
          <article className="stat-card" key={label}>
            <div className={`stat-icon icon-${tone}`}><Icon size={18} strokeWidth={1.9} /></div>
            <div className="stat-copy"><span>{label}</span><strong>{value}</strong></div>
            <div className="stat-bottom"><span className="stat-change">{change}</span><span>{note}</span></div>
            <div className={`mini-bars mini-${tone}`} aria-hidden="true">{miniBars.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="panel sales-panel">
          <div className="panel-header">
            <div><h2>Sales overview</h2><p>Daily sales from your invoices.</p></div>
            <button className="button button-small button-secondary" onClick={onChangePeriod}>Last 7 days <ChevronDown size={13} /></button>
          </div>
          <div className="chart-summary"><strong>{currency(trend.reduce((total, item) => total + item.total, 0))}</strong><small>total for the last 7 days</small></div>
          <div className="chart-area">
            <div className="chart-y-labels"><span>{compactCurrency(chartMax)}</span><span>{compactCurrency(Math.round(chartMax * 2 / 3))}</span><span>{compactCurrency(Math.round(chartMax / 3))}</span><span>₹0</span></div>
            <div className="chart-plot">
              {[0, 1, 2, 3].map((line) => <span className="chart-gridline" key={line} style={{ top: `${line * 33.333}%` }} />)}
              {chartPoints.length > 0 ? (
                <svg className="chart-svg" viewBox="0 0 640 180" preserveAspectRatio="none" aria-label="Sales for the last seven days" role="img">
                  <defs><linearGradient id="salesFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#9ccf77" stopOpacity=".34" /><stop offset="100%" stopColor="#9ccf77" stopOpacity="0" /></linearGradient></defs>
                  <path d={chartFill} fill="url(#salesFill)" />
                  <polyline points={chartLine} fill="none" stroke="#719a50" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                  {chartPoints.map((point, index) => <circle key={trend[index].day} cx={point.x} cy={point.y} r="4" fill="#719a50" stroke="white" strokeWidth="2" vectorEffect="non-scaling-stroke" />)}
                </svg>
              ) : <div className="chart-empty">Your sales will appear here after the first invoice.</div>}
              <div className="chart-x-labels">{trend.map((item) => <span key={item.day}>{new Date(`${item.day}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short" })}</span>)}</div>
            </div>
          </div>
          <div className="chart-legend"><span><i className="legend-dot" /> Sales from saved invoices</span></div>
        </section>

        <section className="panel payments-panel">
          <div className="panel-header"><div><h2>Payment methods</h2><p>From saved invoices.</p></div><button className="icon-button" aria-label="Refresh shop data" onClick={onChangePeriod}><MoreHorizontal size={19} /></button></div>
          <div className="payment-total"><strong>{currency(paymentTotal)}</strong><span>invoice value</span></div>
          <div className="payment-ring-wrap"><div className="payment-ring" style={{ background: `conic-gradient(${paymentGradient})` }}><div className="ring-center"><strong>{paymentCount}</strong><span>invoices</span></div></div></div>
          <div className="payment-legend">
            {paymentMethods.map((item, index) => (
              <span key={item.method}><i className="legend-dot" style={{ background: paymentColors[index] }} /> {item.method} <b>{paymentCount ? Math.round((item.count / paymentCount) * 100) : 0}%</b></span>
            ))}
          </div>
        </section>
      </div>

      <div className="bottom-grid">
        <section className="panel invoice-panel">
          <div className="panel-header">
            <div><h2>Recent invoices</h2><p>Your latest shop activity.</p></div>
            <button className="text-button" onClick={onOpenInvoices}>View all <ArrowRight size={14} /></button>
          </div>
          <InvoiceTable invoices={invoices.slice(0, 4)} compact />
        </section>
        <section className="panel stock-panel">
          <div className="panel-header"><div><h2>Running low</h2><p>Products with 5 or fewer units.</p></div><span className="stock-count">{summary.lowStockCount} items</span></div>
          <div className="stock-list">
            {lowStock.map((product) => (
              <div className="stock-row" key={product.sku}>
                <div className={`product-thumb ${productArt(product.category).color}`}>{productArt(product.category).icon}</div>
                <div className="stock-product"><strong>{product.name}</strong><span>{product.sku}</span></div>
                <span className={`stock-pill ${product.stock <= 4 ? "stock-critical" : ""}`}><AlertTriangle size={12} /> {product.stock} left</span>
              </div>
            ))}
            {lowStock.length === 0 && <p className="stock-empty">{products.length ? "No low-stock products. Nice work!" : "Add products to start tracking stock."}</p>}
          </div>
          <button className="stock-link" onClick={onManageStock}>Manage stock <ArrowRight size={14} /></button>
        </section>
      </div>
    </>
  );
}

function InvoiceTable({
  invoices,
  compact = false,
  emptyMessage = "No invoices yet",
  emptyHelp = "Create an invoice to see it here.",
  onDownload,
}: {
  invoices: InvoiceRecord[];
  compact?: boolean;
  emptyMessage?: string;
  emptyHelp?: string;
  onDownload?: (invoice: InvoiceRecord) => void;
}) {
  if (invoices.length === 0) return <div className="empty-state"><FileText size={22} /><strong>{emptyMessage}</strong><span>{emptyHelp}</span></div>;
  return (
    <div className={`table-scroll ${compact ? "table-compact" : ""}`}>
      <table className="data-table">
        <thead><tr><th>INVOICE</th><th>CUSTOMER</th><th>DATE</th><th>AMOUNT</th><th>STATUS</th><th /></tr></thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.id}>
              <td className="invoice-id">{invoice.id}</td>
              <td><div className="customer-cell"><div className={`avatar avatar-${invoice.color}`}>{invoice.initials}</div><span>{invoice.customer}</span></div></td>
              <td className="muted-cell">{invoice.date}</td>
              <td className="amount-cell">{currency(invoice.amount)}</td>
              <td><span className={`status status-${invoice.status.toLowerCase()}`}><i />{invoice.status}</span></td>
              <td>{onDownload
                ? <button className="row-menu" aria-label={`Download PDF for ${invoice.id}`} title="Download invoice PDF" onClick={() => void onDownload(invoice)}><Download size={15} /></button>
                : <button className="row-menu" aria-label={`More options for ${invoice.id}`}><MoreHorizontal size={18} /></button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InvoicesPage({ invoices, search, onDownload }: { invoices: InvoiceRecord[]; search: string; onDownload: (invoice: InvoiceRecord) => void }) {
  return <section className="panel full-panel list-panel">
    <div className="list-toolbar"><div><span className="result-count">{invoices.length} invoices</span><span className="list-caption"> · Latest 200 invoices · Select the download icon to save a PDF</span></div></div>
    <InvoiceTable invoices={invoices} onDownload={onDownload} emptyMessage={search ? "No invoices found" : "No invoices yet"} emptyHelp={search ? "Try a different search." : "Create an invoice to see it here."} />
  </section>;
}

function ProductsPage({ products, search }: { products: ProductRecord[]; search: string }) {
  const filtered = products.filter((product) => `${product.name} ${product.category} ${product.sku}`.toLowerCase().includes(search.toLowerCase()));
  if (filtered.length === 0) {
    return <div className="panel empty-state"><Boxes size={22} /><strong>{search ? "No products found" : "No products yet"}</strong><span>{search ? "Try a different search." : "Use Add product to create your first item."}</span></div>;
  }
  return <div className="catalog-grid">
    {filtered.map((product) => {
      const art = productArt(product.category);
      return <article className="panel catalog-card" key={product.id}>
        <div className={`catalog-art ${art.color}`}><span>{art.icon}</span></div>
        <div className="catalog-info"><span className="catalog-category">{product.category}</span><h2>{product.name}</h2><div className="catalog-meta"><span>{product.sku}</span><span className={product.stock <= 5 ? "text-warning" : ""}>{product.stock} in stock</span></div><strong>{currency(product.price)}</strong></div>
      </article>;
    })}
  </div>;
}

function CustomersPage({ customers, search }: { customers: CustomerRecord[]; search: string }) {
  const filtered = customers.filter((customer) => customer.name.toLowerCase().includes(search.toLowerCase()));
  return <section className="panel full-panel list-panel">
    <div className="list-toolbar"><div><span className="result-count">{filtered.length} customers</span><span className="list-caption"> · Your growing community</span></div></div>
    <div className="table-scroll"><table className="data-table"><thead><tr><th>CUSTOMER</th><th>MEMBER SINCE</th><th>ORDERS</th><th>TOTAL SPENT</th><th /></tr></thead>
      <tbody>{filtered.map((customer) => <tr key={customer.id}><td><div className="customer-cell"><div className={`avatar avatar-${customer.color}`}>{customer.initials}</div><span>{customer.name}</span></div></td><td className="muted-cell">{customer.since}</td><td>{customer.orders}</td><td className="amount-cell">{currency(customer.spent)}</td><td><button className="row-menu" aria-label={`More options for ${customer.name}`}><MoreHorizontal size={18} /></button></td></tr>)}</tbody>
    </table></div>
    {filtered.length === 0 && <div className="empty-state"><Search size={22} /><strong>{search ? "No customers found" : "No customers yet"}</strong><span>{search ? "Try a different search." : "Create an invoice to add your first customer."}</span></div>}
  </section>;
}

function productArt(category: string): { color: string; icon: string } {
  const normalized = category.toLowerCase();
  if (normalized.includes("accessor")) return { color: "product-lilac", icon: "👜" };
  if (normalized.includes("home")) return { color: "product-peach", icon: "☕" };
  if (normalized.includes("station")) return { color: "product-sage", icon: "📔" };
  return { color: "product-yellow", icon: "📦" };
}

function TeamPage({ search }: { search: string }) {
  const filtered = team.filter((member) => `${member.name} ${member.role} ${member.email}`.toLowerCase().includes(search.toLowerCase()));
  return <section className="panel full-panel list-panel">
    <div className="list-toolbar"><div><span className="result-count">Store team</span><span className="list-caption"> · Only invite people you trust</span></div><span className="role-legend"><ShieldCheck size={14} /> Owner has full access</span></div>
    <div className="table-scroll"><table className="data-table"><thead><tr><th>MEMBER</th><th>ROLE</th><th>EMAIL</th><th>STATUS</th><th /></tr></thead>
      <tbody>{filtered.map((member) => <tr key={member.name}><td><div className="customer-cell"><div className={`avatar avatar-${member.color}`}>{member.initials}</div><span>{member.name}</span></div></td><td>{member.role}</td><td className="muted-cell">{member.email}</td><td><span className="status status-paid"><i />{member.status}</span></td><td><button className="row-menu" aria-label={`More options for ${member.name}`}><MoreHorizontal size={18} /></button></td></tr>)}</tbody>
    </table></div>
    {filtered.length === 0 && <div className="empty-state"><Search size={22} /><strong>No team members found</strong><span>Try a different search.</span></div>}
  </section>;
}

function ReportsPage() {
  return <div className="reports-grid">
    <section className="panel report-main"><div className="panel-header"><div><h2>Sales over time</h2><p>A little growth adds up.</p></div><span className="report-period">This month <ChevronDown size={13} /></span></div>
      <div className="report-total"><strong>₹ 1,82,450</strong><span className="chart-positive"><ArrowUpRight size={14} /> 18.6%</span><small>compared to last month</small></div>
      <div className="report-bars">{[48, 63, 54, 77, 60, 88, 71, 95, 78, 68, 92, 100].map((height, index) => <div className="report-bar-group" key={index}><span className="report-bar-value">{currency(10000 + height * 120)}</span><i style={{ height: `${height}%` }} /><small>{["1", "3", "5", "7", "9", "11", "13", "15", "17", "19", "21", "23"][index]}</small></div>)}</div>
    </section>
    <section className="panel report-side"><div className="panel-header"><div><h2>At a glance</h2><p>This month's highlights.</p></div></div>
      <div className="report-stat"><div className="report-stat-icon icon-green"><ShoppingBag size={17} /></div><div><span>Orders completed</span><strong>486</strong></div><span className="report-change">+14%</span></div>
      <div className="report-stat"><div className="report-stat-icon icon-blue"><UsersRound size={17} /></div><div><span>New customers</span><strong>32</strong></div><span className="report-change">+8%</span></div>
      <div className="report-stat"><div className="report-stat-icon icon-peach"><ArrowDownRight size={17} /></div><div><span>Outstanding</span><strong>₹ 12,840</strong></div><span className="report-change report-negative">3 due</span></div>
    </section>
    <section className="panel category-report"><div className="panel-header"><div><h2>Top categories</h2><p>What's loved this month.</p></div><button className="text-button">See products <ArrowRight size={14} /></button></div>
      {[["Accessories", "36%", "₹ 65,682", "bar-accessories"], ["Home & living", "28%", "₹ 51,086", "bar-home"], ["Stationery", "22%", "₹ 40,139", "bar-stationery"], ["Other", "14%", "₹ 25,543", "bar-other"]].map(([label, percent, amount, color]) => <div className="category-row" key={label}><div><span>{label}</span><b>{amount}</b></div><div className="category-track"><i className={color} style={{ width: percent }} /></div></div>)}
    </section>
  </div>;
}

export default App;
