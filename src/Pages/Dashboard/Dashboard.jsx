import { useEffect, useState } from "react";
import { Box, Button, Skeleton, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CurrencyRupeeRoundedIcon from "@mui/icons-material/CurrencyRupeeRounded";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import QueryStatsRoundedIcon from "@mui/icons-material/QueryStatsRounded";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import { Link as RouterLink, useNavigate } from "react-router-dom";

import BookCover from "../../components/BookCover/BookCover";
import { DataTable, EmptyState, PageHeader, Panel, PayTag, StatTile, StatusStamp } from "../../components/Kit/Kit";
import { SalesBars } from "../../components/Kit/Charts";
import { getDashboard } from "../../services/admin";
import { useActivityRefresh } from "../../components/Shell/Activity";
import { rupees } from "../../configurations/format";
import { ORDER_STATUS_LABEL, REQUEST_STATUS_LABEL, formatDate } from "../../configurations/shopRules";

const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};
const pct = (now, before) => (before ? ((now - before) / before) * 100 : null);

const PIPELINE = [
    ["PLACED", "To confirm"],
    ["CONFIRMED", "Confirmed"],
    ["PACKED", "Packed"],
    ["READY_FOR_PICKUP", "Ready for pickup"],
    ["SHIPPED", "On the way"],
];

export default function Dashboard() {
    const { brand } = useTheme();
    const navigate = useNavigate();
    const [d, setD] = useState(null);
    useActivityRefresh(() => getDashboard().then(setD).catch(() => null)); // live: new orders, requests, payments

    useEffect(() => {
        let live = true;
        getDashboard().then((x) => live && setD(x));
        return () => {
            live = false;
        };
    }, []);

    if (!d) {
        return (
            <Box sx={{ display: "grid", gap: 2 }}>
                <Skeleton variant="rounded" height={64} />
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", lg: "repeat(4, 1fr)" }, gap: 2 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={128} />)}</Box>
                <Skeleton variant="rounded" height={320} />
            </Box>
        );
    }

    const fortnight = d.days.reduce((n, x) => n + x.total, 0);
    const pipelineTotal = PIPELINE.reduce((n, [k]) => n + (d.pipeline[k] || 0), 0);
    const maxStage = Math.max(1, ...PIPELINE.map(([k]) => d.pipeline[k] || 0));

    return (
        <>
            <PageHeader
                kicker={`${greeting()} · ${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}`}
                title="Store overview"
                subtitle={d.toConfirm ? `${d.toConfirm} new ${d.toConfirm === 1 ? "order is" : "orders are"} waiting to be confirmed.` : "No orders are waiting. Nicely done."}
                actions={
                    <>
                        <Button component={RouterLink} to="/reports" variant="outlined" startIcon={<InsightsOutlinedIcon />}>Reports</Button>
                        <Button component={RouterLink} to="/products/new" variant="contained" startIcon={<AddRoundedIcon />}>Add product</Button>
                    </>
                }
            />

            {/* KPI row */}
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "repeat(4, minmax(0, 1fr))" }, gap: 2, mb: 2.5 }}>
                <StatTile label="Sales this month" value={rupees(d.salesThisMonth)} icon={CurrencyRupeeRoundedIcon} tone="action" delta={pct(d.salesThisMonth, d.salesLastMonthToDate)} note="vs same days last month" spark={d.days.map((x) => x.total)} onClick={() => navigate("/reports")} />
                <StatTile label="Orders this month" value={d.ordersThisMonth} icon={ShoppingBagOutlinedIcon} tone="ink" delta={pct(d.ordersThisMonth, d.ordersLastMonthToDate)} note={`${d.todayOrders} today`} spark={d.days.map((x) => x.orders)} onClick={() => navigate("/orders")} />
                <StatTile label="Average order" value={rupees(d.avgOrderThisMonth)} icon={QueryStatsRoundedIcon} tone="ink" delta={pct(d.avgOrderThisMonth, d.avgOrderLastMonth)} note="per order, quotes included" />
                <StatTile label="Payments due" value={rupees(d.pendingAmount)} icon={AccountBalanceWalletOutlinedIcon} tone={d.pendingAmount ? "warn" : "good"} note={d.paymentClaims ? `${d.paymentClaims} ${d.paymentClaims === 1 ? "customer says" : "customers say"} paid: check and record` : `${d.paymentsPending} UPI orders and quotes`} onClick={() => navigate(d.paymentClaims > (d.orderPaymentClaims || 0) ? "/requests?status=QUOTED" : "/orders?payment=PENDING")} />
            </Box>

            {/* chart + pipeline */}
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 2fr) minmax(0, 1fr)" }, gap: 2, mb: 2.5 }}>
                <Panel title="Sales, last 14 days" subtitle={`${rupees(fortnight)} from ${d.days.reduce((n, x) => n + x.orders, 0)} orders and paid quotes`} action={<Button size="small" component={RouterLink} to="/reports" endIcon={<ChevronRightRoundedIcon />} sx={{ color: brand.color.inkSoft }}>Full report</Button>}>
                    <SalesBars data={d.days} />
                </Panel>
                <Panel title="Order pipeline" subtitle={`${pipelineTotal} open ${pipelineTotal === 1 ? "order" : "orders"}`} action={<Button size="small" component={RouterLink} to="/orders?status=OPEN" endIcon={<ChevronRightRoundedIcon />} sx={{ color: brand.color.inkSoft }}>Open orders</Button>}>
                    <Box sx={{ display: "grid", gap: 1.75 }}>
                        {PIPELINE.map(([key, label]) => {
                            const n = d.pipeline[key] || 0;
                            return (
                                <Box key={key} component={RouterLink} to={`/orders?status=${key}`} sx={{ textDecoration: "none", color: brand.color.ink, "&:hover .bar": { bgcolor: brand.color.accentDark } }}>
                                    <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, mb: 0.6 }}>
                                        <Box component="span" sx={{ fontWeight: 600 }}>{label}</Box>
                                        <Box component="span" sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{n}</Box>
                                    </Box>
                                    <Box sx={{ height: 8, borderRadius: 4, bgcolor: brand.color.surface }}>
                                        <Box className="bar" sx={{ height: "100%", width: `${n ? Math.max(6, (n / maxStage) * 100) : 0}%`, borderRadius: 4, bgcolor: key === "PLACED" ? brand.color.warn : brand.color.accent, transition: `background-color ${brand.motion.fast}` }} />
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                </Panel>
            </Box>

            {/* attention · top sellers · low stock */}
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.25fr) minmax(0, 1fr) minmax(0, 1fr)" }, gap: 2, mb: 2.5, alignItems: "start" }}>
                <Panel title="Needs your attention" subtitle={`${d.attention.length} open`} pad={false}>
                    {!d.attention.length ? (
                        <EmptyState icon={CheckCircleOutlineRoundedIcon} title="All caught up" body="New orders, quotes to send and payments to record will show here." />
                    ) : (
                        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
                            {d.attention.slice(0, 6).map((a) => (
                                <Box component="li" key={`${a.kind}-${a.id}-${a.text}`}>
                                    <Box component={RouterLink} to={a.kind === "order" ? `/orders/${a.id}` : `/requests/${a.id}`} sx={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: 1.5, px: 2.5, py: 1.4, borderBottom: `1px solid ${brand.color.line}`, textDecoration: "none", color: brand.color.ink, "&:hover": { bgcolor: brand.color.surface } }}>
                                        <Box sx={{ width: 34, height: 34, borderRadius: "10px", display: "grid", placeItems: "center", bgcolor: a.text.includes("payment") ? brand.color.amberMist : brand.color.accentMist, color: a.text.includes("payment") ? brand.color.amberDark : brand.color.accent }}>
                                            {a.kind === "order" ? <ShoppingBagOutlinedIcon sx={{ fontSize: 18 }} /> : <QueryStatsRoundedIcon sx={{ fontSize: 18 }} />}
                                        </Box>
                                        <Box sx={{ minWidth: 0 }}>
                                            <Typography sx={{ fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.text}</Typography>
                                            <Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>{a.no} · {formatDate(a.on, true)}</Typography>
                                        </Box>
                                        <Box sx={{ textAlign: "right" }}>
                                            {a.amount != null && <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{rupees(a.amount)}</Typography>}
                                            <Typography sx={{ fontSize: 12, fontWeight: 700, color: brand.color.accent }}>Open</Typography>
                                        </Box>
                                    </Box>
                                </Box>
                            ))}
                        </Box>
                    )}
                </Panel>

                <Panel title="Top sellers" subtitle="This month" pad={false}>
                    {!d.topProducts.length ? (
                        <EmptyState icon={ShoppingBagOutlinedIcon} title="No sales yet this month" />
                    ) : (
                        <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
                            {d.topProducts.map((p, i) => (
                                <Box component="li" key={p.ProductId} sx={{ display: "grid", gridTemplateColumns: "20px 30px 1fr auto", gap: 1.25, alignItems: "center", px: 2.5, py: 1.2, borderBottom: `1px solid ${brand.color.line}` }}>
                                    <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: brand.color.inkFaint }}>{i + 1}</Typography>
                                    <BookCover product={p} mini />
                                    <Box sx={{ minWidth: 0 }}>
                                        <Box {...(p.IsDeleted ? {} : { component: RouterLink, to: `/products/${p.ProductId}` })} sx={{ display: "block", fontSize: 13.5, fontWeight: 600, color: brand.color.ink, textDecoration: "none", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", "&:hover": { color: brand.color.accent } }}>{p.Title}</Box>
                                        <Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>{p.qty} sold</Typography>
                                    </Box>
                                    <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{rupees(p.total)}</Typography>
                                </Box>
                            ))}
                        </Box>
                    )}
                </Panel>

                <Panel title="Running low" subtitle={`${d.lowStock.length} ${d.lowStock.length === 1 ? "item" : "items"} at or below alert level`} action={<Button size="small" component={RouterLink} to="/stock?filter=low" sx={{ color: brand.color.inkSoft }}>Stock</Button>} pad={false}>
                    {!d.lowStock.length ? (
                        <EmptyState icon={CheckCircleOutlineRoundedIcon} title="Everything is well stocked" />
                    ) : (
                        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
                            {d.lowStock.slice(0, 6).map((p) => {
                                const ratio = Math.min(1, p.StockQty / Math.max(1, p.LowStockAt));
                                return (
                                    <Box component="li" key={p.ProductId} sx={{ px: 2.5, py: 1.3, borderBottom: `1px solid ${brand.color.line}` }}>
                                        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1.5, fontSize: 13.5, mb: 0.75 }}>
                                            <Box component={RouterLink} to={`/products/${p.ProductId}`} sx={{ fontWeight: 600, color: brand.color.ink, textDecoration: "none", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", "&:hover": { color: brand.color.accent } }}>{p.Title}</Box>
                                            <Box component="span" sx={{ fontWeight: 800, whiteSpace: "nowrap", color: p.StockQty ? brand.color.warn : brand.color.danger }}>{p.StockQty ? `${p.StockQty} left` : "Out"}</Box>
                                        </Box>
                                        <Box sx={{ height: 6, borderRadius: 3, bgcolor: brand.color.surface }}>
                                            <Box sx={{ height: "100%", width: `${Math.max(4, ratio * 100)}%`, borderRadius: 3, bgcolor: p.StockQty ? brand.color.warn : brand.color.danger }} />
                                        </Box>
                                    </Box>
                                );
                            })}
                        </Box>
                    )}
                </Panel>
            </Box>

            <Panel title="Latest sales" subtitle="Shop orders and paid quotes, most recent first" action={<Button size="small" component={RouterLink} to="/orders" endIcon={<ChevronRightRoundedIcon />} sx={{ color: brand.color.inkSoft }}>All orders</Button>} pad={false}>
                <DataTable
                    rows={d.recentSales}
                    onRow={(o) => navigate(o.Kind === "request" ? `/requests/${o.Id}` : `/orders/${o.Id}`)}
                    columns={[
                        { key: "no", label: "Order", render: (o) => <Box sx={{ fontFamily: brand.font.mono, fontSize: 13, fontWeight: 500 }}>{o.No}</Box> },
                        { key: "k", label: "From", render: (o) => <Box component="span" sx={{ px: 1, py: 0.25, borderRadius: 999, fontSize: 11, fontWeight: 800, letterSpacing: "0.04em", bgcolor: o.Kind === "request" ? brand.color.amberMist : brand.color.surface, color: o.Kind === "request" ? brand.color.amberDark : brand.color.inkSoft }}>{o.Kind === "request" ? "QUOTE" : "SHOP"}</Box> },
                        { key: "c", label: "Customer", render: (o) => <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}><Box sx={{ width: 28, height: 28, borderRadius: "50%", bgcolor: brand.color.surface, display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800, color: brand.color.inkSoft }}>{o.CustomerName?.charAt(0)}</Box>{o.CustomerName}</Box> },
                        { key: "d", label: "Date", render: (o) => <Box sx={{ color: brand.color.inkMuted }}>{formatDate(o.OnDate, true)}</Box> },
                        { key: "s", label: "Status", render: (o) => <StatusStamp status={o.Status} label={(o.Kind === "request" ? REQUEST_STATUS_LABEL : ORDER_STATUS_LABEL)[o.Status]} /> },
                        { key: "p", label: "Payment", render: (o) => <PayTag status={o.PaymentStatus} /> },
                        { key: "t", label: "Total", align: "right", render: (o) => <strong>{rupees(o.Total)}</strong> },
                    ]}
                />
            </Panel>
        </>
    );
}
