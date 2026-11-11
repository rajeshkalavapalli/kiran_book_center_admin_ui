import { useEffect, useRef, useState } from "react";
import { Box, Button, Checkbox, CircularProgress, Collapse, FormControlLabel, IconButton, InputBase, Link, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { keyframes } from "@mui/system";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import KeyboardCapslockRoundedIcon from "@mui/icons-material/KeyboardCapslockRounded";
import SpaceDashboardOutlinedIcon from "@mui/icons-material/SpaceDashboardOutlined";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import PeopleOutlineRoundedIcon from "@mui/icons-material/PeopleOutlineRounded";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CurrencyRupeeRoundedIcon from "@mui/icons-material/CurrencyRupeeRounded";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";

import { getAdmin, login } from "../../services/admin";
import { BRAND } from "../../Theme/Theme";

// Sign-in in the admin's own "Ivory and oxblood" look (theme tokens only), so signing in feels like
// stepping straight into the same product. Left: the form. Right: a tilted miniature of the real
// admin dashboard (drawn in code; the figures are illustrative) with a live event card.
// Always exactly one screen tall.

const REMEMBER_KEY = "kbcAdminRememberUser";
const readRemembered = () => {
    try {
        return localStorage.getItem(REMEMBER_KEY) || "";
    } catch {
        return "";
    }
};

const CANVAS = BRAND.color.canvas; // same canvas as AdminShell

const rise = keyframes`from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; }`;
const stageIn = keyframes`from { opacity: 0; transform: translate(60px, -50%) perspective(2200px) rotateY(-16deg) rotateX(7deg); } to { opacity: 1; transform: translate(0, -50%) perspective(2200px) rotateY(-16deg) rotateX(7deg); }`;
const float = keyframes`0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); }`;
const noMotion = { "@media (prefers-reduced-motion: reduce)": { animation: "none" } };
const enter = (delay) => ({ animation: `${rise} 650ms cubic-bezier(.2,.7,.2,1) ${delay}ms both`, ...noMotion });
const SHORT = "@media (max-height: 680px)";

/* ---------- Miniature of the admin dashboard ---------- */

const NAV = [
    [SpaceDashboardOutlinedIcon, "Dashboard"],
    [ShoppingBagOutlinedIcon, "Orders", "6"],
    [AssignmentOutlinedIcon, "Requests", "2"],
    [Inventory2OutlinedIcon, "Products"],
    [ReceiptLongOutlinedIcon, "Invoices"],
    [PeopleOutlineRoundedIcon, "Customers"],
    [InsightsOutlinedIcon, "Reports"],
];
const BARS = [38, 52, 44, 61, 48, 70, 57, 66, 74, 59, 81, 72, 88, 96];

function MiniStat({ brand, icon: Icon, label, value, note, tone }) {
    const c = brand.color;
    const fg = { action: c.accent, warn: c.warn, ink: c.inkSoft }[tone];
    const bg = { action: c.accentMist, warn: c.amberMist, ink: c.surface }[tone];
    return (
        <Box sx={{ p: 1.5, bgcolor: c.card, border: `1px solid ${c.line}`, borderRadius: `${brand.radius.md}px`, boxShadow: "0 1px 2px rgba(14,17,22,0.04)" }}>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Box sx={{ fontSize: 10.5, fontWeight: 600, color: c.inkMuted }}>{label}</Box>
                <Box sx={{ width: 22, height: 22, borderRadius: "7px", bgcolor: bg, color: fg, display: "grid", placeItems: "center" }}>
                    <Icon sx={{ fontSize: 13 }} />
                </Box>
            </Box>
            <Box sx={{ mt: 0.75, fontFamily: brand.font.display, fontSize: 19, fontWeight: 600, letterSpacing: "-0.02em", color: c.ink }}>{value}</Box>
            <Box sx={{ mt: 0.25, fontSize: 10, color: tone === "warn" ? c.warn : c.inkMuted }}>{note}</Box>
        </Box>
    );
}

function AdminMiniature({ brand }) {
    const c = brand.color;
    const status = (label, fg, bg) => <Box sx={{ px: 0.9, py: 0.2, borderRadius: 99, fontSize: 9.5, fontWeight: 700, color: fg, bgcolor: bg, justifySelf: "end" }}>{label}</Box>;
    const orders = [
        ["#1042", "Ravi Kumar", "₹1,240", status("New", c.accentDark, c.accentMist)],
        ["#1041", "Sunrise Public School", "₹48,600", status("Quote", c.amberDark, c.amberMist)],
        ["#1040", "Lakshmi P.", "₹685", status("Packed", c.steelDark, c.steelMist)],
        ["#1039", "Anil Reddy", "₹2,110", status("Shipped", c.success, c.successMist)],
    ];
    return (
        <Box sx={{ display: "grid", gridTemplateColumns: "170px 1fr", borderRadius: "16px", overflow: "hidden", bgcolor: CANVAS, border: `1px solid ${c.line}`, boxShadow: `0 1px 0 #fff inset, 0 60px 120px -40px ${alpha(c.ink, 0.35)}, 0 30px 60px -30px ${alpha(c.accent, 0.3)}`, fontFamily: brand.font.body, userSelect: "none" }}>
            {/* sidebar, as in AdminShell */}
            <Box sx={{ bgcolor: c.white, borderRight: `1px solid ${c.line}`, p: 1.5, minHeight: 500 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 0.5, mb: 2 }}>
                    <Box component="img" src="/logo.jpg" alt="" sx={{ width: 24, height: 24, borderRadius: "50%", boxShadow: `0 0 0 1px ${c.line}` }} />
                    <Box sx={{ lineHeight: 1.1 }}>
                        <Box sx={{ fontFamily: brand.font.display, fontWeight: 600, fontSize: 11, color: c.ink, whiteSpace: "nowrap" }}>Kiran Book Center</Box>
                        <Box sx={{ fontSize: 9, color: c.inkMuted }}>Admin · Tirupati</Box>
                    </Box>
                </Box>
                {NAV.map(([Icon, label, badge], i) => (
                    <Box key={label} sx={{ display: "flex", alignItems: "center", gap: 1, px: 1, py: 0.8, mb: 0.25, borderRadius: "8px", fontSize: 11, fontWeight: 600, color: i === 0 ? c.accentDark : c.inkSoft, bgcolor: i === 0 ? c.accentMist : "transparent" }}>
                        <Icon sx={{ fontSize: 14, color: i === 0 ? c.accent : c.inkMuted }} />
                        {label}
                        {badge && <Box sx={{ ml: "auto", minWidth: 16, height: 15, px: 0.5, borderRadius: 8, display: "grid", placeItems: "center", fontSize: 9, fontWeight: 800, bgcolor: label === "Requests" ? c.amberMist : c.accent, color: label === "Requests" ? c.amberDark : c.white }}>{badge}</Box>}
                    </Box>
                ))}
            </Box>

            <Box>
                {/* top bar */}
                <Box sx={{ height: 44, display: "flex", alignItems: "center", gap: 1, px: 2, bgcolor: alpha(c.white, 0.92), borderBottom: `1px solid ${c.line}` }}>
                    <Box sx={{ fontSize: 10.5, color: c.inkMuted }}>Overview / <Box component="span" sx={{ color: c.ink, fontWeight: 700 }}>Dashboard</Box></Box>
                    <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 0.75, width: 190, height: 26, px: 1, border: `1px solid ${c.line}`, borderRadius: "8px", bgcolor: CANVAS, fontSize: 10, color: c.inkMuted }}>
                        <SearchRoundedIcon sx={{ fontSize: 13 }} /> Search orders, products…
                        <Box component="span" sx={{ ml: "auto", fontSize: 8.5, fontWeight: 700, border: `1px solid ${c.line}`, borderRadius: "4px", px: 0.5, bgcolor: c.white }}>Ctrl K</Box>
                    </Box>
                    <Box sx={{ width: 24, height: 24, borderRadius: "50%", bgcolor: c.ink, color: c.white, display: "grid", placeItems: "center", fontSize: 10, fontWeight: 800 }}>K</Box>
                </Box>

                <Box sx={{ p: 2 }}>
                    <Box sx={{ fontSize: 10, color: c.inkMuted }}>Good morning</Box>
                    <Box sx={{ fontFamily: brand.font.display, fontSize: 17, fontWeight: 600, letterSpacing: "-0.02em", color: c.ink }}>Store overview</Box>
                    <Box sx={{ fontSize: 10.5, color: c.inkMuted, mb: 1.5 }}>2 new orders are waiting to be confirmed.</Box>

                    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 1 }}>
                        <MiniStat brand={brand} icon={CurrencyRupeeRoundedIcon} label="Sales today" value="₹18,420" note="▲ 12% vs last week" tone="action" />
                        <MiniStat brand={brand} icon={ShoppingBagOutlinedIcon} label="Orders" value="23" note="4 school orders" tone="ink" />
                        <MiniStat brand={brand} icon={LocalShippingOutlinedIcon} label="To pack" value="6" note="2 for pickup" tone="ink" />
                        <MiniStat brand={brand} icon={WarningAmberRoundedIcon} label="Low stock" value="4" note="Reorder soon" tone="warn" />
                    </Box>

                    <Box sx={{ mt: 1, display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: 1 }}>
                        <Box sx={{ p: 1.5, bgcolor: c.card, border: `1px solid ${c.line}`, borderRadius: `${brand.radius.md}px` }}>
                            <Box sx={{ fontSize: 11, fontWeight: 700, color: c.ink }}>Sales</Box>
                            <Box sx={{ fontSize: 9.5, color: c.inkMuted, mb: 1 }}>Last 14 days</Box>
                            <Box sx={{ display: "flex", alignItems: "flex-end", gap: "4px", height: 140 }}>
                                {BARS.map((h, i) => (
                                    <Box key={i} sx={{ flex: 1, height: `${h}%`, borderRadius: "3px 3px 1px 1px", bgcolor: i === BARS.length - 1 ? c.accent : alpha(c.accent, 0.16) }} />
                                ))}
                            </Box>
                        </Box>
                        <Box sx={{ p: 1.5, bgcolor: c.card, border: `1px solid ${c.line}`, borderRadius: `${brand.radius.md}px` }}>
                            <Box sx={{ fontSize: 11, fontWeight: 700, color: c.ink, mb: 0.75 }}>Recent orders</Box>
                            {orders.map(([no, who, amt, st]) => (
                                <Box key={no} sx={{ display: "grid", gridTemplateColumns: "40px 1fr auto 62px", alignItems: "center", gap: 1, py: 0.85, borderTop: `1px solid ${c.line}`, fontSize: 10.5 }}>
                                    <Box sx={{ color: c.inkMuted, fontFamily: brand.font.mono, fontSize: 9.5 }}>{no}</Box>
                                    <Box sx={{ color: c.ink, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{who}</Box>
                                    <Box sx={{ color: c.ink, fontWeight: 700 }}>{amt}</Box>
                                    {st}
                                </Box>
                            ))}
                        </Box>
                    </Box>
                </Box>
            </Box>
        </Box>
    );
}

/* ---------- Floating cards ---------- */

const EVENTS = [
    { icon: ShoppingBagOutlinedIcon, title: "New order #1042", sub: "₹1,240 · Cash on delivery · Tirupati" },
    { icon: SchoolOutlinedIcon, title: "Quote accepted", sub: "Sunrise Public School · 320 kits" },
    { icon: ReceiptLongOutlinedIcon, title: "KBC/26-27/0018", sub: "GST invoice issued · ₹1,240" },
];

function floatCard(brand) {
    return {
        position: "absolute",
        zIndex: 2,
        display: { xs: "none", md: "flex" },
        alignItems: "center",
        gap: 1.5,
        p: 1.5,
        pr: 2.5,
        borderRadius: `${brand.radius.md}px`,
        bgcolor: alpha(brand.color.white, 0.94),
        backdropFilter: "blur(10px)",
        border: `1px solid ${brand.color.line}`,
        boxShadow: brand.shadow.lift,
    };
}

// Cycles through EVENTS with a plain opacity transition (fade out, swap, fade in).
function LiveEvent({ brand }) {
    const c = brand.color;
    const [i, setI] = useState(0);
    const [shown, setShown] = useState(true);
    useEffect(() => {
        let swapTimer;
        const t = setInterval(() => {
            setShown(false);
            swapTimer = setTimeout(() => {
                setI((n) => (n + 1) % EVENTS.length);
                setShown(true);
            }, 280);
        }, 3600);
        return () => {
            clearInterval(t);
            clearTimeout(swapTimer);
        };
    }, []);
    const { icon: Icon, title, sub } = EVENTS[i];
    const fade = { opacity: shown ? 1 : 0, transition: "opacity 260ms ease, transform 260ms ease" };
    return (
        <Box sx={{ ...floatCard(brand), top: "14%", left: { md: "46%", lg: "43%" }, minWidth: 280, animation: `${rise} 700ms 900ms both, ${float} 6s ease-in-out 1.6s infinite`, ...noMotion, [SHORT]: { top: "9%" } }}>
            <Box sx={{ position: "relative", width: 36, height: 36, flexShrink: 0, borderRadius: "10px", display: "grid", placeItems: "center", bgcolor: c.accentMist, color: c.accent }}>
                <Box sx={{ display: "grid", ...fade }}>
                    <Icon sx={{ fontSize: 19 }} />
                </Box>
                <Box sx={{ position: "absolute", top: -3, right: -3, width: 10, height: 10, borderRadius: "50%", bgcolor: c.accent, border: `2px solid ${c.white}` }} />
            </Box>
            <Box sx={{ ...fade, transform: shown ? "none" : "translateY(4px)" }}>
                <Box sx={{ fontSize: 13.5, fontWeight: 700, color: c.ink }}>{title}</Box>
                <Box sx={{ fontSize: 11.5, color: c.inkMuted }}>{sub}</Box>
            </Box>
        </Box>
    );
}

/* ---------- The form ---------- */

function Field({ brand, id, label, end, below, ...input }) {
    const c = brand.color;
    return (
        <Box>
            <Typography component="label" htmlFor={id} sx={{ display: "block", fontSize: 13, fontWeight: 700, color: c.inkSoft, mb: 0.75 }}>
                {label}
            </Typography>
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    height: 48,
                    px: 1.75,
                    borderRadius: `${brand.radius.sm + 2}px`,
                    bgcolor: c.white,
                    border: `1px solid ${c.line}`,
                    boxShadow: "0 1px 2px rgba(14,17,22,0.04)",
                    transition: "border-color 160ms, box-shadow 160ms",
                    "&:hover": { borderColor: c.lineStrong },
                    "&:focus-within": { borderColor: c.accent, boxShadow: `0 0 0 4px ${alpha(c.accent, 0.12)}` },
                    [SHORT]: { height: 44 },
                }}
            >
                <InputBase
                    id={id}
                    fullWidth
                    {...input}
                    sx={{ fontSize: 15, color: c.ink, "& input::placeholder": { color: c.inkFaint, opacity: 1 }, "& input:-webkit-autofill": { WebkitBoxShadow: `0 0 0 100px ${c.white} inset`, WebkitTextFillColor: c.ink } }}
                />
                {end}
            </Box>
            {below}
        </Box>
    );
}

export default function SignIn() {
    const { brand } = useTheme();
    const c = brand.color;
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const remembered = readRemembered();
    const [form, setForm] = useState({ userName: remembered, password: "" });
    const [remember, setRemember] = useState(Boolean(remembered));
    const [show, setShow] = useState(false);
    const [caps, setCaps] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const rootRef = useRef(null);

    // Soft light that follows the pointer (written straight to CSS variables, no re-render).
    const onMove = (e) => {
        const el = rootRef.current;
        if (!el) return;
        el.style.setProperty("--mx", `${e.clientX}px`);
        el.style.setProperty("--my", `${e.clientY}px`);
    };

    if (getAdmin()) return <Navigate to={params.get("next") || "/dashboard"} replace />;

    const submit = async (e) => {
        e.preventDefault();
        if (!form.userName.trim() || !form.password) {
            setError("Enter your username and password.");
            return;
        }
        setError("");
        setBusy(true);
        try {
            await login(form);
            try {
                if (remember) localStorage.setItem(REMEMBER_KEY, form.userName.trim());
                else localStorage.removeItem(REMEMBER_KEY);
            } catch {
                // storage blocked: nothing to remember
            }
            navigate(params.get("next") || "/dashboard", { replace: true });
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    };

    const checkCaps = (e) => setCaps(Boolean(e.getModifierState && e.getModifierState("CapsLock")));
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

    return (
        <Box
            ref={rootRef}
            onMouseMove={onMove}
            sx={{ "--mx": "30%", "--my": "20%", position: "relative", height: "100dvh", minHeight: 540, overflow: "hidden", bgcolor: CANVAS, color: c.ink, "@media (max-height: 600px)": { minHeight: 0 } }}
        >
            {/* warm oxblood and gold light, pointer light and faint ledger lines */}
            <Box aria-hidden sx={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(800px 520px at 10% -12%, ${alpha(c.accent, 0.1)}, transparent 65%), radial-gradient(760px 560px at 95% 110%, ${alpha(c.gold, 0.18)}, transparent 70%)` }} />
            <Box aria-hidden sx={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(420px circle at var(--mx) var(--my), ${alpha(c.white, 0.85)}, transparent 70%)`, "@media (hover: none)": { display: "none" } }} />
            <Box
                aria-hidden
                sx={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    backgroundImage: `linear-gradient(${alpha(c.ink, 0.05)} 1px, transparent 1px)`,
                    backgroundSize: "100% 36px",
                    maskImage: "radial-gradient(ellipse 70% 65% at 30% 40%, #000 15%, transparent 75%)",
                    WebkitMaskImage: "radial-gradient(ellipse 70% 65% at 30% 40%, #000 15%, transparent 75%)",
                }}
            />

            {/* the admin, previewed (desktop only) */}
            <Box
                aria-hidden
                sx={{
                    display: { xs: "none", md: "block" },
                    position: "absolute",
                    top: "53%",
                    left: { md: "50%", lg: "47%" },
                    width: "min(980px, 64vw)",
                    transform: "translate(0, -50%) perspective(2200px) rotateY(-16deg) rotateX(7deg)",
                    transformOrigin: "left center",
                    animation: `${stageIn} 1100ms cubic-bezier(.2,.7,.2,1) 150ms both`,
                    ...noMotion,
                    maskImage: "linear-gradient(90deg, #000 55%, transparent 98%)",
                    WebkitMaskImage: "linear-gradient(90deg, #000 55%, transparent 98%)",
                    [SHORT]: { width: "min(860px, 58vw)" },
                }}
            >
                <AdminMiniature brand={brand} />
            </Box>

            <LiveEvent brand={brand} />
            <Box sx={{ ...floatCard(brand), display: { xs: "none", lg: "flex" }, bottom: "11%", left: "60%", animation: `${rise} 700ms 1150ms both, ${float} 7s ease-in-out 2s infinite`, ...noMotion, [SHORT]: { bottom: "6%" } }}>
                <Box sx={{ width: 36, height: 36, borderRadius: "10px", display: "grid", placeItems: "center", bgcolor: c.amberMist, color: c.amberDark, fontFamily: brand.font.display, fontWeight: 700, fontSize: 17 }}>4</Box>
                <Box>
                    <Box sx={{ fontSize: 13, fontWeight: 700, color: c.ink }}>Titles running low</Box>
                    <Box sx={{ fontSize: 11.5, color: c.inkMuted }}>Reorder before the school rush</Box>
                </Box>
            </Box>

            {/* sign-in column */}
            <Box
                sx={{
                    position: "relative",
                    zIndex: 3,
                    height: "100%",
                    width: { xs: "100%", md: "46%", lg: "42%" },
                    maxWidth: { md: 560 },
                    display: "grid",
                    gridTemplateRows: "auto 1fr auto",
                    px: { xs: 3, sm: 6, lg: 9 },
                    background: { md: `linear-gradient(90deg, ${CANVAS} 68%, ${alpha(CANVAS, 0)})` },
                }}
            >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, pt: { xs: 3, md: 4 }, ...enter(0), [SHORT]: { pt: 2.5 } }}>
                    <Box component="img" src="/logo.jpg" alt="" sx={{ width: 36, height: 36, borderRadius: "50%", boxShadow: `0 0 0 1px ${c.line}` }} />
                    <Box>
                        <Box sx={{ fontFamily: brand.font.display, fontWeight: 600, fontSize: 15, letterSpacing: "-0.01em", lineHeight: 1.2 }}>Kiran Book Center</Box>
                        <Box sx={{ fontSize: 12, color: c.inkMuted }}>Store admin</Box>
                    </Box>
                </Box>

                <Box sx={{ alignSelf: "center", width: "100%", maxWidth: 380 }}>
                    <Box sx={{ ...enter(100) }}>
                        <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, px: 1.25, height: 26, borderRadius: 99, bgcolor: c.accentMist, color: c.accentDark, fontSize: 12, fontWeight: 700, "@media (max-height: 640px)": { display: "none" } }}>
                            <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: c.accent }} />
                            {greeting}
                        </Box>
                        <Typography
                            component="h1"
                            sx={{ mt: 2, fontFamily: brand.font.display, fontWeight: 500, fontSize: { xs: 38, md: 48 }, lineHeight: 1.02, letterSpacing: "-0.03em", fontVariationSettings: "'opsz' 144", color: c.ink, [SHORT]: { fontSize: 38, mt: 1.25 } }}
                        >
                            Your store,
                            <br />
                            <Box component="em" sx={{ fontStyle: "italic", fontWeight: 400, color: c.accent }}>at a glance.</Box>
                        </Typography>
                        <Typography sx={{ mt: 1.5, fontSize: 15, lineHeight: 1.6, color: c.inkMuted, [SHORT]: { mt: 1, fontSize: 14 } }}>
                            Orders, stock, school quotes and GST invoices, all in one place.
                        </Typography>
                    </Box>

                    <Box component="form" onSubmit={submit} noValidate sx={{ mt: { xs: 3.5, md: 4.5 }, display: "grid", gap: 2, ...enter(200), [SHORT]: { mt: 2.5, gap: 1.5 } }}>
                        <Collapse in={Boolean(error)} unmountOnExit>
                            <Box role="alert" sx={{ display: "flex", alignItems: "center", gap: 1, px: 1.5, py: 1.1, borderRadius: `${brand.radius.sm}px`, bgcolor: c.dangerMist, border: `1px solid ${alpha(c.danger, 0.25)}`, color: c.danger, fontSize: 13.5 }}>
                                <ErrorOutlineRoundedIcon sx={{ fontSize: 18 }} />
                                {error}
                            </Box>
                        </Collapse>

                        <Field
                            brand={brand}
                            id="admin-user"
                            label="Username"
                            placeholder="Enter your username"
                            autoComplete="username"
                            autoFocus={!remembered}
                            value={form.userName}
                            onChange={(e) => setForm({ ...form, userName: e.target.value })}
                        />
                        <Field
                            brand={brand}
                            id="admin-pass"
                            label="Password"
                            placeholder="Enter your password"
                            type={show ? "text" : "password"}
                            autoComplete="current-password"
                            autoFocus={Boolean(remembered)}
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            onKeyDown={checkCaps}
                            onKeyUp={checkCaps}
                            onBlur={() => setCaps(false)}
                            end={
                                <IconButton size="small" edge="end" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} sx={{ color: c.inkFaint, "&:hover": { color: c.ink } }}>
                                    {show ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
                                </IconButton>
                            }
                            below={
                                <Collapse in={caps}>
                                    <Box sx={{ mt: 0.75, display: "flex", alignItems: "center", gap: 0.5, fontSize: 12.5, fontWeight: 700, color: c.amber }}>
                                        <KeyboardCapslockRoundedIcon sx={{ fontSize: 16 }} />
                                        Caps Lock is on
                                    </Box>
                                </Collapse>
                            }
                        />

                        <FormControlLabel
                            sx={{ ml: -1, mt: -0.5, "& .MuiFormControlLabel-label": { fontSize: 13.5, color: c.inkSoft } }}
                            control={<Checkbox size="small" checked={remember} onChange={(e) => setRemember(e.target.checked)} />}
                            label="Remember my username"
                        />

                        <Button
                            type="submit"
                            variant="contained"
                            disabled={busy}
                            disableElevation
                            endIcon={busy ? null : <ArrowForwardRoundedIcon sx={{ transition: "transform 180ms" }} />}
                            sx={{
                                height: 50,
                                borderRadius: `${brand.radius.sm + 2}px`,
                                fontSize: 15,
                                fontWeight: 700,
                                color: c.white,
                                bgcolor: c.ink,
                                boxShadow: `0 12px 26px -12px ${alpha(c.ink, 0.6)}`,
                                transition: "background-color 200ms, box-shadow 200ms",
                                "&:hover": { bgcolor: c.accent, boxShadow: `0 12px 28px -10px ${alpha(c.accent, 0.55)}`, "& .MuiButton-endIcon svg": { transform: "translateX(3px)" } },
                                "&.Mui-disabled": { bgcolor: c.ink, color: c.white, opacity: 0.85 },
                                [SHORT]: { height: 46 },
                            }}
                        >
                            {busy ? <CircularProgress size={20} sx={{ color: c.white }} /> : "Sign in"}
                        </Button>
                    </Box>
                </Box>

                <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.75, pb: { xs: 3, md: 4 }, fontSize: 12.5, color: c.inkMuted, ...enter(300), [SHORT]: { pb: 2.5 } }}>
                    <LockRoundedIcon sx={{ fontSize: 14 }} />
                    Owner access only
                    <Box component="span" sx={{ mx: 0.5 }}>·</Box>
                    <Link href="http://localhost:5173" target="_blank" rel="noopener" underline="hover" sx={{ fontSize: 12.5, color: c.inkSoft }}>
                        View store ↗
                    </Link>
                </Box>
            </Box>
        </Box>
    );
}
