import { useState } from "react";
import { Box, MenuItem, TextField, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";

import { FormDialog, moneyInput } from "./Kit";
import { formatDate } from "../../configurations/shopRules";
import { rupees } from "../../configurations/format";

/* Record a payment received (UPI / bank / cash). */
// initial: { method, reference } to start from, e.g. what the customer said they paid with.
export function PaymentDialog({ open, due, initial, onClose, onSave }) {
    const [form, setForm] = useState({ method: initial?.method || "UPI", amount: "", reference: initial?.reference || "", receivedOn: new Date().toISOString().slice(0, 10), note: "" });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const submit = async () => {
        setBusy(true);
        setError("");
        try {
            await onSave({ ...form, amount: form.amount || due });
            onClose();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <FormDialog open={open} title="Record payment received" onClose={onClose} onSubmit={submit} busy={busy} error={error} submitLabel="Record payment">
            <TextField select size="small" label="Paid by" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                <MenuItem value="UPI">UPI</MenuItem>
                <MenuItem value="BANK">Bank transfer</MenuItem>
                <MenuItem value="CASH">Cash at counter</MenuItem>
            </TextField>
            <TextField size="small" label="Amount" placeholder={String(due)} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/[^\d.]/g, "") })} helperText={`Due: ${rupees(due)}. Leave empty for the full amount.`} {...moneyInput} />
            {form.method !== "CASH" && <TextField size="small" label="UTR / reference no." value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value.trim() })} helperText="From the customer's payment screenshot or your bank app." />}
            <TextField size="small" type="date" label="Received on" value={form.receivedOn} onChange={(e) => setForm({ ...form, receivedOn: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField size="small" label="Note (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </FormDialog>
    );
}

/* Courier details for "Shipped" / "Dispatched". */
export function ShipDialog({ open, title = "Mark as shipped", onClose, onSave }) {
    const [form, setForm] = useState({ courierName: "", trackingNo: "", trackingUrl: "" });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const submit = async () => {
        setBusy(true);
        setError("");
        try {
            await onSave(form);
            onClose();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <FormDialog open={open} title={title} onClose={onClose} onSubmit={submit} busy={busy} error={error} submitLabel="Save & notify customer">
            <TextField size="small" label="Courier" value={form.courierName} onChange={(e) => setForm({ ...form, courierName: e.target.value })} autoFocus placeholder="E.g. India Post, DTDC" />
            <TextField size="small" label="Tracking number" value={form.trackingNo} onChange={(e) => setForm({ ...form, trackingNo: e.target.value.trim() })} />
            <TextField size="small" label="Tracking link (optional)" value={form.trackingUrl} onChange={(e) => setForm({ ...form, trackingUrl: e.target.value.trim() })} />
            <Typography variant="caption" sx={{ color: "text.secondary" }}>The customer sees these on their order page. A GST invoice is issued automatically.</Typography>
        </FormDialog>
    );
}

/* Ask for a reason (cancel / reject). */
export function ReasonDialog({ open, title, label = "Reason (the customer will see this)", submitLabel, onClose, onSave }) {
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const submit = async () => {
        setBusy(true);
        setError("");
        try {
            await onSave(reason);
            onClose();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <FormDialog open={open} title={title} onClose={onClose} onSubmit={submit} busy={busy} error={error} submitLabel={submitLabel} danger>
            <TextField size="small" label={label} value={reason} onChange={(e) => setReason(e.target.value)} multiline minRows={2} autoFocus />
        </FormDialog>
    );
}

/* Horizontal step strip for orders / requests. */
export function StepStrip({ steps, labels, status, history }) {
    const { brand } = useTheme();
    const ended = status === "CANCELLED" || status === "REJECTED";
    const at = {};
    history.forEach((h) => (at[h.Status] = at[h.Status] || h.ChangedOn));
    const reached = ended ? Math.max(-1, ...steps.map((s, i) => (at[s] ? i : -1))) : steps.indexOf(status);
    return (
        <Box sx={{ display: "grid", gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`, gap: 0.5 }}>
            {steps.map((s, i) => {
                const done = i <= reached;
                return (
                    <Box key={s} sx={{ minWidth: 0 }}>
                        <Box sx={{ height: 4, borderRadius: 2, bgcolor: done ? (ended ? brand.color.inkFaint : brand.color.ink) : brand.color.line, mb: 1 }} />
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                            {done && <CheckRoundedIcon sx={{ fontSize: 14, color: brand.color.ink }} />}
                            <Typography sx={{ fontSize: 12.5, fontWeight: i === reached && !ended ? 700 : 600, color: done ? brand.color.ink : brand.color.inkFaint, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{labels[s]}</Typography>
                        </Box>
                        <Typography sx={{ fontSize: 11, color: brand.color.inkMuted, fontFamily: brand.font.mono }}>{at[s] ? formatDate(at[s], true).replace(/, \d{4}/, "") : ""}</Typography>
                    </Box>
                );
            })}
        </Box>
    );
}

/* Activity log (history notes). */
export function ActivityLog({ history, labels }) {
    const { brand } = useTheme();
    return (
        <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {[...history].reverse().map((h, i) => (
                <Box component="li" key={i} sx={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 1.5, py: 1, borderBottom: `1px dashed ${brand.color.line}`, fontSize: 13 }}>
                    <Box sx={{ fontFamily: brand.font.mono, fontSize: 11.5, color: brand.color.inkMuted, pt: 0.2, whiteSpace: "nowrap" }}>{formatDate(h.ChangedOn, true)}</Box>
                    <Box>
                        <strong>{h.Status === "PAYMENT" ? "Payment" : h.Status === "PAYMENT_SENT" ? "Customer says they've paid" : labels[h.Status] || h.Status}</strong>
                        <Box component="span" sx={{ color: brand.color.inkMuted }}> · {h.ChangedByType === "CUSTOMER" ? "customer" : h.ChangedByType === "ADMIN" ? "you" : "system"}</Box>
                        {h.Note && <Box sx={{ color: brand.color.inkSoft }}>{h.Status === "PAYMENT_SENT" ? `Reference: ${h.Note}` : h.Note}</Box>}
                    </Box>
                </Box>
            ))}
        </Box>
    );
}

export const Field = ({ label, children }) => {
    const { brand } = useTheme();
    return (
        <Box>
            <Typography sx={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: brand.color.inkMuted, mb: 0.4 }}>{label}</Typography>
            <Box sx={{ fontSize: 14 }}>{children}</Box>
        </Box>
    );
};
