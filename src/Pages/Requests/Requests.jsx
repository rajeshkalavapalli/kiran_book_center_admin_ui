import { useEffect, useMemo, useState } from "react";
import { Alert, Box, Button, Checkbox, InputAdornment, Link, MenuItem, Skeleton, TextField, Tooltip, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import AttachFileRoundedIcon from "@mui/icons-material/AttachFileRounded";
import LibraryAddOutlinedIcon from "@mui/icons-material/LibraryAddOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { DataTable, FilterBar, PageHeader, Panel, PayTag, SelectFilter, StatusStamp, StatusTabs, moneyInput, useToast } from "../../components/Kit/Kit";
import { ActivityLog, Field, PaymentDialog, ReasonDialog, ShipDialog, StepStrip } from "../../components/Kit/Flows";
import { REQUEST_NEXT, advanceRequest, getRequest, listRequests, openRequestAttachment, recordRequestPayment, rejectRequest, sendQuote, startReview } from "../../services/admin";
import { useActivityRefresh } from "../../components/Shell/Activity";
import { rupees, whatsappLink } from "../../configurations/format";

// How the customer chose to pay an accepted quote (set on the website).
const PAY_CHOICE = { UPI: "UPI", BANK: "bank transfer", SHOP: "cash or UPI at the shop" };
import { REQUEST_STATUS_LABEL, REQUEST_STEPS, formatDate } from "../../configurations/shopRules";

export function RequestsList() {
    const { brand } = useTheme();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const [rows, setRows] = useState(null);
    const [q, setQ] = useState("");
    const filters = useMemo(() => ({ q, status: params.get("status") || "", type: params.get("type") || "" }), [params, q]);
    const set = (k, v) => {
        const next = new URLSearchParams(params);
        if (v) next.set(k, v);
        else next.delete(k);
        setParams(next, { replace: true });
    };
    useEffect(() => {
        let live = true;
        listRequests({ ...filters, status: "" }).then((r) => live && setRows(r));
        return () => {
            live = false;
        };
    }, [filters]);
    useActivityRefresh(() => listRequests({ ...filters, status: "" }).then(setRows).catch(() => null)); // live: new requests and customer replies

    const closed = ["DELIVERED", "PICKED_UP", "REJECTED", "CANCELLED"];
    const count = (fn) => (rows ? rows.filter(fn).length : null);
    const groups = {
        NEW: (r) => r.Status === "SUBMITTED" || r.Status === "UNDER_REVIEW",
        QUOTED: (r) => r.Status === "QUOTED",
        FULFIL: (r) => ["PAID", "DISPATCHED", "READY_FOR_PICKUP"].includes(r.Status),
        CLOSED: (r) => closed.includes(r.Status),
    };
    const tabs = [
        { value: "", label: "All", count: count(() => true) },
        { value: "NEW", label: "To quote", count: count(groups.NEW) },
        { value: "QUOTED", label: "Quote sent", count: count(groups.QUOTED) },
        { value: "FULFIL", label: "Paid, to deliver", count: count(groups.FULFIL) },
        { value: "CLOSED", label: "Closed", count: count(groups.CLOSED) },
    ];
    const shown = (rows || []).filter((r) => !filters.status || (groups[filters.status] ? groups[filters.status](r) : r.Status === filters.status));

    return (
        <>
            <PageHeader title="Requests and enquiries" subtitle="Books customers asked for, and bulk lists from schools and colleges." />
            <Panel pad={false}>
                <StatusTabs tabs={tabs} value={filters.status} onChange={(v) => set("status", v)} />
                <FilterBar inCard>
                    <TextField size="small" placeholder="Search request no., name, school or title" value={q} onChange={(e) => setQ(e.target.value)} sx={{ width: { xs: "100%", sm: 320 } }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> } }} />
                    <SelectFilter label="Type" value={filters.type} onChange={(v) => set("type", v)} options={[["", "All types"], ["SINGLE", "Book request"], ["BULK", "Bulk enquiry"]]} width={170} />
                </FilterBar>
                <DataTable
                    loading={!rows}
                    rows={shown}
                    onRow={(r) => navigate(`/requests/${r.RequestId}`)}
                    empty="No requests match."
                    columns={[
                        { key: "no", label: "Request", render: (r) => <Box sx={{ fontFamily: brand.font.mono, fontSize: 13 }}>{r.RequestNo}</Box> },
                        { key: "w", label: "From", render: (r) => <Box>{r.RequestType === "BULK" ? r.InstitutionName : r.ContactName}<Box sx={{ fontSize: 12, color: brand.color.inkMuted }}>{r.RequestType === "BULK" ? `Bulk · ${r.ContactName}` : "Book request"}</Box></Box> },
                        { key: "i", label: "Asked for", render: (r) => <Box sx={{ fontSize: 13, maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.ItemCount ? `${r.FirstTitle}${r.ItemCount > 1 ? ` + ${r.ItemCount - 1} more` : ""}` : "List attached"}</Box> },
                        { key: "d", label: "Received", render: (r) => <Box sx={{ whiteSpace: "nowrap" }}>{formatDate(r.CreatedOn, true)}</Box> },
                        { key: "s", label: "Status", render: (r) => <Box sx={{ display: "flex", flexDirection: "column", gap: 0.4, alignItems: "flex-start" }}><StatusStamp status={r.Status} label={REQUEST_STATUS_LABEL[r.Status]} />{r.Status === "QUOTED" && r.AcceptedOn && <Box sx={{ fontSize: 11, fontWeight: 700, color: r.PayClaimedOn ? brand.color.amberDark : brand.color.success }}>{r.PayClaimedOn ? "Customer says paid" : "Accepted by customer"}</Box>}</Box> },
                        { key: "t", label: "Quote", align: "right", render: (r) => (r.QuoteTotal != null ? <strong>{rupees(r.QuoteTotal)}</strong> : "–") },
                    ]}
                />
            </Panel>
        </>
    );
}

const plusDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

function QuoteBuilder({ req, onSent }) {
    const { brand } = useTheme();
    const navigate = useNavigate();
    // The owner types the MRP and a discount; the price comes from them, and GST is added on top.
    // An older quote has only a price (some with GST included): it is shown without GST, as an MRP with no discount, when revising.
    const [lines, setLines] = useState(() =>
        req.Items.map((i) => ({
            LineNumber: i.LineNumber,
            Mrp: i.Mrp ?? (i.QuotedUnitPrice == null ? "" : req.QuotePricesExclGst ? i.QuotedUnitPrice : round2(i.QuotedUnitPrice / (1 + (Number(i.GstPercent) || 0) / 100))),
            DiscountPercent: i.DiscountPercent || "",
            GstPercent: i.GstPercent ?? 0,
            HsnCode: i.HsnCode || "4901",
            IsAvailable: i.IsAvailable !== false,
        }))
    );
    const [shipping, setShipping] = useState(req.QuoteShipping ?? (req.FulfilmentType === "PICKUP" ? 0 : ""));
    const [validUntil, setValidUntil] = useState(req.QuoteValidUntil || plusDays(7));
    const [note, setNote] = useState(req.QuoteNote || "");
    const [sameDiscount, setSameDiscount] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const setLine = (n, k, v) => setLines((ls) => ls.map((l) => (l.LineNumber === n ? { ...l, [k]: v } : l)));
    // Same sums as the API: price = MRP less the discount; line value = price × qty (before GST); GST per line. All rounded to paise.
    const priceOf = (l) => round2(((Number(l.Mrp) || 0) * (100 - (Number(l.DiscountPercent) || 0))) / 100);
    const qtyOf = (l) => req.Items.find((i) => i.LineNumber === l.LineNumber).Qty;
    const lineValue = (l) => (l.IsAvailable ? round2(priceOf(l) * qtyOf(l)) : 0);
    const saved = round2(lines.reduce((sum, l) => sum + (l.IsAvailable ? round2((Number(l.Mrp) || 0) * qtyOf(l)) - lineValue(l) : 0), 0));
    const cleanPercent = (v) => {
        const t = v.replace(/[^\d.]/g, "");
        return Number(t) >= 100 ? "99" : t;
    };
    const itemsTotal = round2(lines.reduce((sum, l) => sum + lineValue(l), 0));
    const gstTotal = round2(lines.reduce((sum, l) => sum + round2((lineValue(l) * (Number(l.GstPercent) || 0)) / 100), 0));
    const total = round2(itemsTotal + gstTotal + (Number(shipping) || 0));

    const send = async () => {
        setBusy(true);
        setError("");
        try {
            onSent(await sendQuote(req.RequestId, { lines, shipping: Number(shipping) || 0, validUntil, note }));
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    const cell = { "& .MuiOutlinedInput-root": { bgcolor: brand.color.card } };
    return (
        <Panel title={req.Status === "QUOTED" ? "Revise the quote" : "Build the quote"} pad={false}>
            <Box sx={{ overflowX: "auto" }}>
                <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", minWidth: 860, fontSize: 13.5 }}>
                    <thead>
                        <tr>
                            {["Have it?", "Title", "Qty", "MRP", "Discount", "Price each", "GST", "HSN", "Amount", ""].map((h, i) => (
                                <Box component="th" key={i} sx={{ textAlign: i >= 2 && i !== 7 ? "right" : "left", p: "8px 10px", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: brand.color.inkMuted, borderBottom: `1px solid ${brand.color.lineStrong}`, bgcolor: brand.color.bg, whiteSpace: "nowrap" }}>{h}</Box>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {req.Items.map((it) => {
                            const l = lines.find((x) => x.LineNumber === it.LineNumber);
                            return (
                                <Box component="tr" key={it.LineNumber} sx={{ opacity: l.IsAvailable ? 1 : 0.55 }}>
                                    <Box component="td" sx={{ p: "6px 10px", borderBottom: `1px solid ${brand.color.line}` }}><Checkbox size="small" checked={l.IsAvailable} onChange={(e) => setLine(it.LineNumber, "IsAvailable", e.target.checked)} slotProps={{ input: { "aria-label": `${it.Title} available` } }} /></Box>
                                    <Box component="td" sx={{ p: "6px 10px", borderBottom: `1px solid ${brand.color.line}` }}>
                                        <Box sx={{ fontWeight: 600 }}>{it.Title}</Box>
                                        <Box sx={{ fontSize: 12, color: brand.color.inkMuted }}>{[it.Author, it.Publisher, it.ClassLevel].filter(Boolean).join(" · ")}</Box>
                                    </Box>
                                    <Box component="td" sx={{ p: "6px 10px", borderBottom: `1px solid ${brand.color.line}`, textAlign: "right", fontWeight: 700 }}>{it.Qty}</Box>
                                    <Box component="td" sx={{ p: "6px 10px", borderBottom: `1px solid ${brand.color.line}`, textAlign: "right" }}>
                                        <TextField size="small" disabled={!l.IsAvailable} value={l.Mrp} onChange={(e) => setLine(it.LineNumber, "Mrp", e.target.value.replace(/[^\d.]/g, ""))} sx={{ width: 100, ...cell }} {...moneyInput} slotProps={{ ...moneyInput.slotProps, htmlInput: { ...moneyInput.slotProps.htmlInput, "aria-label": `MRP of ${it.Title}` } }} />
                                    </Box>
                                    <Box component="td" sx={{ p: "6px 10px", borderBottom: `1px solid ${brand.color.line}`, textAlign: "right" }}>
                                        <TextField size="small" disabled={!l.IsAvailable} value={l.DiscountPercent} placeholder="0" onChange={(e) => setLine(it.LineNumber, "DiscountPercent", cleanPercent(e.target.value))} sx={{ width: 78, ...cell }} slotProps={{ input: { endAdornment: <Box component="span" sx={{ color: "text.secondary" }}>%</Box> }, htmlInput: { inputMode: "decimal", "aria-label": `Discount on ${it.Title}` } }} />
                                    </Box>
                                    <Box component="td" sx={{ p: "6px 10px", borderBottom: `1px solid ${brand.color.line}`, textAlign: "right", whiteSpace: "nowrap" }}>{l.IsAvailable && Number(l.Mrp) ? rupees(priceOf(l)) : "–"}</Box>
                                    <Box component="td" sx={{ p: "6px 10px", borderBottom: `1px solid ${brand.color.line}`, textAlign: "right" }}>
                                        <TextField select size="small" disabled={!l.IsAvailable} value={l.GstPercent} onChange={(e) => setLine(it.LineNumber, "GstPercent", Number(e.target.value))} sx={{ width: 80, ...cell }} slotProps={{ htmlInput: { "aria-label": `GST for ${it.Title}` } }}>
                                            {[0, 5, 12, 18, 28].map((r) => <MenuItem key={r} value={r}>{r}%</MenuItem>)}
                                        </TextField>
                                    </Box>
                                    <Box component="td" sx={{ p: "6px 10px", borderBottom: `1px solid ${brand.color.line}` }}>
                                        <TextField size="small" disabled={!l.IsAvailable} value={l.HsnCode} onChange={(e) => setLine(it.LineNumber, "HsnCode", e.target.value.replace(/\D/g, "").slice(0, 8))} sx={{ width: 86, ...cell }} slotProps={{ htmlInput: { "aria-label": `HSN for ${it.Title}`, style: { fontFamily: brand.font.mono } } }} />
                                    </Box>
                                    <Box component="td" sx={{ p: "6px 10px", borderBottom: `1px solid ${brand.color.line}`, textAlign: "right", fontWeight: 700, whiteSpace: "nowrap" }}>{l.IsAvailable && Number(l.Mrp) ? rupees(lineValue(l)) : "–"}</Box>
                                    <Box component="td" sx={{ p: "6px 10px", borderBottom: `1px solid ${brand.color.line}` }}>
                                        {it.LinkedProductId ? (
                                            <Tooltip title={`In catalogue: ${it.LinkedProductTitle}`}><Link component={RouterLink} to={`/products/${it.LinkedProductId}`} sx={{ fontSize: 12 }}>In catalogue</Link></Tooltip>
                                        ) : (
                                            <Tooltip title="Add this title to the catalogue">
                                                <Button size="small" startIcon={<LibraryAddOutlinedIcon />} onClick={() => navigate(`/products/new?fromRequest=${req.RequestId}&line=${it.LineNumber}`)} sx={{ color: brand.color.steel, whiteSpace: "nowrap" }}>Add</Button>
                                            </Tooltip>
                                        )}
                                    </Box>
                                </Box>
                            );
                        })}
                    </tbody>
                </Box>
            </Box>
            {req.Items.length > 1 && (
                <Box sx={{ px: 2.25, pt: 2, display: "flex", alignItems: "center", gap: 1.25, flexWrap: "wrap", fontSize: 13.5, color: brand.color.inkMuted }}>
                    Same discount on every title
                    <TextField size="small" value={sameDiscount} placeholder="0" onChange={(e) => setSameDiscount(cleanPercent(e.target.value))} sx={{ width: 84 }} slotProps={{ input: { endAdornment: <Box component="span" sx={{ color: "text.secondary" }}>%</Box> }, htmlInput: { inputMode: "decimal", "aria-label": "Same discount on every title" } }} />
                    <Button size="small" variant="outlined" disabled={sameDiscount === ""} onClick={() => setLines((ls) => ls.map((l) => ({ ...l, DiscountPercent: sameDiscount })))}>Apply to all</Button>
                </Box>
            )}
            <Box sx={{ p: 2.25, display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 300px" }, gap: 2.5 }}>
                <Box sx={{ display: "grid", gap: 2 }}>
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                        <TextField size="small" label={req.FulfilmentType === "PICKUP" ? "Delivery (customer picks up)" : "Delivery charge"} value={shipping} onChange={(e) => setShipping(e.target.value.replace(/[^\d.]/g, ""))} helperText="0 for free delivery" {...moneyInput} />
                        <TextField size="small" type="date" label="Quote valid until" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
                    </Box>
                    <TextField size="small" label="Message to the customer (optional)" multiline minRows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="E.g. delivery date, edition details, substitutions" />
                </Box>
                <Box sx={{ p: 2, bgcolor: brand.color.bg, border: `1px dashed ${brand.color.lineStrong}`, borderRadius: `${brand.radius.sm}px`, display: "grid", gap: 0.6, fontSize: 14, alignContent: "start" }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>Items (before GST)</span><span>{rupees(itemsTotal)}</span></Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>GST</span><span>{rupees(gstTotal)}</span></Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>Delivery</span><span>{Number(shipping) ? rupees(shipping) : "Free"}</span></Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", pt: 1, mt: 0.5, borderTop: `2px solid ${brand.color.ink}`, fontWeight: 700, fontSize: 17 }}><span>Quote total</span><span>{rupees(total)}</span></Box>
                    {saved > 0 && <Box sx={{ color: brand.color.success, fontWeight: 700, fontSize: 13.5 }}>Customer saves {rupees(saved)} on the MRP</Box>}
                    {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
                    <Button variant="contained" disabled={busy} onClick={send} sx={{ mt: 1.25 }}>{busy ? "Sending…" : req.Status === "QUOTED" ? "Send revised quote" : "Send quote to customer"}</Button>
                </Box>
            </Box>
        </Panel>
    );
}

const NEXT_LABEL = { DISPATCHED: "Mark dispatched…", DELIVERED: "Mark delivered", READY_FOR_PICKUP: "Ready for pickup", PICKED_UP: "Mark as collected" };

export function RequestDetail() {
    const { brand } = useTheme();
    const { requestId } = useParams();
    const toast = useToast();
    const [r, setR] = useState(null);
    const [error, setError] = useState("");
    const [dialog, setDialog] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        getRequest(requestId).then(setR).catch((e) => setError(e.message));
    }, [requestId]);
    // Live: the customer accepting, choosing how to pay or saying they've paid shows up here. What the owner is typing
    // in the quote form or a dialog stays as it is (those keep their own values).
    useActivityRefresh(() => getRequest(requestId).then(setR).catch(() => null));

    if (error && !r) return <Alert severity="error">{error}</Alert>;
    if (!r) return <Skeleton variant="rounded" height={400} />;

    const run = async (fn, msg) => {
        setBusy(true);
        setError("");
        try {
            setR(await fn());
            toast(msg);
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };
    const next = REQUEST_NEXT[r.FulfilmentType][r.Status];
    const canQuote = ["SUBMITTED", "UNDER_REVIEW"].includes(r.Status) || (r.Status === "QUOTED" && !r.AcceptedOn);
    const paid = r.Payments.reduce((n, p) => n + p.Amount, 0);
    const waMsg = r.Status === "QUOTED" ? `Hello ${r.ContactName.split(" ")[0]}, your Kiran Book Center quote ${r.RequestNo} is ready: ${rupees(r.QuoteTotal)}. You can see it and accept it in your account.` : `Hello ${r.ContactName.split(" ")[0]}, about your request ${r.RequestNo}:`;

    return (
        <>
            <Button component={RouterLink} to="/requests" startIcon={<ArrowBackRoundedIcon />} size="small" sx={{ color: brand.color.inkSoft, mb: 1 }}>Requests</Button>
            <PageHeader
                kicker={`${r.RequestType === "BULK" ? "Bulk enquiry" : "Book request"} · received ${formatDate(r.CreatedOn, true)}`}
                title={
                    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                        <Box component="span" sx={{ fontFamily: brand.font.mono, fontWeight: 500 }}>{r.RequestNo}</Box>
                        <StatusStamp status={r.Status} label={REQUEST_STATUS_LABEL[r.Status]} size="lg" />
                    </Box>
                }
                actions={
                    <>
                        {["SUBMITTED", "UNDER_REVIEW", "QUOTED"].includes(r.Status) && <Button variant="outlined" disabled={busy} onClick={() => setDialog("reject")} sx={{ bgcolor: brand.color.card, color: brand.color.danger, borderColor: brand.color.dangerMist }}>Can't supply</Button>}
                        {r.Status === "SUBMITTED" && <Button variant="contained" color="secondary" disabled={busy} onClick={() => run(() => startReview(r.RequestId), "Marked under review")}>Start review</Button>}
                        {r.Status === "QUOTED" && <Button variant="contained" disabled={busy} onClick={() => setDialog("pay")}>Record payment</Button>}
                        {next && <Button variant="contained" disabled={busy} onClick={() => (next === "DISPATCHED" ? setDialog("ship") : run(() => advanceRequest(r.RequestId), `Marked: ${REQUEST_STATUS_LABEL[next]}`))}>{NEXT_LABEL[next]}</Button>}
                    </>
                }
            />
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {r.Status === "QUOTED" && (
                <Alert severity={r.PayClaimedOn ? "warning" : r.AcceptedOn ? "success" : "info"} sx={{ mb: 2 }}>
                    {r.PayClaimedOn
                        ? `The customer says they paid ${rupees(r.QuoteTotal)} by ${PAY_CHOICE[r.PayMethod]} on ${formatDate(r.PayClaimedOn, true)}${r.PayClaimRef ? ` (reference ${r.PayClaimRef})` : ""}. Check your ${r.PayMethod === "UPI" ? "UPI" : "bank"} app, then record the payment.`
                        : r.AcceptedOn
                          ? `The customer accepted the quote on ${formatDate(r.AcceptedOn, true)}${r.PayMethod ? ` and will pay by ${PAY_CHOICE[r.PayMethod]}` : ", and hasn't chosen how to pay yet"}. Record the payment when it arrives.`
                          : `Quote of ${rupees(r.QuoteTotal)} sent on ${formatDate(r.QuotedOn, true)}, valid until ${formatDate(r.QuoteValidUntil)}. Waiting for the customer.`}
                </Alert>
            )}

            <Panel sx={{ mb: 2.5 }}>
                <StepStrip steps={REQUEST_STEPS[r.FulfilmentType]} labels={REQUEST_STATUS_LABEL} status={r.Status} history={r.History} />
                {r.Status === "REJECTED" && <Typography variant="body2" sx={{ mt: 1.5, color: brand.color.danger, fontWeight: 600 }}>Not supplied: {r.RejectReason}</Typography>}
            </Panel>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: canQuote ? "minmax(0, 1fr)" : "1.5fr 1fr" }, gap: 2.5, alignItems: "start" }}>
                <Box sx={{ display: "grid", gap: 2.5, minWidth: 0 }}>
                    {canQuote ? (
                        <QuoteBuilder req={r} onSent={(updated) => { setR(updated); toast("Quote sent to the customer"); }} />
                    ) : (
                        <Panel title="Quote" pad={false}>
                            <DataTable
                                dense
                                rows={r.Items}
                                columns={[
                                    { key: "t", label: "Title", render: (i) => <Box><Box sx={{ fontWeight: 600 }}>{i.Title}</Box><Box sx={{ fontSize: 12, color: brand.color.inkMuted }}>{[i.Publisher, i.ClassLevel].filter(Boolean).join(" · ")}{i.IsAvailable === false ? " · not available" : ""}</Box></Box> },
                                    { key: "q", label: "Qty", align: "right", render: (i) => i.Qty },
                                    ...(r.Items.some((i) => i.DiscountPercent > 0)
                                        ? [
                                              { key: "m", label: "MRP", align: "right", render: (i) => (i.Mrp != null ? rupees(i.Mrp) : "–") },
                                              { key: "d", label: "Discount", align: "right", render: (i) => (i.DiscountPercent > 0 ? `${Number(i.DiscountPercent)}%` : "–") },
                                          ]
                                        : []),
                                    { key: "p", label: r.QuotePricesExclGst ? "Price (before GST)" : "Price", align: "right", render: (i) => (i.QuotedUnitPrice != null ? rupees(i.QuotedUnitPrice) : "–") },
                                    { key: "g", label: "GST", align: "right", render: (i) => `${i.GstPercent || 0}%` },
                                    { key: "a", label: "Amount", align: "right", render: (i) => (i.QuotedUnitPrice != null && i.IsAvailable !== false ? <strong>{rupees(i.QuotedUnitPrice * i.Qty)}</strong> : "–") },
                                ]}
                            />
                            {r.QuoteTotal != null && (
                                <Box sx={{ p: 2, ml: "auto", maxWidth: 300, display: "grid", gap: 0.5, fontSize: 14 }}>
                                    <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>{r.QuotePricesExclGst ? "Items (before GST)" : "Items (incl. GST)"}</span><span>{rupees(r.QuoteItemsTotal)}</span></Box>
                                    {r.QuotePricesExclGst && <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>GST</span><span>{rupees(r.QuoteGstTotal || 0)}</span></Box>}
                                    <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>Delivery</span><span>{r.QuoteShipping ? rupees(r.QuoteShipping) : "Free"}</span></Box>
                                    <Box sx={{ display: "flex", justifyContent: "space-between", pt: 0.75, borderTop: `1px solid ${brand.color.lineStrong}`, fontWeight: 700 }}><span>Total</span><span>{rupees(r.QuoteTotal)}</span></Box>
                                </Box>
                            )}
                        </Panel>
                    )}
                    <Panel title="Activity"><ActivityLog history={r.History} labels={REQUEST_STATUS_LABEL} /></Panel>
                </Box>

                <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: canQuote ? { xs: "minmax(0, 1fr)", md: "repeat(auto-fit, minmax(300px, 1fr))" } : "minmax(0, 1fr)", alignItems: "start" }}>
                    <Panel title="From" action={r.Customer && <Button size="small" component={RouterLink} to={`/customers/${r.CustomerId}`} sx={{ color: brand.color.steel }}>Profile</Button>}>
                        <Box sx={{ display: "grid", gap: 1.75 }}>
                            {r.InstitutionName && <Field label="Institution">{r.InstitutionName}{r.InstitutionGstin && <Box sx={{ fontFamily: brand.font.mono, fontSize: 12.5, color: brand.color.inkMuted }}>GSTIN {r.InstitutionGstin}</Box>}</Field>}
                            <Field label="Contact">{r.ContactName}</Field>
                            <Field label="Mobile">
                                +91 {r.Mobile}
                                <Link href={whatsappLink(`91${r.Mobile}`, waMsg)} target="_blank" rel="noopener noreferrer" sx={{ display: "inline-flex", alignItems: "center", gap: 0.4, ml: 1, fontSize: 13 }}>
                                    <WhatsAppIcon sx={{ fontSize: 16 }} /> Message
                                </Link>
                            </Field>
                            {r.Email && <Field label="Email">{r.Email}</Field>}
                            <Field label={r.FulfilmentType === "PICKUP" ? "Pickup" : "Deliver to"}>{r.FulfilmentType === "PICKUP" ? "Customer collects from the shop" : <>{r.ShipLine1}<br />{r.ShipCity}, {r.ShipState} {r.ShipPincode}</>}</Field>
                            {r.Note && <Field label="Customer's note"><Box sx={{ p: 1.25, bgcolor: brand.color.amberMist, borderRadius: `${brand.radius.xs}px` }}>{r.Note}</Box></Field>}
                            {r.Attachments?.length > 0 && (
                                <Field label="Attached list">
                                    {r.Attachments.map((a) => (
                                        <Box
                                            key={a.AttachmentId}
                                            component="button"
                                            type="button"
                                            onClick={() => openRequestAttachment(r.RequestId, a.AttachmentId).catch((e) => setError(e.message))}
                                            title="Open the file"
                                            sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, mr: 1, mb: 0.5, px: 1, py: 0.3, font: "inherit", fontSize: 12.5, color: brand.color.ink, bgcolor: brand.color.card, border: `1px solid ${brand.color.line}`, borderRadius: `${brand.radius.xs}px`, cursor: "pointer", "&:hover": { borderColor: brand.color.accent, color: brand.color.accent } }}
                                        >
                                            <AttachFileRoundedIcon sx={{ fontSize: 15 }} />{a.FileName}
                                        </Box>
                                    ))}
                                </Field>
                            )}
                        </Box>
                    </Panel>
                    {(r.QuoteTotal != null || r.Payments.length > 0) && (
                        <Panel title="Payment">
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}><PayTag status={r.PaymentStatus} /><strong>{rupees(paid)} / {rupees(r.QuoteTotal || 0)}</strong></Box>
                            {r.Payments.map((p) => (
                                <Box key={p.PaymentId} sx={{ display: "flex", justifyContent: "space-between", py: 0.8, borderTop: `1px dashed ${brand.color.line}`, fontSize: 13 }}>
                                    <span>{p.Method}{p.Reference ? ` · ${p.Reference}` : ""} · {formatDate(p.ReceivedOn)}</span><strong>{rupees(p.Amount)}</strong>
                                </Box>
                            ))}
                        </Panel>
                    )}
                    {r.TrackingNo && <Panel title="Courier"><Field label={r.CourierName}><Box component="span" sx={{ fontFamily: brand.font.mono }}>{r.TrackingNo}</Box></Field></Panel>}
                    {r.Invoice && (
                        <Panel title="GST invoice">
                            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <Typography sx={{ fontFamily: brand.font.mono }}>{r.Invoice.InvoiceNo}</Typography>
                                <Button component={RouterLink} to={`/invoices/${r.Invoice.InvoiceId}`} size="small" variant="outlined" sx={{ bgcolor: brand.color.card }}>View / print</Button>
                            </Box>
                        </Panel>
                    )}
                </Box>
            </Box>

            {dialog === "pay" && <PaymentDialog open due={(r.QuoteTotal || 0) - paid} initial={{ method: r.PayMethod === "SHOP" ? "CASH" : r.PayMethod, reference: r.PayClaimRef }} onClose={() => setDialog("")} onSave={async (f) => { setR(await recordRequestPayment(r.RequestId, f)); toast("Payment recorded"); }} />}
            {dialog === "ship" && <ShipDialog open title="Mark as dispatched" onClose={() => setDialog("")} onSave={async (f) => { setR(await advanceRequest(r.RequestId, f)); toast("Marked dispatched"); }} />}
            {dialog === "reject" && <ReasonDialog open title={`Can't supply ${r.RequestNo}?`} label="Tell the customer why (e.g. out of print)" submitLabel="Send to customer" onClose={() => setDialog("")} onSave={async (reason) => { setR(await rejectRequest(r.RequestId, reason)); toast("Customer informed"); }} />}
        </>
    );
}
