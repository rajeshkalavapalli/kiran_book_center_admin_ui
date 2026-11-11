import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge, Box, Button, Dialog, Divider, Drawer, IconButton, InputBase, ListItemIcon, Menu, MenuItem, Popover, Tooltip, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { BRAND } from "../../Theme/Theme";
import SpaceDashboardOutlinedIcon from "@mui/icons-material/SpaceDashboardOutlined";
import ReceiptOutlinedIcon from "@mui/icons-material/ReceiptOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PeopleOutlineRoundedIcon from "@mui/icons-material/PeopleOutlineRounded";
import RequestQuoteOutlinedIcon from "@mui/icons-material/RequestQuoteOutlined";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import KeyboardReturnRoundedIcon from "@mui/icons-material/KeyboardReturnRounded";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";

import { getAdmin, getDashboard, listCustomers, listOrders, listProducts, logout } from "../../services/admin";
import { rupees } from "../../configurations/format";
import { formatDate } from "../../configurations/shopRules";

const NAV = [
    { group: "Overview", items: [{ to: "/dashboard", label: "Dashboard", icon: SpaceDashboardOutlinedIcon }, { to: "/reports", label: "Reports", icon: InsightsOutlinedIcon }] },
    {
        group: "Sales",
        items: [
            { to: "/orders", label: "Orders", icon: ReceiptOutlinedIcon, badge: "toConfirm" },
            { to: "/requests", label: "Requests", icon: AssignmentOutlinedIcon, badge: "newRequests" },
            { to: "/customers", label: "Customers", icon: PeopleOutlineRoundedIcon },
            { to: "/invoices", label: "GST invoices", icon: RequestQuoteOutlinedIcon },
        ],
    },
    {
        group: "Catalogue",
        items: [
            { to: "/products", label: "Products", icon: MenuBookOutlinedIcon },
            { to: "/categories", label: "Categories", icon: AccountTreeOutlinedIcon },
            { to: "/stock", label: "Stock", icon: Inventory2OutlinedIcon, badge: "lowStockCount", tone: "warn" },
        ],
    },
    { group: "Store", items: [{ to: "/settings", label: "Settings", icon: SettingsOutlinedIcon }] },
];
const ALL_ITEMS = NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.group })));
const CANVAS = BRAND.color.canvas;

/* ---------------- sidebar ---------------- */
function Sidebar({ counts, onNavigate }) {
    const { brand } = useTheme();
    return (
        <Box sx={{ height: "100%", width: 252, display: "flex", flexDirection: "column", bgcolor: brand.color.white, borderRight: `1px solid ${brand.color.line}` }}>
            <Box sx={{ px: 2.25, height: 64, display: "flex", alignItems: "center", gap: 1.25, borderBottom: `1px solid ${brand.color.line}` }}>
                <Box component="img" src="/logo.jpg" alt="" sx={{ width: 36, height: 36, borderRadius: "50%", boxShadow: `0 0 0 1px ${brand.color.line}` }} />
                <Box sx={{ lineHeight: 1.1, minWidth: 0 }}>
                    <Box sx={{ fontFamily: brand.font.display, fontWeight: 700, fontSize: 15, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}>Kiran Book Center</Box>
                    <Box sx={{ fontSize: 11.5, fontWeight: 600, color: brand.color.inkMuted, mt: 0.3 }}>Admin · Tirupati</Box>
                </Box>
            </Box>
            <Box component="nav" aria-label="Admin" sx={{ flex: 1, overflowY: "auto", px: 1.5, py: 1.5 }}>
                {NAV.map((g) => (
                    <Box key={g.group} sx={{ mb: 2 }}>
                        <Typography sx={{ px: 1.25, mb: 0.5, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: brand.color.inkFaint }}>{g.group}</Typography>
                        {g.items.map((it) => {
                            const Icon = it.icon;
                            const count = it.badge ? counts?.[it.badge] : 0;
                            return (
                                <Box
                                    key={it.to}
                                    component={NavLink}
                                    to={it.to}
                                    onClick={onNavigate}
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 1.25,
                                        height: 38,
                                        px: 1.25,
                                        mb: 0.25,
                                        borderRadius: `${brand.radius.xs + 2}px`,
                                        color: brand.color.inkSoft,
                                        textDecoration: "none",
                                        fontSize: 14,
                                        fontWeight: 600,
                                        transition: `background-color ${brand.motion.fast}, color ${brand.motion.fast}`,
                                        "& svg": { fontSize: 19, color: brand.color.inkMuted },
                                        "&:hover": { bgcolor: brand.color.surface, color: brand.color.ink },
                                        "&.active": { bgcolor: brand.color.accentMist, color: brand.color.accentDark },
                                        "&.active svg": { color: brand.color.accent },
                                    }}
                                >
                                    <Icon />
                                    <Box component="span" sx={{ flex: 1 }}>{it.label}</Box>
                                    {count > 0 && (
                                        <Box component="span" sx={{ minWidth: 22, height: 20, px: 0.75, borderRadius: 10, display: "grid", placeItems: "center", fontSize: 11.5, fontWeight: 800, bgcolor: it.tone === "warn" ? brand.color.amberMist : brand.color.accent, color: it.tone === "warn" ? brand.color.amberDark : brand.color.white }}>
                                            {count}
                                        </Box>
                                    )}
                                </Box>
                            );
                        })}
                    </Box>
                ))}
            </Box>
            <Box sx={{ p: 1.5, borderTop: `1px solid ${brand.color.line}` }}>
                <Box component="a" href="http://localhost:5173" target="_blank" rel="noopener noreferrer" sx={{ display: "flex", alignItems: "center", gap: 1.25, p: 1.25, borderRadius: `${brand.radius.sm}px`, bgcolor: brand.color.surface, color: brand.color.ink, textDecoration: "none", "&:hover": { bgcolor: brand.color.surfaceDeep } }}>
                    <Box sx={{ width: 32, height: 32, borderRadius: "8px", bgcolor: brand.color.white, display: "grid", placeItems: "center", color: brand.color.accent }}><OpenInNewRoundedIcon sx={{ fontSize: 17 }} /></Box>
                    <Box sx={{ lineHeight: 1.2 }}>
                        <Box sx={{ fontSize: 13, fontWeight: 700 }}>View your store</Box>
                        <Box sx={{ fontSize: 11.5, color: brand.color.inkMuted }}>See what customers see</Box>
                    </Box>
                </Box>
            </Box>
        </Box>
    );
}

/* ---------------- Ctrl+K command search ---------------- */
function CommandPalette({ open, onClose }) {
    const { brand } = useTheme();
    const navigate = useNavigate();
    const [q, setQ] = useState("");
    const [found, setFound] = useState({ orders: [], products: [], customers: [] });
    const [active, setActive] = useState(0);
    const inputRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        setQ("");
        setActive(0);
        const t = setTimeout(() => inputRef.current?.focus(), 30);
        return () => clearTimeout(t);
    }, [open]);

    useEffect(() => {
        const term = q.trim();
        if (term.length < 2) {
            setFound({ orders: [], products: [], customers: [] });
            return undefined;
        }
        let live = true;
        const t = setTimeout(async () => {
            const [orders, products, customers] = await Promise.all([listOrders({ q: term }), listProducts({ q: term }), listCustomers(term)]);
            if (live) setFound({ orders: orders.slice(0, 5), products: products.slice(0, 5), customers: customers.slice(0, 4) });
        }, 150);
        return () => {
            live = false;
            clearTimeout(t);
        };
    }, [q]);

    const items = useMemo(() => {
        const term = q.trim().toLowerCase();
        const pages = ALL_ITEMS.filter((i) => !term || i.label.toLowerCase().includes(term)).map((i) => ({ section: "Go to", title: i.label, sub: i.group, to: i.to, icon: i.icon }));
        const actions = [
            { section: "Actions", title: "Add a product", sub: "Catalogue", to: "/products/new", icon: AddRoundedIcon },
            { section: "Actions", title: "Orders to confirm", sub: "Sales", to: "/orders?status=PLACED", icon: ReceiptOutlinedIcon },
        ].filter((a) => !term || a.title.toLowerCase().includes(term));
        return [
            ...found.orders.map((o) => ({ section: "Orders", title: o.OrderNo, sub: `${o.CustomerName} · ${rupees(o.GrandTotal)} · ${formatDate(o.PlacedOn)}`, to: `/orders/${o.OrderId}`, icon: ReceiptOutlinedIcon })),
            ...found.products.map((p) => ({ section: "Products", title: p.Title, sub: `${rupees(p.SellingPrice)} · ${p.StockQty} in stock`, to: `/products/${p.ProductId}`, icon: MenuBookOutlinedIcon })),
            ...found.customers.map((c) => ({ section: "Customers", title: c.Name, sub: `+91 ${c.Mobile}`, to: `/customers/${c.CustomerId}`, icon: PeopleOutlineRoundedIcon })),
            ...actions,
            ...pages,
        ];
    }, [q, found]);

    const go = (item) => {
        if (!item) return;
        onClose();
        navigate(item.to);
    };
    const onKey = (e) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, items.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
        } else if (e.key === "Enter") {
            e.preventDefault();
            go(items[active]);
        }
    };

    let lastSection = null;
    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" slotProps={{ paper: { sx: { mt: { xs: 2, sm: "10vh" }, alignSelf: "flex-start", borderRadius: `${brand.radius.md}px`, overflow: "hidden" } } }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, px: 2, height: 58, borderBottom: `1px solid ${brand.color.line}` }}>
                <SearchRoundedIcon sx={{ color: brand.color.inkMuted }} />
                <InputBase inputRef={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} onKeyDown={onKey} placeholder="Search orders, products, customers or pages" inputProps={{ "aria-label": "Search everything" }} sx={{ flex: 1, fontSize: 15.5, fontWeight: 500 }} />
                <Box sx={{ fontSize: 11, fontWeight: 700, color: brand.color.inkMuted, border: `1px solid ${brand.color.line}`, borderRadius: "6px", px: 0.75, py: 0.25 }}>Esc</Box>
            </Box>
            <Box sx={{ maxHeight: 420, overflowY: "auto", py: 1 }} role="listbox">
                {items.length === 0 && <Typography sx={{ p: 3, textAlign: "center", color: brand.color.inkMuted }}>No matches for “{q}”.</Typography>}
                {items.map((it, i) => {
                    const Icon = it.icon;
                    const header = it.section !== lastSection;
                    lastSection = it.section;
                    return (
                        <Box key={`${it.section}-${it.to}-${i}`}>
                            {header && <Typography sx={{ px: 2.25, pt: 1.25, pb: 0.5, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: brand.color.inkFaint }}>{it.section}</Typography>}
                            <Box
                                role="option"
                                aria-selected={i === active}
                                onMouseEnter={() => setActive(i)}
                                onClick={() => go(it)}
                                sx={{ display: "flex", alignItems: "center", gap: 1.5, mx: 1, px: 1.25, py: 1, borderRadius: `${brand.radius.xs + 2}px`, cursor: "pointer", bgcolor: i === active ? brand.color.surface : "transparent" }}
                            >
                                <Box sx={{ width: 32, height: 32, borderRadius: "8px", bgcolor: i === active ? brand.color.white : brand.color.surface, display: "grid", placeItems: "center", color: brand.color.inkSoft, flexShrink: 0 }}><Icon sx={{ fontSize: 18 }} /></Box>
                                <Box sx={{ minWidth: 0, flex: 1 }}>
                                    <Typography sx={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.title}</Typography>
                                    <Typography sx={{ fontSize: 12, color: brand.color.inkMuted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.sub}</Typography>
                                </Box>
                                {i === active && <KeyboardReturnRoundedIcon sx={{ fontSize: 16, color: brand.color.inkMuted }} />}
                            </Box>
                        </Box>
                    );
                })}
            </Box>
            <Box sx={{ px: 2, py: 1, borderTop: `1px solid ${brand.color.line}`, display: "flex", gap: 2, fontSize: 11.5, color: brand.color.inkMuted, bgcolor: CANVAS }}>
                <span>↑ ↓ to move</span><span>Enter to open</span><span>Ctrl K to open from anywhere</span>
            </Box>
        </Dialog>
    );
}

/* ---------------- top bar ---------------- */
function TopBar({ isDesktop, onMenu, onSearch, attention }) {
    const { brand } = useTheme();
    const navigate = useNavigate();
    const location = useLocation();
    const admin = getAdmin();
    const [newAnchor, setNewAnchor] = useState(null);
    const [bellAnchor, setBellAnchor] = useState(null);
    const [userAnchor, setUserAnchor] = useState(null);
    const current = ALL_ITEMS.find((i) => location.pathname === i.to || location.pathname.startsWith(`${i.to}/`));
    const isDetail = current && location.pathname !== current.to;

    return (
        <Box component="header" sx={{ position: "sticky", top: 0, zIndex: 10, height: 64, display: "flex", alignItems: "center", gap: 1.5, px: { xs: 1.5, md: 3 }, bgcolor: "rgba(251,248,242,0.9)", backdropFilter: "saturate(1.6) blur(10px)", borderBottom: `1px solid ${brand.color.line}` }}>
            {!isDesktop && (
                <IconButton onClick={onMenu} aria-label="Open menu"><MenuRoundedIcon /></IconButton>
            )}
            {/* breadcrumb */}
            <Box sx={{ display: { xs: "none", sm: "flex" }, alignItems: "center", gap: 0.5, fontSize: 13.5, color: brand.color.inkMuted, minWidth: 0 }}>
                <span>{current?.group || "Admin"}</span>
                <ChevronRightRoundedIcon sx={{ fontSize: 18 }} />
                <Box component={isDetail ? NavLink : "span"} to={current?.to} sx={{ color: isDetail ? brand.color.inkMuted : brand.color.ink, fontWeight: 700, textDecoration: "none", "&:hover": isDetail ? { color: brand.color.ink } : {} }}>{current?.label || ""}</Box>
                {isDetail && (
                    <>
                        <ChevronRightRoundedIcon sx={{ fontSize: 18 }} />
                        <Box component="span" sx={{ color: brand.color.ink, fontWeight: 700 }}>Details</Box>
                    </>
                )}
            </Box>
            <Box sx={{ flex: 1 }} />
            {/* search trigger */}
            <Box
                component="button"
                onClick={onSearch}
                aria-label="Search everything (Ctrl K)"
                sx={{ display: "flex", alignItems: "center", gap: 1, width: { xs: 44, md: 320 }, height: 40, px: { xs: 0, md: 1.5 }, justifyContent: { xs: "center", md: "flex-start" }, border: `1px solid ${brand.color.line}`, borderRadius: `${brand.radius.sm}px`, bgcolor: CANVAS, color: brand.color.inkMuted, font: "inherit", fontSize: 13.5, cursor: "pointer", "&:hover": { borderColor: brand.color.lineStrong, bgcolor: brand.color.white } }}
            >
                <SearchRoundedIcon sx={{ fontSize: 19 }} />
                <Box component="span" sx={{ display: { xs: "none", md: "inline" }, flex: 1, textAlign: "left" }}>Search orders, products…</Box>
                <Box component="span" sx={{ display: { xs: "none", md: "inline" }, fontSize: 11, fontWeight: 700, border: `1px solid ${brand.color.line}`, borderRadius: "6px", px: 0.75, bgcolor: brand.color.white }}>Ctrl K</Box>
            </Box>
            {/* new */}
            <Button variant="contained" startIcon={<AddRoundedIcon />} endIcon={<KeyboardArrowDownRoundedIcon />} onClick={(e) => setNewAnchor(e.currentTarget)} sx={{ display: { xs: "none", sm: "inline-flex" }, minHeight: 40 }}>New</Button>
            <Menu anchorEl={newAnchor} open={Boolean(newAnchor)} onClose={() => setNewAnchor(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }} slotProps={{ paper: { sx: { mt: 1, minWidth: 220, borderRadius: `${brand.radius.sm}px`, border: `1px solid ${brand.color.line}`, boxShadow: brand.shadow.lift } } }}>
                <MenuItem onClick={() => { setNewAnchor(null); navigate("/products/new"); }}><ListItemIcon><MenuBookOutlinedIcon fontSize="small" /></ListItemIcon>Product</MenuItem>
                <MenuItem onClick={() => { setNewAnchor(null); navigate("/categories?new=1"); }}><ListItemIcon><AccountTreeOutlinedIcon fontSize="small" /></ListItemIcon>Category</MenuItem>
                <MenuItem onClick={() => { setNewAnchor(null); navigate("/stock"); }}><ListItemIcon><Inventory2OutlinedIcon fontSize="small" /></ListItemIcon>Stock adjustment</MenuItem>
            </Menu>
            {/* notifications */}
            <Tooltip title="Needs attention">
                <IconButton onClick={(e) => setBellAnchor(e.currentTarget)} aria-label={`Notifications, ${attention.length}`} sx={{ border: `1px solid ${brand.color.line}`, width: 40, height: 40 }}>
                    <Badge badgeContent={attention.length} color="primary" max={9}><NotificationsNoneRoundedIcon sx={{ fontSize: 21 }} /></Badge>
                </IconButton>
            </Tooltip>
            <Popover open={Boolean(bellAnchor)} anchorEl={bellAnchor} onClose={() => setBellAnchor(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }} slotProps={{ paper: { sx: { mt: 1, width: 360, maxWidth: "92vw", borderRadius: `${brand.radius.md}px`, border: `1px solid ${brand.color.line}`, boxShadow: brand.shadow.lift } } }}>
                <Box sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${brand.color.line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Typography sx={{ fontWeight: 700 }}>Needs attention</Typography>
                    <Typography sx={{ fontSize: 12.5, color: brand.color.inkMuted }}>{attention.length} open</Typography>
                </Box>
                <Box sx={{ maxHeight: 360, overflowY: "auto" }}>
                    {!attention.length && <Typography sx={{ p: 3, textAlign: "center", color: brand.color.inkMuted }}>All caught up.</Typography>}
                    {attention.map((a) => (
                        <Box key={`${a.kind}-${a.id}-${a.text}`} onClick={() => { setBellAnchor(null); navigate(a.kind === "order" ? `/orders/${a.id}` : `/requests/${a.id}`); }} sx={{ display: "flex", gap: 1.5, px: 2, py: 1.4, cursor: "pointer", borderBottom: `1px solid ${brand.color.line}`, "&:hover": { bgcolor: CANVAS } }}>
                            <Box sx={{ width: 8, height: 8, mt: 0.9, borderRadius: "50%", flexShrink: 0, bgcolor: a.text.includes("payment") ? brand.color.warn : brand.color.accent }} />
                            <Box sx={{ minWidth: 0 }}>
                                <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{a.text}</Typography>
                                <Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>{a.no} · {formatDate(a.on, true)}{a.amount != null ? ` · ${rupees(a.amount)}` : ""}</Typography>
                            </Box>
                        </Box>
                    ))}
                </Box>
            </Popover>
            {/* user */}
            <Box component="button" onClick={(e) => setUserAnchor(e.currentTarget)} aria-label="Account menu" sx={{ display: "flex", alignItems: "center", gap: 1, p: 0.5, pr: { xs: 0.5, md: 1 }, border: 0, bgcolor: "transparent", borderRadius: `${brand.radius.sm}px`, cursor: "pointer", font: "inherit", "&:hover": { bgcolor: brand.color.surface } }}>
                <Box sx={{ width: 34, height: 34, borderRadius: "50%", bgcolor: brand.color.ink, color: brand.color.white, display: "grid", placeItems: "center", fontWeight: 800, fontSize: 13.5 }}>{admin?.name?.charAt(0) || "O"}</Box>
                <Box sx={{ display: { xs: "none", lg: "block" }, textAlign: "left", lineHeight: 1.15 }}>
                    <Box sx={{ fontSize: 13, fontWeight: 700, color: brand.color.ink }}>{admin?.name}</Box>
                    <Box sx={{ fontSize: 11.5, color: brand.color.inkMuted }}>Owner</Box>
                </Box>
            </Box>
            <Menu anchorEl={userAnchor} open={Boolean(userAnchor)} onClose={() => setUserAnchor(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }} slotProps={{ paper: { sx: { mt: 1, minWidth: 220, borderRadius: `${brand.radius.sm}px`, border: `1px solid ${brand.color.line}`, boxShadow: brand.shadow.lift } } }}>
                <Box sx={{ px: 2, py: 1.25 }}>
                    <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{admin?.name}</Typography>
                    <Typography sx={{ fontSize: 12.5, color: brand.color.inkMuted }}>{admin?.userName}</Typography>
                </Box>
                <Divider />
                <MenuItem onClick={() => { setUserAnchor(null); navigate("/settings"); }}><ListItemIcon><SettingsOutlinedIcon fontSize="small" /></ListItemIcon>Store settings</MenuItem>
                <MenuItem onClick={() => { logout(); navigate("/"); }} sx={{ color: brand.color.danger }}><ListItemIcon><LogoutRoundedIcon fontSize="small" sx={{ color: brand.color.danger }} /></ListItemIcon>Sign out</MenuItem>
            </Menu>
        </Box>
    );
}

export default function AdminShell() {
    const { breakpoints } = useTheme();
    const isDesktop = useMediaQuery(breakpoints.up("lg"));
    const [open, setOpen] = useState(false);
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [summary, setSummary] = useState({ counts: null, attention: [] });
    const location = useLocation();

    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        let live = true;
        getDashboard().then((d) => live && setSummary({ counts: { toConfirm: d.toConfirm, newRequests: d.newRequests, lowStockCount: d.lowStock.length }, attention: d.attention }));
        return () => {
            live = false;
        };
    }, [location.pathname]);

    // Ctrl/Cmd + K opens the command search from anywhere.
    const onKey = useCallback((e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            setPaletteOpen(true);
        }
    }, []);
    useEffect(() => {
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onKey]);

    if (!getAdmin()) return <Navigate to={`/?next=${encodeURIComponent(location.pathname)}`} replace />;

    return (
        <Box sx={{ minHeight: "100vh", display: "flex", bgcolor: CANVAS }}>
            {isDesktop ? (
                <Box component="aside" sx={{ position: "sticky", top: 0, height: "100vh", flexShrink: 0 }}>
                    <Sidebar counts={summary.counts} />
                </Box>
            ) : (
                <Drawer open={open} onClose={() => setOpen(false)}>
                    <Sidebar counts={summary.counts} onNavigate={() => setOpen(false)} />
                </Drawer>
            )}
            <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
                <TopBar isDesktop={isDesktop} onMenu={() => setOpen(true)} onSearch={() => setPaletteOpen(true)} attention={summary.attention} />
                <Box component="main" sx={{ flex: 1, px: { xs: 2, md: 3.5 }, py: { xs: 2.5, md: 3.5 }, maxWidth: 1440, width: "100%", mx: "auto" }}>
                    <Outlet />
                </Box>
            </Box>
            <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        </Box>
    );
}
