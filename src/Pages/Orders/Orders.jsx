import { useEffect, useMemo, useState } from "react";
import { Alert, Box, Button, InputAdornment, Link, Skeleton, TextField, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from "react-router-dom";

import BookCover from "../../components/BookCover/BookCover";
import { NetBadge } from "../../components/PriceTag/PriceTag";
import { DataTable, FilterBar, PageHeader, Panel, PayTag, SelectFilter, StatusStamp, StatusTabs, useToast } from "../../components/Kit/Kit";
import { ActivityLog, Field, PaymentDialog, ReasonDialog, ShipDialog, StepStrip } from "../../components/Kit/Flows";
import { ADMIN_CAN_CANCEL, ORDER_NEXT, advanceOrder, cancelOrder, generateOrderInvoice, getOrder, listOrders, recordOrderPayment, recordOrderRefund } from "../../services/admin";
import { useActivityRefresh } from "../../components/Shell/Activity";
import { rupees, whatsappLink } from "../../configurations/format";
import { ORDER_STATUS_LABEL, ORDER_STEPS, PAYMENT_LABEL, formatDate } from "../../configurations/shopRules";

export function OrdersList() {
    const { brand } = useTheme();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const [rows, setRows] = useState(null);
    const [q, setQ] = useState(params.get("q") || "");
    const filters = useMemo(() => ({ q: params.get("q") || "", status: params.get("status") || "", payment: params.get("payment") || "", from: params.get("from") || "", to: params.get("to") || "" }), [params]);
    const set = (k, v) => {
        const next = new URLSearchParams(params);
        if (v) next.set(k, v);
        else next.delete(k);
        setParams(next, { replace: true });
    };
    useEffect(() => {
        const t = setTimeout(() => set("q", q.trim()), 250);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q]);
    // Load everything except the status, so each tab can show its count; the tab then filters locally.
    useEffect(() => {
        let live = true;
        listOrders({ ...filters, status: "" }).then((r) => live && setRows(r));
        return () => {
            live = false;
        };
    }, [filters]);
    useActivityRefresh(() => listOrders({ ...filters, status: "" }).then(setRows).catch(() => null)); // live: new orders and changes

    const done = ["DELIVERED", "PICKED_UP", "CANCELLED"];
    const count = (fn) => (rows ? rows.filter(fn).length : null);
    const tabs = [
        { value: "", label: "All", count: count(() => true) },
        { value: "OPEN", label: "Open", count: count((o) => !done.includes(o.Status)) },
        { value: "PLACED", label: "To confirm", count: count((o) => o.Status === "PLACED") },
        { value: "CONFIRMED", label: "To pack", count: count((o) => o.Status === "CONFIRMED") },
        { value: "PACKED", label: "To ship", count: count((o) => o.Status === "PACKED") },
        { value: "SHIPPED", label: "Shipped", count: count((o) => o.Status === "SHIPPED") },
        { value: "READY_FOR_PICKUP", label: "Ready for pickup", count: count((o) => o.Status === "READY_FOR_PICKUP") },
        { value: "COMPLETED", label: "Completed", count: count((o) => o.Status === "DELIVERED" || o.Status === "PICKED_UP") },
        { value: "CANCELLED", label: "Cancelled", count: count((o) => o.Status === "CANCELLED") },
    ];
    const shown = (rows || []).filter((o) =>
        !filters.status ? true : filters.status === "OPEN" ? !done.includes(o.Status) : filters.status === "COMPLETED" ? o.Status === "DELIVERED" || o.Status === "PICKED_UP" : o.Status === filters.status
    );
    const total = shown.filter((o) => o.Status !== "CANCELLED").reduce((n, o) => n + o.GrandTotal, 0);

    return (
        <>
            <PageHeader title="Orders" subtitle={rows ? `${shown.length} ${shown.length === 1 ? "order" : "orders"} · ${rupees(total)} excluding cancelled` : " "} />
            <Panel pad={false}>
                <StatusTabs tabs={tabs} value={filters.status} onChange={(v) => set("status", v)} />
                <FilterBar inCard>
                    <TextField size="small" placeholder="Search order no., name or mobile" value={q} onChange={(e) => setQ(e.target.value)} sx={{ width: { xs: "100%", sm: 300 } }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> } }} />
                    <SelectFilter label="Payment" value={filters.payment} onChange={(v) => set("payment", v)} options={[["", "Any payment"], ["PENDING", "Unpaid"], ["PAID", "Paid"]]} width={150} />
                    <TextField size="small" type="date" label="From" value={filters.from} onChange={(e) => set("from", e.target.value)} slotProps={{ inputLabel: { shrink: true } }} sx={{ width: 160 }} />
                    <TextField size="small" type="date" label="To" value={filters.to} onChange={(e) => set("to", e.target.value)} slotProps={{ inputLabel: { shrink: true } }} sx={{ width: 160 }} />
                </FilterBar>
                <DataTable
                    loading={!rows}
                    rows={shown}
                    onRow={(o) => navigate(`/orders/${o.OrderId}`)}
                    empty="No orders match these filters."
                    columns={[
                        { key: "no", label: "Order", render: (o) => <Box sx={{ fontFamily: brand.font.mono, fontSize: 13 }}>{o.OrderNo}</Box> },
                        { key: "d", label: "Placed", render: (o) => <Box sx={{ whiteSpace: "nowrap" }}>{formatDate(o.PlacedOn, true)}</Box> },
                        { key: "c", label: "Customer", render: (o) => <Box>{o.CustomerName}<Box sx={{ fontSize: 12, color: brand.color.inkMuted }}>+91 {o.CustomerMobile}</Box></Box> },
                        { key: "f", label: "How", render: (o) => <Box sx={{ fontSize: 13 }}>{o.FulfilmentType === "PICKUP" ? "Pickup" : o.ZoneName}<Box sx={{ fontSize: 12, color: brand.color.inkMuted }}>{PAYMENT_LABEL[o.PaymentMethod]}</Box></Box> },
                        { key: "s", label: "Status", render: (o) => <StatusStamp status={o.Status} label={ORDER_STATUS_LABEL[o.Status]} /> },
                        { key: "p", label: "Payment", render: (o) => <Box><PayTag status={o.PaymentStatus} />{o.PaymentStatus === "PENDING" && o.PaymentSentOn && o.Status !== "CANCELLED" && <Box sx={{ fontSize: 12, color: brand.color.inkMuted, whiteSpace: "nowrap" }}>Customer says paid</Box>}</Box> },
                        { key: "t", label: "Total", align: "right", render: (o) => <strong style={{ textDecoration: o.Status === "CANCELLED" ? "line-through" : "none" }}>{rupees(o.GrandTotal)}</strong> },
                    ]}
                />
            </Panel>
        </>
    );
}

const NEXT_LABEL = { CONFIRMED: "Confirm order", PACKED: "Mark packed", SHIPPED: "Mark shipped…", DELIVERED: "Mark delivered", READY_FOR_PICKUP: "Ready for pickup", PICKED_UP: "Mark as collected" };

export function OrderDetail() {
    const { brand } = useTheme();
    const { orderId } = useParams();
    const toast = useToast();
    const [o, setO] = useState(null);
    const [error, setError] = useState("");
    const [dialog, setDialog] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        getOrder(orderId).then(setO).catch((e) => setError(e.message));
    }, [orderId]);
    useActivityRefresh(() => getOrder(orderId).then(setO).catch(() => null)); // live: e.g. the customer cancelling

    if (error && !o) return <Alert severity="error">{error}</Alert>;
    if (!o) return <Skeleton variant="rounded" height={400} />;

    const next = ORDER_NEXT[o.FulfilmentType][o.Status];
    const run = async (fn, msg) => {
        setBusy(true);
        setError("");
        try {
            setO(await fn());
            toast(msg);
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };
    const advance = () => (next === "SHIPPED" ? setDialog("ship") : run(() => advanceOrder(o.OrderId), `Marked: ${ORDER_STATUS_LABEL[next]}`));
    const paid = o.Payments.filter((p) => p.Direction === "IN").reduce((n, p) => n + p.Amount, 0);
    const refunded = o.Payments.filter((p) => p.Direction !== "IN").reduce((n, p) => n + p.Amount, 0);
    const refundDue = o.Status === "CANCELLED" ? paid - refunded : 0;
    const waitingOnline = o.PaymentMethod === "RAZORPAY" && o.PaymentStatus === "PENDING" && o.Status !== "CANCELLED"; // marked paid by Razorpay, or cancelled by itself
    const c = o.Customer;
    const waMsg = `Hello ${c?.Name?.split(" ")[0] || ""}, your Kiran Book Center order ${o.OrderNo} is ${ORDER_STATUS_LABEL[o.Status].toLowerCase()}.${o.TrackingNo ? ` Courier: ${o.CourierName}, tracking no. ${o.TrackingNo}.` : ""}`;

    return (
        <>
            <Button component={RouterLink} to="/orders" startIcon={<ArrowBackRoundedIcon />} size="small" sx={{ color: brand.color.inkSoft, mb: 1 }}>Orders</Button>
            <PageHeader
                kicker={`Placed ${formatDate(o.PlacedOn, true)}`}
                title={
                    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                        <Box component="span" sx={{ fontFamily: brand.font.mono, fontWeight: 500 }}>{o.OrderNo}</Box>
                        <StatusStamp status={o.Status} label={ORDER_STATUS_LABEL[o.Status]} size="lg" />
                    </Box>
                }
                actions={
                    <>
                        {ADMIN_CAN_CANCEL.includes(o.Status) && <Button variant="outlined" disabled={busy} onClick={() => setDialog("cancel")} sx={{ bgcolor: brand.color.card, color: brand.color.danger, borderColor: brand.color.dangerMist }}>Cancel order</Button>}
                        {o.PaymentStatus === "PENDING" && o.Status !== "CANCELLED" && !waitingOnline && <Button variant="outlined" disabled={busy} onClick={() => setDialog("pay")} sx={{ bgcolor: brand.color.card }}>Record payment</Button>}
                        {refundDue > 0 && <Button variant="contained" disabled={busy} onClick={() => setDialog("refund")}>Record refund</Button>}
                        {next && !waitingOnline && <Button variant="contained" disabled={busy} onClick={advance}>{NEXT_LABEL[next]}</Button>}
                    </>
                }
            />
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {waitingOnline && <Alert severity="info" sx={{ mb: 2 }}>The customer hasn't completed the online payment yet, so don't pack this. It is marked paid by itself when they pay, and cancelled by itself if they don't.</Alert>}
            {refundDue > 0 && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    This order was cancelled after the customer paid. Refund {rupees(refundDue)} {o.PaymentMethod === "RAZORPAY" ? "in the Razorpay dashboard (Transactions → the payment → Refund)" : "from your UPI or bank app"}, then record it here.
                </Alert>
            )}
            {o.PaymentSentOn && o.PaymentStatus === "PENDING" && o.Status !== "CANCELLED" && (
                <Alert severity="info" sx={{ mb: 2 }} action={<Button color="inherit" size="small" disabled={busy} onClick={() => setDialog("pay")}>Record payment</Button>}>
                    The customer said on {formatDate(o.PaymentSentOn, true)} that they paid by UPI{o.PaymentSentRef ? ` (ref ${o.PaymentSentRef})` : ""}. Check your UPI or bank app, then record it here.
                </Alert>
            )}
            {o.Status === "PLACED" && !o.PaymentSentOn && o.PaymentMethod === "UPI_LATER" && o.PaymentStatus === "PENDING" && (
                <Alert severity="warning" sx={{ mb: 2 }}>Pay-later UPI order: confirm and pack once the payment reaches you, then record it here with the UTR.</Alert>
            )}

            <Panel sx={{ mb: 2.5 }}>
                <StepStrip steps={ORDER_STEPS[o.FulfilmentType]} labels={ORDER_STATUS_LABEL} status={o.Status} history={o.History} />
                {o.Status === "CANCELLED" && <Typography variant="body2" sx={{ mt: 1.5, color: brand.color.danger, fontWeight: 600 }}>Cancelled: {o.CancelReason}</Typography>}
            </Panel>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1.35fr 1fr" }, gap: 2.5, alignItems: "start" }}>
                <Box sx={{ display: "grid", gap: 2.5, minWidth: 0 }}>
                    <Panel title={`Items (${o.Items.reduce((n, l) => n + l.Qty, 0)})`} pad={false}>
                        <DataTable
                            dense
                            rows={o.Items}
                            columns={[
                                { key: "t", label: "Item", render: (l) => <Box sx={{ display: "flex", gap: 1.25, alignItems: "center" }}><Box sx={{ width: 28, flexShrink: 0 }}><BookCover product={l} mini /></Box><Box><Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{l.Title}</Typography>{(l.Author || l.Publisher) && <Typography sx={{ fontSize: 12, color: brand.color.inkSoft }}>{[l.Author, l.Publisher].filter(Boolean).join(" · ")}</Typography>}<Typography sx={{ fontSize: 11.5, color: brand.color.inkMuted }}>GST {l.GstPercent}% · HSN {l.HsnCode || "–"}</Typography></Box></Box> },
                                { key: "u", label: "Price", align: "right", render: (l) => <Box sx={{ whiteSpace: "nowrap" }}>{rupees(l.UnitPrice)} {l.PricingMode === "NET" ? <NetBadge /> : l.Mrp > l.UnitPrice && <Box component="span" sx={{ fontSize: 11.5, color: brand.color.inkFaint, textDecoration: "line-through" }}>{rupees(l.Mrp)}</Box>}</Box> },
                                { key: "q", label: "Qty", align: "right", render: (l) => l.Qty },
                                { key: "a", label: "Amount", align: "right", render: (l) => <strong>{rupees(l.UnitPrice * l.Qty)}</strong> },
                            ]}
                        />
                        <Box sx={{ p: 2.25, ml: "auto", maxWidth: 320, fontSize: 14, display: "grid", gap: 0.6 }}>
                            <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>Items</span><span>{rupees(o.Subtotal)}</span></Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", color: brand.color.inkMuted }}><span>Customer saved</span><span>{rupees(o.MrpTotal - o.Subtotal)}</span></Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>{o.FulfilmentType === "PICKUP" ? "Pickup" : `Delivery (${o.ZoneName})`}</span><span>{o.ShippingCharge ? rupees(o.ShippingCharge) : "Free"}</span></Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", pt: 1, mt: 0.5, borderTop: `2px solid ${brand.color.ink}`, fontWeight: 700, fontSize: 16 }}><span>Total</span><span>{rupees(o.GrandTotal)}</span></Box>
                        </Box>
                    </Panel>
                    <Panel title="Activity">
                        <ActivityLog history={o.History} labels={ORDER_STATUS_LABEL} />
                    </Panel>
                </Box>

                <Box sx={{ display: "grid", gap: 2.5 }}>
                    <Panel title="Customer" action={c && <Button size="small" component={RouterLink} to={`/customers/${c.CustomerId}`} sx={{ color: brand.color.steel }}>Profile</Button>}>
                        <Box sx={{ display: "grid", gap: 1.75 }}>
                            <Field label="Name">{c?.Name}</Field>
                            <Field label="Mobile">
                                +91 {c?.Mobile}{" "}
                                <Link href={whatsappLink(`91${c?.Mobile}`, waMsg)} target="_blank" rel="noopener noreferrer" sx={{ display: "inline-flex", alignItems: "center", gap: 0.4, ml: 1, fontSize: 13 }}>
                                    <WhatsAppIcon sx={{ fontSize: 16 }} /> Message
                                </Link>
                            </Field>
                            {o.FulfilmentType === "DELIVERY" ? (
                                <Field label="Ship to">{o.ShipName} · +91 {o.ShipMobile}<br />{o.ShipLine1}{o.ShipLine2 ? `, ${o.ShipLine2}` : ""}<br />{o.ShipCity}, {o.ShipState} {o.ShipPincode}</Field>
                            ) : (
                                <Field label="Pickup">Customer collects from the shop</Field>
                            )}
                            {o.CustomerNote && <Field label="Customer's note"><Box sx={{ p: 1.25, bgcolor: brand.color.amberMist, borderRadius: `${brand.radius.xs}px` }}>{o.CustomerNote}</Box></Field>}
                        </Box>
                    </Panel>

                    {o.TrackingNo && (
                        <Panel title="Courier">
                            <Field label={o.CourierName}><Box component="span" sx={{ fontFamily: brand.font.mono }}>{o.TrackingNo}</Box></Field>
                        </Panel>
                    )}

                    <Panel title="Payment">
                        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
                            <Box><Typography sx={{ fontSize: 13, color: brand.color.inkMuted }}>{PAYMENT_LABEL[o.PaymentMethod]}</Typography><PayTag status={o.PaymentStatus} /></Box>
                            <Typography sx={{ fontWeight: 700 }}>{rupees(paid)} / {rupees(o.GrandTotal)}</Typography>
                        </Box>
                        {o.Payments.map((p) => (
                            <Box key={p.PaymentId} sx={{ display: "flex", justifyContent: "space-between", gap: 1, py: 0.9, borderTop: `1px dashed ${brand.color.line}`, fontSize: 13 }}>
                                <span>{p.Direction === "IN" ? "" : "Refund · "}{p.Method === "RAZORPAY" ? "Online" : p.Method}{p.Reference ? ` · ${p.Reference}` : ""}<Box component="span" sx={{ color: brand.color.inkMuted }}> · {formatDate(p.ReceivedOn)}</Box></span>
                                <strong>{p.Direction === "IN" ? "" : "−"}{rupees(p.Amount)}</strong>
                            </Box>
                        ))}
                    </Panel>

                    <Panel title="GST invoice">
                        {o.Invoice ? (
                            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
                                <Box><Typography sx={{ fontFamily: brand.font.mono, fontSize: 14 }}>{o.Invoice.InvoiceNo}</Typography><Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>{formatDate(o.Invoice.IssuedOn)}</Typography></Box>
                                <Button component={RouterLink} to={`/invoices/${o.Invoice.InvoiceId}`} variant="outlined" size="small" sx={{ bgcolor: brand.color.card }}>View / print</Button>
                            </Box>
                        ) : o.Status === "CANCELLED" ? (
                            <Typography variant="body2" sx={{ color: brand.color.inkMuted }}>No invoice for cancelled orders.</Typography>
                        ) : (
                            <Box>
                                <Typography variant="body2" sx={{ color: brand.color.inkMuted, mb: 1.25 }}>Issued automatically when the order ships or is handed over. You can issue it now if needed.</Typography>
                                <Button size="small" variant="outlined" disabled={busy} onClick={() => run(async () => { await generateOrderInvoice(o.OrderId); return getOrder(o.OrderId); }, "Invoice issued")} sx={{ bgcolor: brand.color.card }}>Issue invoice now</Button>
                            </Box>
                        )}
                    </Panel>
                </Box>
            </Box>

            {dialog === "ship" && <ShipDialog open onClose={() => setDialog("")} onSave={async (f) => { setO(await advanceOrder(o.OrderId, f)); toast("Marked shipped, invoice issued"); }} />}
            {dialog === "pay" && <PaymentDialog open due={o.GrandTotal - paid} initial={{ method: o.PaymentMethod === "COD" ? "CASH" : "UPI", reference: o.PaymentSentRef }} onClose={() => setDialog("")} onSave={async (f) => { setO(await recordOrderPayment(o.OrderId, f)); toast("Payment recorded"); }} />}
            {dialog === "refund" && <ReasonDialog open title={`Record refund of ${rupees(refundDue)}`} label="Refund reference number (from Razorpay, UPI or bank)" submitLabel="Record refund" onClose={() => setDialog("")} onSave={async (ref) => { setO(await recordOrderRefund(o.OrderId, ref)); toast("Refund recorded"); }} />}
            {dialog === "cancel" && <ReasonDialog open title={`Cancel ${o.OrderNo}?`} submitLabel="Cancel order" onClose={() => setDialog("")} onSave={async (r) => { setO(await cancelOrder(o.OrderId, r)); toast("Order cancelled, stock returned"); }} />}
        </>
    );
}
