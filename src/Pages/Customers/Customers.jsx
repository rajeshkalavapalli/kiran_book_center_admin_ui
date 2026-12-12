import { useEffect, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, InputAdornment, Link, Skeleton, TextField, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";

import { DataTable, FilterBar, PageHeader, Panel, PayTag, StatTile, StatusStamp, useToast } from "../../components/Kit/Kit";
import { Field } from "../../components/Kit/Flows";
import { getCustomer, listCustomers, resetCustomerPassword, setCustomerActive } from "../../services/admin";
import { rupees, whatsappLink } from "../../configurations/format";
import { ORDER_STATUS_LABEL, REQUEST_STATUS_LABEL, formatDate } from "../../configurations/shopRules";

export function CustomersList() {
    const { brand } = useTheme();
    const navigate = useNavigate();
    const [q, setQ] = useState("");
    const [rows, setRows] = useState(null);
    useEffect(() => {
        let live = true;
        const t = setTimeout(() => listCustomers(q).then((r) => live && setRows(r)), 200);
        return () => {
            live = false;
            clearTimeout(t);
        };
    }, [q]);
    return (
        <>
            <PageHeader title="Customers" subtitle={rows ? `${rows.length} accounts` : " "} />
            <Panel pad={false}>
                <FilterBar inCard>
                <TextField size="small" placeholder="Name, mobile, email" value={q} onChange={(e) => setQ(e.target.value)} sx={{ width: { xs: "100%", sm: 280 } }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> } }} />
            </FilterBar>
                <DataTable
                    loading={!rows}
                    rows={rows || []}
                    onRow={(c) => navigate(`/customers/${c.CustomerId}`)}
                    columns={[
                        { key: "n", label: "Customer", render: (c) => <Box><Box sx={{ fontWeight: 600, color: c.IsActive ? brand.color.ink : brand.color.inkFaint }}>{c.Name}{!c.IsActive && " (blocked)"}</Box><Box sx={{ fontSize: 12, color: brand.color.inkMuted }}>{c.Email || "no email"}</Box></Box> },
                        { key: "m", label: "Mobile", render: (c) => `+91 ${c.Mobile}` },
                        { key: "o", label: "Orders", align: "right", render: (c) => c.OrderCount },
                        { key: "r", label: "Requests", align: "right", render: (c) => c.RequestCount },
                        { key: "s", label: "Spent", align: "right", render: (c) => <strong>{rupees(c.TotalSpent)}</strong> },
                        { key: "l", label: "Last order", render: (c) => (c.LastOrderOn ? formatDate(c.LastOrderOn) : "–") },
                        { key: "j", label: "Joined", render: (c) => formatDate(c.CreatedOn) },
                    ]}
                />
            </Panel>
        </>
    );
}

export function CustomerDetail() {
    const { brand } = useTheme();
    const { customerId } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const [c, setC] = useState(null);
    const [temp, setTemp] = useState(null);
    const [confirmReset, setConfirmReset] = useState(false);
    const [error, setError] = useState("");

    const load = () => getCustomer(customerId).then(setC).catch((e) => setError(e.message));
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [customerId]);

    if (error) return <Alert severity="error">{error}</Alert>;
    if (!c) return <Skeleton variant="rounded" height={300} />;

    const live = c.Orders.filter((o) => o.Status !== "CANCELLED");
    const spent = live.reduce((n, o) => n + o.GrandTotal, 0);

    const doReset = async () => {
        setConfirmReset(false);
        setTemp(await resetCustomerPassword(c.CustomerId));
    };
    const toggleActive = async () => {
        await setCustomerActive(c.CustomerId, !c.IsActive);
        toast(c.IsActive ? "Account blocked: they can't sign in" : "Account unblocked");
        load();
    };

    return (
        <>
            <Button component={RouterLink} to="/customers" startIcon={<ArrowBackRoundedIcon />} size="small" sx={{ color: brand.color.inkSoft, mb: 1 }}>Customers</Button>
            <PageHeader
                kicker={`Customer since ${formatDate(c.CreatedOn)}`}
                title={c.Name}
                actions={
                    <>
                        <Button variant="outlined" onClick={() => setConfirmReset(true)} sx={{ bgcolor: brand.color.card }}>Reset password</Button>
                        <Button variant="outlined" onClick={toggleActive} sx={{ bgcolor: brand.color.card, color: c.IsActive ? brand.color.danger : brand.color.success }}>{c.IsActive ? "Block account" : "Unblock"}</Button>
                    </>
                }
            />
            {!c.IsActive && <Alert severity="warning" sx={{ mb: 2 }}>This account is blocked. The customer can't sign in or place orders.</Alert>}
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 1.5, mb: 2.5 }}>
                <StatTile label="Orders" value={live.length} />
                <StatTile label="Spent" value={rupees(spent)} tone="good" />
                <StatTile label="Average order" value={rupees(live.length ? spent / live.length : 0)} />
                <StatTile label="Requests" value={c.Requests.length} />
            </Box>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 2fr" }, gap: 2.5, alignItems: "start" }}>
                <Panel title="Contact">
                    <Box sx={{ display: "grid", gap: 1.75 }}>
                        <Field label="Mobile (sign-in)">
                            +91 {c.Mobile}
                            <Link href={whatsappLink(`91${c.Mobile}`, `Hello ${c.Name.split(" ")[0]},`)} target="_blank" rel="noopener noreferrer" sx={{ display: "inline-flex", alignItems: "center", gap: 0.4, ml: 1, fontSize: 13 }}><WhatsAppIcon sx={{ fontSize: 16 }} /> Message</Link>
                        </Field>
                        <Field label="Email">{c.Email || "–"}</Field>
                        <Field label="Addresses">{c.Addresses?.length ? c.Addresses.map((a, i) => <Box key={i}>{a.Line1}, {a.City}, {a.State} {a.Pincode}</Box>) : "–"}</Field>
                    </Box>
                </Panel>
                <Box sx={{ display: "grid", gap: 2.5, minWidth: 0 }}>
                    <Panel title="Orders" pad={false}>
                        <DataTable
                            dense
                            rows={c.Orders}
                            onRow={(o) => navigate(`/orders/${o.OrderId}`)}
                            empty="No orders yet."
                            columns={[
                                { key: "n", label: "Order", render: (o) => <Box sx={{ fontFamily: brand.font.mono, fontSize: 13 }}>{o.OrderNo}</Box> },
                                { key: "d", label: "Placed", render: (o) => formatDate(o.PlacedOn) },
                                { key: "s", label: "Status", render: (o) => <StatusStamp status={o.Status} label={ORDER_STATUS_LABEL[o.Status]} /> },
                                { key: "p", label: "Payment", render: (o) => <PayTag status={o.PaymentStatus} /> },
                                { key: "t", label: "Total", align: "right", render: (o) => <strong>{rupees(o.GrandTotal)}</strong> },
                            ]}
                        />
                    </Panel>
                    <Panel title="Requests" pad={false}>
                        <DataTable
                            dense
                            rows={c.Requests}
                            onRow={(r) => navigate(`/requests/${r.RequestId}`)}
                            empty="No requests."
                            columns={[
                                { key: "n", label: "Request", render: (r) => <Box sx={{ fontFamily: brand.font.mono, fontSize: 13 }}>{r.RequestNo}</Box> },
                                { key: "w", label: "What", render: (r) => (r.RequestType === "BULK" ? `Bulk · ${r.InstitutionName}` : r.FirstTitle || "List attached") },
                                { key: "s", label: "Status", render: (r) => <StatusStamp status={r.Status} label={REQUEST_STATUS_LABEL[r.Status]} /> },
                                { key: "t", label: "Quote", align: "right", render: (r) => (r.QuoteTotal != null ? rupees(r.QuoteTotal) : "–") },
                            ]}
                        />
                    </Panel>
                </Box>
            </Box>

            <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontFamily: brand.font.display }}>Reset {c.Name}'s password?</DialogTitle>
                <DialogContent><Typography variant="body2">You'll get a temporary password to send them. They'll be asked to choose a new one when they sign in.</Typography></DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setConfirmReset(false)}>Cancel</Button>
                    <Button variant="contained" color="secondary" onClick={doReset}>Reset password</Button>
                </DialogActions>
            </Dialog>
            <Dialog open={Boolean(temp)} onClose={() => setTemp(null)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontFamily: brand.font.display }}>Temporary password</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 2 }}>Send this to {temp?.name} on WhatsApp. It's shown only once.</Typography>
                    <Box sx={{ p: 2, textAlign: "center", fontFamily: brand.font.mono, fontSize: 22, bgcolor: brand.color.surface, borderRadius: `${brand.radius.sm}px`, letterSpacing: "0.04em" }}>{temp?.temporaryPassword}</Box>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setTemp(null)}>Done</Button>
                    <Button variant="contained" component="a" href={temp ? whatsappLink(`91${temp.mobile}`, `Hello ${temp.name.split(" ")[0]}, your temporary Kiran Book Center password is ${temp.temporaryPassword}. Please sign in and choose a new password.`) : "#"} target="_blank" rel="noopener noreferrer" startIcon={<WhatsAppIcon />} sx={{ bgcolor: "#1F7A4D", "&:hover": { bgcolor: "#18623D" } }}>
                        Send on WhatsApp
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
