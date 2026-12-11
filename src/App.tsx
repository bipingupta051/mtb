import { useMemo, useState } from "react";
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
  CreditCard,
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
  UsersRound,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";

type Role = "admin" | "shopkeeper";
type AuthMode = "choose" | "signin" | "register";
type DemoAccount = { name: string; shop: string; email: string };
type Page = "Overview" | "Invoices" | "Products" | "Customers" | "Team" | "Reports";
type InvoiceStatus = "Paid" | "Pending" | "Overdue";

type Invoice = {
  id: string;
  customer: string;
  initials: string;
  date: string;
  amount: number;
  method: string;
  status: InvoiceStatus;
  color: string;
};

const initialInvoices: Invoice[] = [
  { id: "INV-1048", customer: "Aarav Sharma", initials: "AS", date: "Today, 10:42 AM", amount: 4280, method: "UPI", status: "Paid", color: "lavender" },
  { id: "INV-1047", customer: "Meera Nair", initials: "MN", date: "Today, 10:18 AM", amount: 1850, method: "Card", status: "Paid", color: "peach" },
  { id: "INV-1046", customer: "Rohan Mehta", initials: "RM", date: "Today, 9:56 AM", amount: 6320, method: "Cash", status: "Pending", color: "mint" },
  { id: "INV-1045", customer: "Ananya Iyer", initials: "AI", date: "Today, 9:21 AM", amount: 2760, method: "UPI", status: "Paid", color: "blue" },
  { id: "INV-1044", customer: "Kabir Singh", initials: "KS", date: "Yesterday", amount: 9450, method: "Bank", status: "Overdue", color: "yellow" },
];

const products = [
  { name: "Everyday tote bag", category: "Accessories", sku: "ACC-104", stock: 4, price: 1299, color: "product-lilac", icon: "👜" },
  { name: "Ceramic coffee mug", category: "Home & living", sku: "HOM-028", stock: 7, price: 549, color: "product-peach", icon: "☕" },
  { name: "Linen notebook", category: "Stationery", sku: "STA-031", stock: 3, price: 399, color: "product-sage", icon: "📔" },
  { name: "Weekend candle", category: "Home & living", sku: "HOM-046", stock: 12, price: 799, color: "product-yellow", icon: "🕯️" },
];

const customers = [
  { name: "Aarav Sharma", initials: "AS", orders: 18, spent: 42850, since: "Aug 2024", color: "lavender" },
  { name: "Meera Nair", initials: "MN", orders: 12, spent: 21640, since: "Oct 2024", color: "peach" },
  { name: "Rohan Mehta", initials: "RM", orders: 9, spent: 18720, since: "Jan 2025", color: "mint" },
  { name: "Ananya Iyer", initials: "AI", orders: 7, spent: 15380, since: "Feb 2025", color: "blue" },
];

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

function App() {
  const [signedIn, setSignedIn] = useState(false);
  const [role, setRole] = useState<Role>("shopkeeper");
  const [authMode, setAuthMode] = useState<AuthMode>("choose");
  const [profileName, setProfileName] = useState("Sam Patel");
  const [storeName, setStoreName] = useState("Little & Co.");
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [page, setPage] = useState<Page>("Overview");
  const [invoices, setInvoices] = useState(initialInvoices);
  const [search, setSearch] = useState("");
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [invoiceAmount, setInvoiceAmount] = useState("");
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

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }

  function createInvoice(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(invoiceAmount);
    if (!customerName.trim() || !Number.isFinite(amount) || amount <= 0) return;
    const initials = customerName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
    const created: Invoice = {
      id: `INV-${1049 + invoices.length - initialInvoices.length}`,
      customer: customerName.trim(),
      initials,
      date: "Just now",
      amount,
      method: "UPI",
      status: "Pending",
      color: "mint",
    };
    setInvoices((current) => [created, ...current]);
    setInvoiceOpen(false);
    setCustomerName("");
    setInvoiceAmount("");
    setPage("Invoices");
    showToast("Invoice created — ready to collect payment.");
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
        onModeChange={setAuthMode}
        onSignIn={(email) => {
          const account = demoAccounts.find((item) => item.email.toLowerCase() === email.toLowerCase());
          if (account) {
            setProfileName(account.name);
            setStoreName(account.shop);
          }
          setRole("shopkeeper");
          setPage("Overview");
          setSearch("");
          setSignedIn(true);
        }}
        onRegister={(name, shop, email) => {
          setDemoAccounts((accounts) => [
            ...accounts.filter((account) => account.email.toLowerCase() !== email.toLowerCase()),
            { name, shop, email },
          ]);
          setProfileName(name);
          setStoreName(shop);
          setRole("shopkeeper");
          setPage("Overview");
          setSearch("");
          setSignedIn(true);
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
          <div className="store-avatar">l<span>&</span></div>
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
                  {label === "Invoices" && <span className="nav-count">8</span>}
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
          <button className="nav-link settings-link" onClick={() => showToast("Settings will be available soon.")}><Settings size={18} /><span>Settings</span></button>
          <div className="profile">
            <div className="avatar avatar-lavender">{person.initials}</div>
            <div className="profile-copy"><strong>{person.name}</strong><span>{person.title}</span></div>
            <button className="icon-button profile-menu" aria-label="Sign out" title="Sign out" onClick={() => { setPage("Overview"); setMobileNavOpen(false); setAuthMode("choose"); setSignedIn(false); }}><LogOut size={17} /></button>
          </div>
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
              <span className="badge-demo">DEMO</span>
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
              {page === "Team" && role === "admin" && (
                <button className="button button-primary" onClick={() => showToast("Team invites will be connected soon.")}><Plus size={17} /> Invite member</button>
              )}
              {page === "Reports" && role === "admin" && (
                <button className="button button-secondary" onClick={() => showToast("Your report is ready to export.")}><Download size={16} /> Export</button>
              )}
              {page === "Overview" && <button className="button button-secondary date-button" onClick={() => showToast("Showing this week's activity.")}><CalendarDays size={15} /> This week <ChevronDown size={14} /></button>}
            </div>
          </div>

          {page === "Overview" && (
            <Overview role={role} invoices={invoices} onOpenInvoices={() => setPage("Invoices")} onManageStock={() => showToast("Stock management is coming soon.")} onChangePeriod={() => showToast("Showing this week's activity.")} />
          )}
          {page === "Invoices" && <InvoicesPage invoices={filteredInvoices} search={search} />}
          {page === "Products" && <ProductsPage search={search} />}
          {page === "Customers" && <CustomersPage search={search} />}
          {page === "Team" && role === "admin" && <TeamPage search={search} />}
          {page === "Reports" && role === "admin" && <ReportsPage />}
          {page === "Team" && role !== "admin" && <Overview role={role} invoices={invoices} onOpenInvoices={() => setPage("Invoices")} onManageStock={() => showToast("Stock management is coming soon.")} onChangePeriod={() => showToast("Showing this week's activity.")} />}
          {page === "Reports" && role !== "admin" && <Overview role={role} invoices={invoices} onOpenInvoices={() => setPage("Invoices")} onManageStock={() => showToast("Stock management is coming soon.")} onChangePeriod={() => showToast("Showing this week's activity.")} />}

          <footer className="page-footer"><span>Made for the little things that make your shop.</span><span>Need a hand? <button onClick={() => showToast("Support is coming soon.")}>Talk to us <ArrowRight size={12} /></button></span></footer>
        </div>
      </main>

      {invoiceOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setInvoiceOpen(false); }}>
          <form className="invoice-modal" onSubmit={createInvoice}>
            <div className="modal-heading">
              <div className="modal-icon"><FileText size={20} /></div>
              <button type="button" className="icon-button" aria-label="Close" onClick={() => setInvoiceOpen(false)}><X size={19} /></button>
            </div>
            <h2>Create a new invoice</h2>
            <p>Start a sale and keep your books up to date.</p>
            <label className="field-label" htmlFor="customer-name">Customer name</label>
            <input id="customer-name" className="form-input" placeholder="e.g. Jamie Lee" value={customerName} onChange={(event) => setCustomerName(event.target.value)} required autoFocus />
            <label className="field-label" htmlFor="invoice-amount">Total amount</label>
            <div className="amount-input"><span>₹</span><input id="invoice-amount" type="number" min="1" step="1" placeholder="0.00" value={invoiceAmount} onChange={(event) => setInvoiceAmount(event.target.value)} required /></div>
            <div className="modal-note"><CreditCard size={15} /> Payment method can be added after creating the invoice.</div>
            <button className="button button-primary modal-submit" type="submit"><Plus size={16} /> Create invoice</button>
          </form>
        </div>
      )}
      {toast && <div role="status" className="toast"><span className="toast-check"><Check size={14} /></span>{toast}</div>}
    </div>
  );
}

function LoginScreen({
  mode,
  onModeChange,
  onSignIn,
  onRegister,
}: {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onSignIn: (email: string) => void;
  onRegister: (name: string, shop: string, email: string) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "register") {
      onRegister(fullName.trim(), shopName.trim(), email.trim());
      return;
    }
    onSignIn(email.trim());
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
          <div className="preview-heading"><span className="preview-dot" /> YOUR STORE TODAY <MoreHorizontal size={17} /></div>
          <div className="preview-sales"><strong>₹ 48,290</strong><span><ArrowUpRight size={13} /> 12.8%</span></div>
          <span className="preview-caption">A lovely week for Little & Co.</span>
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
              <button type="button" className="auth-choice" onClick={() => onModeChange("register")}>
                <span className="auth-choice-icon"><UserPlus size={19} /></span>
                <span><strong>I'm new — create an account</strong><small>Register your shop and set up your profile.</small></span>
                <ArrowRight size={17} />
              </button>
              <button type="button" className="auth-choice auth-choice-secondary" onClick={() => onModeChange("signin")}>
                <span className="auth-choice-icon"><LogIn size={19} /></span>
                <span><strong>I already have an account</strong><small>Sign in to continue to your shop.</small></span>
                <ArrowRight size={17} />
              </button>
            </div>
          ) : (
            <>
              <button type="button" className="auth-back" onClick={() => onModeChange("choose")}><ArrowLeft size={14} /> Back</button>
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
                <button type="submit" className="button button-primary login-submit">{mode === "register" ? "Create shop account" : "Sign in as Shopkeeper"} <ArrowRight size={16} /></button>
              </form>
              <div className="demo-note"><span className="demo-note-dot" /><p><strong>Demo {mode === "register" ? "registration" : "sign-in"}</strong> — {mode === "register" ? "this creates a temporary sample workspace in this session only." : "any valid email and non-empty password opens the sample shop."} Authentication is not connected.</p></div>
              <p className="login-help">{mode === "register" ? "Already registered?" : "New to Myapp?"} <button type="button" onClick={() => onModeChange(mode === "register" ? "signin" : "register")}>{mode === "register" ? "Sign in" : "Create an account"}</button></p>
            </>
          )}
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

function Overview({ role, invoices, onOpenInvoices, onManageStock, onChangePeriod }: { role: Role; invoices: Invoice[]; onOpenInvoices: () => void; onManageStock: () => void; onChangePeriod: () => void }) {
  const stats = role === "admin"
    ? [
      { label: "Net sales", value: "₹ 48,290", change: "+12.8%", note: "vs. last week", icon: CircleDollarSign, tone: "green", bars: [30, 48, 37, 62, 48, 78, 56, 88, 65, 92, 75, 100] },
      { label: "Orders", value: "126", change: "+8.2%", note: "vs. last week", icon: ShoppingBag, tone: "blue", bars: [36, 52, 45, 70, 56, 82, 62, 92, 70, 85, 67, 100] },
      { label: "Average order", value: "₹ 383", change: "+4.1%", note: "vs. last week", icon: Wallet, tone: "peach", bars: [40, 35, 54, 46, 65, 54, 74, 60, 82, 67, 88, 100] },
      { label: "Payments due", value: "₹ 8,640", change: "3 invoices", note: "need attention", icon: Clock3, tone: "purple", bars: [68, 75, 58, 80, 65, 86, 73, 92, 82, 100, 89, 96] },
    ]
    : [
      { label: "My sales today", value: "₹ 12,480", change: "+9.4%", note: "vs. your last shift", icon: CircleDollarSign, tone: "green", bars: [30, 48, 37, 62, 48, 78, 56, 88, 65, 92, 75, 100] },
      { label: "Invoices created", value: "18", change: "+3 today", note: "vs. last shift", icon: FileText, tone: "blue", bars: [36, 52, 45, 70, 56, 82, 62, 92, 70, 85, 67, 100] },
      { label: "Collected", value: "₹ 10,200", change: "82%", note: "of today's sales", icon: Wallet, tone: "peach", bars: [40, 35, 54, 46, 65, 54, 74, 60, 82, 67, 88, 100] },
      { label: "Payments due", value: "₹ 2,280", change: "2 invoices", note: "for follow-up", icon: Clock3, tone: "purple", bars: [68, 75, 58, 80, 65, 86, 73, 92, 82, 100, 89, 96] },
    ];

  return (
    <>
      <div className="stats-grid">
        {stats.map(({ label, value, change, note, icon: Icon, tone, bars }) => (
          <article className="stat-card" key={label}>
            <div className={`stat-icon icon-${tone}`}><Icon size={18} strokeWidth={1.9} /></div>
            <div className="stat-copy"><span>{label}</span><strong>{value}</strong></div>
            <div className="stat-bottom"><span className="stat-change"><ArrowUpRight size={13} />{change}</span><span>{note}</span></div>
            <div className={`mini-bars mini-${tone}`} aria-hidden="true">{bars.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="panel sales-panel">
          <div className="panel-header">
            <div><h2>Sales overview</h2><p>A good week, so far.</p></div>
            <button className="button button-small button-secondary" onClick={onChangePeriod}>This week <ChevronDown size={13} /></button>
          </div>
          <div className="chart-summary"><strong>₹ 48,290</strong><span className="chart-positive"><ArrowUpRight size={14} /> 12.8%</span><small>vs. last week</small></div>
          <div className="chart-area">
            <div className="chart-y-labels"><span>₹15k</span><span>₹10k</span><span>₹5k</span><span>₹0</span></div>
            <div className="chart-plot">
              {[0, 1, 2, 3].map((line) => <span className="chart-gridline" key={line} style={{ top: `${line * 33.333}%` }} />)}
              <svg className="chart-svg" viewBox="0 0 640 180" preserveAspectRatio="none" aria-label="Weekly sales trend" role="img">
                <defs><linearGradient id="salesFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#9ccf77" stopOpacity=".34" /><stop offset="100%" stopColor="#9ccf77" stopOpacity="0" /></linearGradient></defs>
                <path d="M0 137 C38 122 42 110 86 119 S142 103 181 111 S236 76 274 91 S328 81 367 89 S414 48 457 64 S505 36 547 53 S596 21 640 29 L640 180 L0 180Z" fill="url(#salesFill)" />
                <path d="M0 137 C38 122 42 110 86 119 S142 103 181 111 S236 76 274 91 S328 81 367 89 S414 48 457 64 S505 36 547 53 S596 21 640 29" fill="none" stroke="#719a50" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                <circle cx="640" cy="29" r="5" fill="#719a50" stroke="white" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="chart-x-labels"><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span></div>
            </div>
          </div>
          <div className="chart-legend"><span><i className="legend-dot" /> This week</span><span><i className="legend-dot legend-muted" /> Last week</span></div>
        </section>

        <section className="panel payments-panel">
          <div className="panel-header"><div><h2>Payments</h2><p>How customers paid today.</p></div><button className="icon-button" aria-label="More payment options"><MoreHorizontal size={19} /></button></div>
          <div className="payment-total"><strong>₹ 48,290</strong><span>total collected</span></div>
          <div className="payment-ring-wrap"><div className="payment-ring"><div className="ring-center"><strong>126</strong><span>payments</span></div></div></div>
          <div className="payment-legend">
            <span><i className="legend-dot pay-upi" /> UPI <b>48%</b></span>
            <span><i className="legend-dot pay-card" /> Card <b>29%</b></span>
            <span><i className="legend-dot pay-cash" /> Cash <b>23%</b></span>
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
          <div className="panel-header"><div><h2>Running low</h2><p>Restock before it sells out.</p></div><span className="stock-count">3 items</span></div>
          <div className="stock-list">
            {products.filter((product) => product.stock < 8).slice(0, 3).map((product) => (
              <div className="stock-row" key={product.sku}>
                <div className={`product-thumb ${product.color}`}>{product.icon}</div>
                <div className="stock-product"><strong>{product.name}</strong><span>{product.sku}</span></div>
                <span className={`stock-pill ${product.stock <= 4 ? "stock-critical" : ""}`}><AlertTriangle size={12} /> {product.stock} left</span>
              </div>
            ))}
          </div>
          <button className="stock-link" onClick={onManageStock}>Manage stock <ArrowRight size={14} /></button>
        </section>
      </div>
    </>
  );
}

function InvoiceTable({ invoices, compact = false }: { invoices: Invoice[]; compact?: boolean }) {
  if (invoices.length === 0) return <div className="empty-state"><Search size={22} /><strong>No invoices found</strong><span>Try a different search.</span></div>;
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
              <td><button className="row-menu" aria-label={`More options for ${invoice.id}`}><MoreHorizontal size={18} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InvoicesPage({ invoices, search }: { invoices: Invoice[]; search: string }) {
  return <section className="panel full-panel list-panel">
    <div className="list-toolbar"><div><span className="result-count">{invoices.length} invoices</span><span className="list-caption"> · All activity in one place</span></div><button className="button button-secondary button-small" onClick={() => window.print()}><Download size={14} /> Download</button></div>
    <InvoiceTable invoices={invoices} />
    {search && invoices.length === 0 && <span className="sr-only">No invoice matches {search}</span>}
  </section>;
}

function ProductsPage({ search }: { search: string }) {
  const filtered = products.filter((product) => `${product.name} ${product.category} ${product.sku}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="catalog-grid">
    {filtered.map((product) => <article className="panel catalog-card" key={product.sku}>
      <div className={`catalog-art ${product.color}`}><span>{product.icon}</span><button className="icon-button" aria-label={`More options for ${product.name}`}><MoreHorizontal size={19} /></button></div>
      <div className="catalog-info"><span className="catalog-category">{product.category}</span><h2>{product.name}</h2><div className="catalog-meta"><span>{product.sku}</span><span className={product.stock < 8 ? "text-warning" : ""}>{product.stock} in stock</span></div><strong>{currency(product.price)}</strong></div>
    </article>)}
    {filtered.length === 0 && <div className="panel empty-state"><Search size={22} /><strong>No products found</strong><span>Try a different search.</span></div>}
  </div>;
}

function CustomersPage({ search }: { search: string }) {
  const filtered = customers.filter((customer) => customer.name.toLowerCase().includes(search.toLowerCase()));
  return <section className="panel full-panel list-panel">
    <div className="list-toolbar"><div><span className="result-count">{filtered.length} customers</span><span className="list-caption"> · Your growing community</span></div></div>
    <div className="table-scroll"><table className="data-table"><thead><tr><th>CUSTOMER</th><th>MEMBER SINCE</th><th>ORDERS</th><th>TOTAL SPENT</th><th /></tr></thead>
      <tbody>{filtered.map((customer) => <tr key={customer.name}><td><div className="customer-cell"><div className={`avatar avatar-${customer.color}`}>{customer.initials}</div><span>{customer.name}</span></div></td><td className="muted-cell">{customer.since}</td><td>{customer.orders}</td><td className="amount-cell">{currency(customer.spent)}</td><td><button className="row-menu" aria-label={`More options for ${customer.name}`}><MoreHorizontal size={18} /></button></td></tr>)}</tbody>
    </table></div>
    {filtered.length === 0 && <div className="empty-state"><Search size={22} /><strong>No customers found</strong><span>Try a different search.</span></div>}
  </section>;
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
