// ADMIN SERVICE: every function the admin pages call. Each one calls the admin API
// (kiran_book_center_admin_config) with the owner's sign-in token. The pages don't talk to the API directly.
// API address: VITE_ADMIN_API in .env (default http://localhost:5101/admin).

const API = String(import.meta.env.VITE_ADMIN_API || "http://localhost:5101/admin").replace(/\/+$/, "");
const SESSION = "kbcAdminSession";

/* ---------------- session (owner + token) ---------------- */
const readSession = () => {
    try {
        const s = JSON.parse(localStorage.getItem(SESSION) || "null");
        if (!s?.token || !s?.admin) return null;
        if (s.expiresAt && new Date(s.expiresAt) <= new Date()) return null;
        return s;
    } catch {
        return null;
    }
};
const saveSession = (s) => {
    try {
        if (s) localStorage.setItem(SESSION, JSON.stringify(s));
        else localStorage.removeItem(SESSION);
    } catch {
        // storage blocked: the session lasts until the tab closes
    }
};

// The signed-in owner ({ adminId, userName, name }) or null. Used by the page guards.
export const getAdmin = () => readSession()?.admin || null;

/* ---------------- HTTP ---------------- */
const fail = (status, message, extra) => Object.assign(new Error(message), { status }, extra || {});

const query = (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") q.set(k, v);
    });
    const s = q.toString();
    return s ? `?${s}` : "";
};

// Calls the API. Errors carry `status`, the API's `message` and (for product saves) field `errors`.
const request = async (method, path, body) => {
    const session = readSession();
    let res;
    try {
        res = await fetch(`${API}${path}`, {
            method,
            headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(session ? { Authorization: `Bearer ${session.token}` } : {}) },
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw fail(0, "Can't reach the admin server. Check that the admin API is running (port 5101).");
    }
    const data = (res.headers.get("content-type") || "").includes("application/json") ? await res.json().catch(() => null) : null;
    if (res.status === 401 && path !== "/login") {
        // Session expired or the account was switched off: back to the sign-in page.
        saveSession(null);
        if (!window.location.pathname.startsWith("/login")) window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    }
    if (!res.ok) throw fail(res.status, data?.message || "Something went wrong. Please try again.", data?.errors ? { errors: data.errors } : null);
    return data;
};
const get = (path) => request("GET", path);
const post = (path, body = {}) => request("POST", path, body);
const put = (path, body = {}) => request("PUT", path, body);
const del = (path) => request("DELETE", path);

/* ---------------- photos ---------------- */
// The API stores photos as keys like "products/<id>/<file>.jpg"; pages need a full address to show them.
const FILES = `${API}/files/`;
export const fileUrl = (key) => (!key || /^(data:|https?:|blob:)/.test(key) ? key : `${FILES}${key}`);
const toKey = (src) => (typeof src === "string" && src.startsWith(FILES) ? src.slice(FILES.length) : src);
const withImageUrls = (p) => (p ? { ...p, Images: (p.Images || []).map(fileUrl) } : p);
const orderWithImageUrls = (o) => (o ? { ...o, Items: (o.Items || []).map(withImageUrls) } : o);

/* ---------------- auth ---------------- */
export const login = async ({ userName, password }) => {
    if (!userName?.trim() || !password) throw fail(400, "Enter your username and password.");
    const data = await post("/login", { userName: userName.trim(), password });
    saveSession({ admin: data.admin, token: data.token, expiresAt: data.expiresAt });
    return data.admin;
};

export const logout = () => saveSession(null);

/* ---------------- helpers kept on the screen (same rules as the API) ---------------- */
export const slugify = (s) =>
    String(s || "")
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/[\s_]+/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 120);

// Field checks before saving, so mistakes show at once. The API checks the same rules again.
export const validateProduct = (p) => {
    const e = {};
    if (!String(p.Title || "").trim()) e.Title = "Enter the title.";
    if (!p.CategoryId) e.CategoryId = "Choose a category.";
    const mrp = Number(p.Mrp);
    if (!(mrp > 0)) e.Mrp = "MRP must be more than 0.";
    if (p.PricingMode === "DISCOUNT") {
        const d = p.DiscountPercent === "" || p.DiscountPercent == null ? 0 : Number(p.DiscountPercent);
        if (!(d >= 0 && d <= 90)) e.DiscountPercent = "Discount must be between 0 and 90%.";
    } else {
        const n = Number(p.NetPrice);
        if (!(n > 0)) e.NetPrice = "Enter the net price.";
        else if (mrp > 0 && n > mrp) e.NetPrice = "Net price can't be more than the MRP.";
    }
    if (![0, 5, 12, 18, 28].includes(Number(p.GstPercent))) e.GstPercent = "Choose a GST rate.";
    if (p.HsnCode && !/^\d{4,8}$/.test(p.HsnCode)) e.HsnCode = "HSN is 4 to 8 digits.";
    if (p.Isbn && !/^(\d{9}[\dX]|\d{13})$/.test(p.Isbn)) e.Isbn = "ISBN is 10 or 13 characters (digits, ISBN-10 may end in X).";
    if (p.PublishYear && !(Number(p.PublishYear) >= 1900 && Number(p.PublishYear) <= 2100)) e.PublishYear = "Check the year.";
    if (!(Number(p.LowStockAt) >= 0)) e.LowStockAt = "0 or more.";
    if (!p.ProductId && !(Number(p.StockQty) >= 0)) e.StockQty = "0 or more.";
    return e;
};

/* ---------------- dashboard and reports ---------------- */
export const getDashboard = () => get("/dashboard");

// "Anything new?" for live updates: { stamp, latest: { key, kind, id, no, customerName, action, on } | null }
export const getActivity = () => get("/activity");

export const getReport = ({ from, to }) => get(`/reports${query({ from, to })}`);

/* ---------------- catalogue ---------------- */
export const listCategories = () => get("/categories");

// Product count per category id, from the list listCategories returned.
export const productCountByCategory = (categories = []) => Object.fromEntries(categories.map((c) => [c.CategoryId, c.ProductCount || 0]));

export const saveCategory = (data) => (data.CategoryId ? put(`/categories/${data.CategoryId}`, data) : post("/categories", data));

export const moveCategory = (id, dir) => post(`/categories/${id}/move`, { dir });

// Deletes a category for good. Its products: { deleteProducts: true } or { moveTo, hideProducts }.
// The API refuses if it still has sub-categories or a home page shelf uses it.
export const deleteCategory = (id, options) => del(`/categories/${id}${query(options)}`);

export const listProducts = async (filters = {}) => (await get(`/products${query(filters)}`)).map(withImageUrls);

export const getProduct = async (id) => withImageUrls(await get(`/products/${id}`));

// form.Images: the final ordered list (first = main photo): existing photos and new uploads (data URLs).
export const saveProduct = async (form) => {
    const body = { ...form, Images: (form.Images || []).map(toKey) };
    return withImageUrls(form.ProductId ? await put(`/products/${form.ProductId}`, body) : await post("/products", body));
};

// Deletes a product. Past orders, invoices and reports that include it stay as they are.
export const deleteProduct = (id) => del(`/products/${id}`);

export const setProductActive = async (id, active) => withImageUrls(await put(`/products/${id}/active`, { active }));

export const adjustStock = async (productId, { change, reason, note }) => withImageUrls(await post(`/products/${productId}/stock`, { change, reason, note }));

export const stockLedger = (productId) => get(`/products/${productId}/stock-ledger`);

/* ---------------- orders ---------------- */
export const ORDER_NEXT = {
    DELIVERY: { PLACED: "CONFIRMED", CONFIRMED: "PACKED", PACKED: "SHIPPED", SHIPPED: "DELIVERED" },
    PICKUP: { PLACED: "CONFIRMED", CONFIRMED: "READY_FOR_PICKUP", READY_FOR_PICKUP: "PICKED_UP" },
};
export const ADMIN_CAN_CANCEL = ["PLACED", "CONFIRMED", "PACKED", "READY_FOR_PICKUP"];

export const listOrders = (filters = {}) => get(`/orders${query(filters)}`);

export const getOrder = async (id) => orderWithImageUrls(await get(`/orders/${id}`));

export const advanceOrder = async (id, step = {}) => orderWithImageUrls(await post(`/orders/${id}/advance`, step));

export const cancelOrder = async (id, reason) => orderWithImageUrls(await post(`/orders/${id}/cancel`, { reason }));

export const recordOrderPayment = async (id, form) => orderWithImageUrls(await post(`/orders/${id}/payments`, form));

export const generateOrderInvoice = async (id) => orderWithImageUrls(await post(`/orders/${id}/invoice`));

/* ---------------- requests ---------------- */
export const REQUEST_NEXT = {
    DELIVERY: { PAID: "DISPATCHED", DISPATCHED: "DELIVERED" },
    PICKUP: { PAID: "READY_FOR_PICKUP", READY_FOR_PICKUP: "PICKED_UP" },
};

export const listRequests = (filters = {}) => get(`/requests${query(filters)}`);

export const getRequest = (id) => get(`/requests/${id}`);

export const startReview = (id) => post(`/requests/${id}/review`);

// quote: { lines: [{ LineNumber, QuotedUnitPrice, GstPercent, HsnCode, IsAvailable }], shipping, validUntil, note }
export const sendQuote = (id, quote) => put(`/requests/${id}/quote`, quote);

export const rejectRequest = (id, reason) => post(`/requests/${id}/reject`, { reason });

export const recordRequestPayment = (id, form) => post(`/requests/${id}/payments`, form);

export const advanceRequest = (id, step = {}) => post(`/requests/${id}/advance`, step);

// Opens a customer's attached book list in a new tab (the file needs the owner's sign-in, so it is fetched first).
export const openRequestAttachment = async (requestId, attachmentId) => {
    const session = readSession();
    const tab = window.open("", "_blank");
    try {
        const res = await fetch(`${API}/requests/${requestId}/attachments/${attachmentId}`, { headers: session ? { Authorization: `Bearer ${session.token}` } : {} });
        if (!res.ok) throw fail(res.status, (await res.json().catch(() => null))?.message || "Couldn't open the file.");
        const url = URL.createObjectURL(await res.blob());
        if (tab) tab.location.href = url;
        else window.location.assign(url);
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
        if (tab) tab.close();
        throw e.status !== undefined ? e : fail(0, "Can't reach the admin server. Check that the admin API is running (port 5101).");
    }
};

/* ---------------- customers ---------------- */
export const listCustomers = (q = "") => get(`/customers${query({ q })}`);

export const getCustomer = (id) => get(`/customers/${id}`);

// A temporary password the owner sends on WhatsApp. The customer must change it at the next sign-in.
export const resetCustomerPassword = (id) => post(`/customers/${id}/reset-password`);

export const setCustomerActive = (id, active) => put(`/customers/${id}/active`, { active });

/* ---------------- invoices ---------------- */
export const listInvoices = (fy = "") => get(`/invoices${query({ fy })}`);

export const getInvoice = (id) => get(`/invoices/${id}`);

// Financial years that have invoices, newest first (e.g. ["26-27"]).
export const financialYears = () => get("/invoice-years");

/* ---------------- website home page (hero) ---------------- */
// 3 slots: { SlotNumber, Product: { ProductId, Title, Author, Images[] } | null, ImageKey } — photos as full addresses.
export const getHomeHero = async () =>
    (await get("/home-hero")).map((s) => ({ ...s, ImageKey: s.ImageKey ? fileUrl(s.ImageKey) : null, Product: s.Product ? withImageUrls(s.Product) : null }));

// slots: [{ SlotNumber, Product, ImageKey }]; an empty slot (no Product) is cleared.
export const saveHomeHero = async (slots) => {
    const body = { slots: slots.filter((s) => s.Product).map((s) => ({ SlotNumber: s.SlotNumber, ProductId: s.Product.ProductId, ImageKey: s.ImageKey ? toKey(s.ImageKey) : null })) };
    return (await put("/home-hero", body)).map((s) => ({ ...s, ImageKey: s.ImageKey ? fileUrl(s.ImageKey) : null, Product: s.Product ? withImageUrls(s.Product) : null }));
};

/* ---------------- website home page (shelves) ---------------- */
// { maxShelves, shelves: [{ ShelfId, Kicker, Title, Source, CategoryId, CategoryName, MaxPrice, SortBy, ItemCount,
//   ShowOutOfStock, IsActive, MatchCount, Preview: [{ ProductId, Title, Images[] }] }] } — photos as full addresses.
const shelfWithUrls = (s) => ({ ...s, Preview: (s.Preview || []).map(({ ImageKey, ...p }) => ({ ...p, Images: ImageKey ? [fileUrl(ImageKey)] : [] })) });
const SHELF_FIELDS = ["ShelfId", "Kicker", "Title", "Source", "CategoryId", "MaxPrice", "SortBy", "ItemCount", "ShowOutOfStock", "IsActive"];
const shelfBody = (s) => Object.fromEntries(SHELF_FIELDS.map((k) => [k, s[k] ?? null]));

export const getHomeShelves = async () => {
    const result = await get("/home-shelves");
    return { ...result, shelves: result.shelves.map(shelfWithUrls) };
};

// What one shelf (saved or not) would show now: { MatchCount, Preview }.
export const previewHomeShelf = async (shelf) => shelfWithUrls(await post("/home-shelves/preview", shelfBody(shelf)));

// The whole list, in order; it replaces what was saved.
export const saveHomeShelves = async (shelves) => {
    const result = await put("/home-shelves", { shelves: shelves.map(shelfBody) });
    return { ...result, shelves: result.shelves.map(shelfWithUrls) };
};

/* ---------------- settings ---------------- */
export const getSettings = () => get("/settings");

export const saveSettings = (values) => put("/settings", values);

export const saveZones = (zones, pincodes) => put("/shipping", { zones, pincodes });
