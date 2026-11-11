import { useEffect, useMemo, useState } from "react";
import { Box, Button, Skeleton, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";

import { DataTable, PageHeader, Panel, StatTile } from "../../components/Kit/Kit";
import { getReport } from "../../services/admin";
import { rupees } from "../../configurations/format";
import { PAYMENT_LABEL } from "../../configurations/shopRules";

const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const RANGES = {
    month: () => { const n = new Date(); return [iso(new Date(n.getFullYear(), n.getMonth(), 1)), iso(n)]; },
    last: () => { const n = new Date(); return [iso(new Date(n.getFullYear(), n.getMonth() - 1, 1)), iso(new Date(n.getFullYear(), n.getMonth(), 0))]; },
    d60: () => { const n = new Date(); return [iso(new Date(Date.now() - 59 * 86400000)), iso(n)]; },
    fy: () => { const n = new Date(); const y = n.getMonth() >= 3 ? n.getFullYear() : n.getFullYear() - 1; return [iso(new Date(y, 3, 1)), iso(n)]; },
};

// CSV download (opens in Excel). Values are quoted so commas in titles stay in one cell.
const downloadCsv = (name, header, rows) => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    a.click();
    URL.revokeObjectURL(url);
};

/* Daily sales: one series, so one colour and no legend. Thin bars, rounded tops, hover tooltip. */
function SalesChart({ days }) {
    const { brand } = useTheme();
    const [hover, setHover] = useState(null);
    const W = 760, H = 220, padL = 52, padB = 26, padT = 12;
    const max = Math.max(100, ...days.map((d) => d.total));
    const step = Math.pow(10, Math.floor(Math.log10(max)));
    const top = Math.ceil(max / step) * step;
    const ticks = [0, top / 2, top];
    const bw = (W - padL) / days.length;
    const barW = Math.max(2, Math.min(18, bw - 2));
    const y = (v) => padT + (H - padT - padB) * (1 - v / top);
    const labelEvery = Math.ceil(days.length / 8);

    return (
        <Box sx={{ position: "relative" }}>
            <Box component="svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sales per day" sx={{ width: "100%", height: "auto", display: "block" }} onMouseLeave={() => setHover(null)}>
                {ticks.map((t) => (
                    <g key={t}>
                        <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke={brand.color.line} strokeWidth="1" />
                        <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill={brand.color.inkMuted} fontFamily={brand.font.body}>{t >= 1000 ? `₹${(t / 1000).toLocaleString("en-IN")}k` : `₹${t}`}</text>
                    </g>
                ))}
                {days.map((d, i) => {
                    const x = padL + i * bw + (bw - barW) / 2;
                    const h = Math.max(0, H - padB - y(d.total));
                    return (
                        <g key={d.date} onMouseEnter={() => setHover(i)}>
                            <rect x={padL + i * bw} y={padT} width={bw} height={H - padT - padB} fill="transparent" />
                            {d.total > 0 && <path d={`M${x},${H - padB} v${-Math.max(h - 3, 0)} q0,-3 3,-3 h${barW - 6} q3,0 3,3 v${Math.max(h - 3, 0)} z`} fill={hover === i ? brand.color.ink : brand.color.steel} />}
                            {i % labelEvery === 0 && <text x={padL + i * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="10.5" fill={brand.color.inkMuted} fontFamily={brand.font.body}>{new Date(`${d.date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</text>}
                        </g>
                    );
                })}
                <line x1={padL} x2={W} y1={H - padB} y2={H - padB} stroke={brand.color.lineStrong} strokeWidth="1" />
            </Box>
            {hover != null && (
                <Box sx={{ position: "absolute", top: 0, left: `${((padL + hover * bw + bw / 2) / W) * 100}%`, transform: "translateX(-50%)", pointerEvents: "none", bgcolor: brand.color.ink, color: brand.color.bg, px: 1.25, py: 0.75, borderRadius: `${brand.radius.xs}px`, fontSize: 12, whiteSpace: "nowrap", boxShadow: brand.shadow.card }}>
                    <Box sx={{ opacity: 0.7 }}>{new Date(`${days[hover].date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</Box>
                    <strong>{rupees(days[hover].total)}</strong> · {days[hover].orders} {days[hover].orders === 1 ? "order" : "orders"}
                </Box>
            )}
        </Box>
    );
}

// Share bars (single colour), used for categories and payment methods.
function ShareRows({ rows, label, value, sub }) {
    const { brand } = useTheme();
    const max = Math.max(1, ...rows.map(value));
    return (
        <Box sx={{ display: "grid", gap: 1.25 }}>
            {rows.map((r) => (
                <Box key={label(r)}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, mb: 0.4 }}>
                        <span>{label(r)} <Box component="span" sx={{ color: brand.color.inkMuted, fontSize: 12 }}>{sub(r)}</Box></span>
                        <strong>{rupees(value(r))}</strong>
                    </Box>
                    <Box sx={{ height: 6, borderRadius: 3, bgcolor: brand.color.surface }}>
                        <Box sx={{ height: "100%", width: `${(value(r) / max) * 100}%`, borderRadius: 3, bgcolor: brand.color.steel }} />
                    </Box>
                </Box>
            ))}
            {!rows.length && <Typography variant="body2" sx={{ color: brand.color.inkMuted }}>No sales in this period.</Typography>}
        </Box>
    );
}

export default function Reports() {
    const { brand } = useTheme();
    const [range, setRange] = useState("month");
    const [[from, to], setDates] = useState(RANGES.month());
    const [data, setData] = useState(null);

    useEffect(() => {
        if (!from || !to || from > to) return undefined;
        let live = true;
        setData(null);
        getReport({ from, to }).then((d) => live && setData(d));
        return () => {
            live = false;
        };
    }, [from, to]);

    const pick = (_, v) => {
        if (!v) return;
        setRange(v);
        if (v !== "custom") setDates(RANGES[v]());
    };

    const gstTotals = useMemo(() => (data ? data.gst.reduce((t, g) => ({ taxable: t.taxable + g.taxable, cgst: t.cgst + g.cgst, sgst: t.sgst + g.sgst, igst: t.igst + g.igst, total: t.total + g.total }), { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 }) : null), [data]);

    return (
        <>
            <PageHeader title="Reports" subtitle="Sales are counted from orders placed (cancelled excluded). GST figures come from issued invoices." />
            {/* filters: one row above the charts */}
            <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center", mb: 2.5 }}>
                <ToggleButtonGroup exclusive size="small" value={range} onChange={pick} sx={{ flexWrap: "wrap", bgcolor: brand.color.card }}>
                    <ToggleButton value="month" sx={{ textTransform: "none", px: 1.75 }}>This month</ToggleButton>
                    <ToggleButton value="last" sx={{ textTransform: "none", px: 1.75 }}>Last month</ToggleButton>
                    <ToggleButton value="d60" sx={{ textTransform: "none", px: 1.75 }}>Last 60 days</ToggleButton>
                    <ToggleButton value="fy" sx={{ textTransform: "none", px: 1.75 }}>This financial year</ToggleButton>
                    <ToggleButton value="custom" sx={{ textTransform: "none", px: 1.75 }}>Custom</ToggleButton>
                </ToggleButtonGroup>
                {range === "custom" && (
                    <>
                        <TextField size="small" type="date" label="From" value={from} onChange={(e) => setDates([e.target.value, to])} slotProps={{ inputLabel: { shrink: true } }} />
                        <TextField size="small" type="date" label="To" value={to} onChange={(e) => setDates([from, e.target.value])} slotProps={{ inputLabel: { shrink: true } }} error={from > to} helperText={from > to ? "From is after To" : undefined} />
                    </>
                )}
            </Box>

            {!data ? (
                <Skeleton variant="rounded" height={420} />
            ) : (
                <>
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(5, 1fr)" }, gap: 1.5, mb: 2.5 }}>
                        <StatTile label="Sales" value={rupees(data.sales)} tone="good" />
                        <StatTile label="Orders" value={data.orderCount} />
                        <StatTile label="Average order" value={rupees(data.avgOrder)} />
                        <StatTile label="Items sold" value={data.itemsSold} />
                        <StatTile label="Discount given" value={rupees(data.savingsGiven)} note="Below MRP" />
                    </Box>

                    <Panel
                        title="Sales per day"
                        action={<Button size="small" startIcon={<DownloadRoundedIcon />} onClick={() => downloadCsv(`sales-${from}-to-${to}.csv`, ["Date", "Orders", "Sales (₹)"], data.days.map((d) => [d.date, d.orders, d.total]))} sx={{ color: brand.color.steel }}>CSV</Button>}
                        sx={{ mb: 2.5 }}
                    >
                        <SalesChart days={data.days} />
                    </Panel>

                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 2.5, mb: 2.5, alignItems: "start" }}>
                        <Panel title="By category">
                            <ShareRows rows={data.categories} label={(r) => r.name} value={(r) => r.total} sub={(r) => `${r.qty} items`} />
                        </Panel>
                        <Panel title="By payment method">
                            <ShareRows rows={data.payments} label={(r) => PAYMENT_LABEL[r.method]} value={(r) => r.total} sub={(r) => `${r.count} orders`} />
                        </Panel>
                    </Box>

                    <Panel title="Best sellers" pad={false} action={<Button size="small" startIcon={<DownloadRoundedIcon />} onClick={() => downloadCsv(`best-sellers-${from}-to-${to}.csv`, ["Item", "Qty", "Sales (₹)"], data.topProducts.map((p) => [p.title, p.qty, p.total]))} sx={{ color: brand.color.steel }}>CSV</Button>} sx={{ mb: 2.5 }}>
                        <DataTable dense rows={data.topProducts} empty="No sales in this period." columns={[{ key: "t", label: "Item", render: (p) => p.title }, { key: "q", label: "Qty", align: "right", render: (p) => p.qty }, { key: "s", label: "Sales", align: "right", render: (p) => <strong>{rupees(p.total)}</strong> }]} />
                    </Panel>

                    <Panel
                        title={`GST summary · ${data.invoiceCount} invoices`}
                        pad={false}
                        action={<Button size="small" startIcon={<DownloadRoundedIcon />} onClick={() => downloadCsv(`gst-summary-${from}-to-${to}.csv`, ["GST rate %", "Taxable value", "CGST", "SGST", "IGST", "Invoice value"], [...data.gst.map((g) => [g.rate, g.taxable, g.cgst, g.sgst, g.igst, g.total]), ["Total", gstTotals.taxable, gstTotals.cgst, gstTotals.sgst, gstTotals.igst, gstTotals.total]])} sx={{ color: brand.color.steel }}>CSV for accountant</Button>}
                    >
                        <DataTable
                            dense
                            rows={[...data.gst, ...(data.gst.length ? [{ rate: "Total", ...gstTotals, isTotal: true }] : [])]}
                            empty="No invoices issued in this period."
                            columns={[
                                { key: "r", label: "Rate", render: (g) => (g.isTotal ? <strong>Total</strong> : `${g.rate}%`) },
                                { key: "t", label: "Taxable value", align: "right", render: (g) => rupees(g.taxable) },
                                { key: "c", label: "CGST", align: "right", render: (g) => rupees(g.cgst) },
                                { key: "s", label: "SGST", align: "right", render: (g) => rupees(g.sgst) },
                                { key: "i", label: "IGST", align: "right", render: (g) => rupees(g.igst) },
                                { key: "v", label: "Invoice value", align: "right", render: (g) => <strong>{rupees(g.total)}</strong> },
                            ]}
                        />
                        <Typography variant="caption" sx={{ display: "block", p: 1.5, color: brand.color.inkMuted }}>Delivery charges are not included in the GST lines above. Check how to treat them with your accountant.</Typography>
                    </Panel>
                </>
            )}
        </>
    );
}
