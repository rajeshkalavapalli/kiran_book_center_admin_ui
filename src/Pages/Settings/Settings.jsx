import { useEffect, useState } from "react";
import { Alert, Box, Button, Chip, FormControlLabel, MenuItem, Skeleton, Switch, Tab, Tabs, TextField, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";

import { PageHeader, Panel, moneyInput, useToast } from "../../components/Kit/Kit";
import { getSettings, saveSettings, saveZones } from "../../services/admin";
import { INDIAN_STATES } from "../../configurations/shopRules";

// GST state codes (first two digits of a GSTIN).
const STATE_CODES = { "Andhra Pradesh": "37", Telangana: "36", Karnataka: "29", "Tamil Nadu": "33", Maharashtra: "27", Kerala: "32", Odisha: "21", Delhi: "07", "West Bengal": "19", Gujarat: "24", "Uttar Pradesh": "09", Rajasthan: "08", "Madhya Pradesh": "23", Bihar: "10", Punjab: "03", Haryana: "06", Goa: "30", Assam: "18", Chhattisgarh: "22", Jharkhand: "20", Uttarakhand: "05", "Himachal Pradesh": "02", "Jammu and Kashmir": "01", Puducherry: "34" };

export default function Settings() {
    const { brand } = useTheme();
    const toast = useToast();
    const [tab, setTab] = useState(0);
    const [s, setS] = useState(null);
    const [zones, setZones] = useState([]);
    const [pins, setPins] = useState([]);
    const [pinInput, setPinInput] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        getSettings().then((d) => {
            setS(d.settings);
            setZones(d.zones);
            setPins(d.pincodes);
        });
    }, []);

    if (!s) return <Skeleton variant="rounded" height={400} />;

    const set = (k) => (e) => setS({ ...s, [k]: e.target.type === "checkbox" ? String(e.target.checked) : e.target.value });
    const tf = (k, label, extra = {}) => <TextField size="small" label={label} value={s[k] || ""} onChange={set(k)} fullWidth {...extra} />;
    const sw = (k, label, hint) => <FormControlLabel control={<Switch checked={s[k] === "true"} onChange={set(k)} />} label={<Typography variant="body2"><strong>{label}</strong>{hint && <><br /><Box component="span" sx={{ color: brand.color.inkMuted }}>{hint}</Box></>}</Typography>} sx={{ alignItems: "flex-start", m: 0, "& .MuiSwitch-root": { mt: -0.5 } }} />;
    const grid2 = { display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 };

    const save = async () => {
        setBusy(true);
        setError("");
        try {
            if (tab === 3) {
                const d = await saveZones(zones, pins);
                setZones(d.zones);
                setPins(d.pincodes);
            } else {
                setS(await saveSettings(s));
            }
            toast("Settings saved");
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    const addPins = () => {
        const found = pinInput.split(/[\s,]+/).map((p) => p.trim()).filter(Boolean);
        setPins((ps) => [...new Set([...ps, ...found])].sort());
        setPinInput("");
    };

    return (
        <>
            <PageHeader title="Settings" subtitle="Details shown on the website and printed on invoices." actions={<Button variant="contained" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>} />
            <Tabs value={tab} onChange={(_, v) => { setTab(v); setError(""); }} variant="scrollable" sx={{ mb: 2.5, borderBottom: `1px solid ${brand.color.line}`, "& .MuiTab-root": { textTransform: "none", fontWeight: 600 } }}>
                <Tab label="Shop details" />
                <Tab label="GST & invoices" />
                <Tab label="Payments" />
                <Tab label="Delivery" />
            </Tabs>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            {tab === 0 && (
                <Box sx={{ display: "grid", gap: 2.5, maxWidth: 820 }}>
                    <Panel title="Shop">
                        <Box sx={{ display: "grid", gap: 2 }}>
                            <Box sx={grid2}>{tf("shop.name", "Shop name")}{tf("shop.tagline", "Tagline")}</Box>
                            {tf("shop.addressLine1", "Address line 1")}
                            {tf("shop.addressLine2", "Area / landmark")}
                            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr 140px" }, gap: 2 }}>
                                {tf("shop.city", "City")}
                                <TextField select size="small" label="State" value={s["shop.state"]} onChange={(e) => setS({ ...s, "shop.state": e.target.value, "shop.stateCode": STATE_CODES[e.target.value] || s["shop.stateCode"] })}>
                                    {INDIAN_STATES.map((st) => <MenuItem key={st} value={st}>{st}</MenuItem>)}
                                </TextField>
                                {tf("shop.pincode", "Pincode", { slotProps: { htmlInput: { inputMode: "numeric", maxLength: 6 } } })}
                            </Box>
                            {tf("shop.mapUrl", "Google Maps link", { helperText: "Shown on the Contact page." })}
                        </Box>
                    </Panel>
                    <Panel title="Contact">
                        <Box sx={grid2}>
                            {tf("shop.phone", "Main phone (calls)")}
                            {tf("shop.whatsapp", "WhatsApp chat number", { helperText: "Used by the WhatsApp buttons. Country code + number, digits only: 91XXXXXXXXXX" })}
                            {tf("shop.phone2", "WhatsApp number 1 (shown)")}
                            {tf("shop.phone3", "WhatsApp number 2 (shown)")}
                            {tf("shop.email", "Email")}
                            {tf("shop.hours", "Opening hours")}
                        </Box>
                    </Panel>
                    <Panel title="Logo">
                        <Typography variant="body2" sx={{ color: brand.color.inkMuted }}>Upload arrives with the admin API. Until then the website uses the placeholder shelf mark.</Typography>
                    </Panel>
                </Box>
            )}

            {tab === 1 && (
                <Panel title="GST" sx={{ maxWidth: 820 }}>
                    <Box sx={{ display: "grid", gap: 2 }}>
                        <Box sx={grid2}>
                            {tf("gst.gstin", "Shop GSTIN", { helperText: "15 characters. Printed on every invoice.", slotProps: { htmlInput: { style: { fontFamily: brand.font.mono, textTransform: "uppercase" }, maxLength: 15 } } })}
                            {tf("shop.stateCode", "State code", { helperText: `${s["shop.state"]}: first two digits of the GSTIN`, slotProps: { htmlInput: { maxLength: 2 } } })}
                        </Box>
                        <Box sx={grid2}>
                            {tf("gst.invoicePrefix", "Invoice number prefix", { helperText: `Invoices look like ${s["gst.invoicePrefix"] || "KBC"}/26-27/0001. They restart at 0001 each April.` })}
                        </Box>
                        <Alert severity="info">Same state as the shop ({s["shop.state"]}) → CGST + SGST. Other states → IGST. Prices on the website include GST.</Alert>
                    </Box>
                </Panel>
            )}

            {tab === 2 && (
                <Box sx={{ display: "grid", gap: 2.5, maxWidth: 820 }}>
                    <Panel title="Payment options at checkout">
                        <Box sx={{ display: "grid", gap: 2 }}>
                            {sw("payment.codEnabled", "Cash on delivery / pay at shop")}
                            {sw("payment.upiLaterEnabled", "Pay later via UPI", "Customer pays to your UPI ID after ordering; you record the UTR.")}
                            {sw("order.pickupEnabled", "Pickup from shop")}
                            <FormControlLabel disabled control={<Switch checked={false} />} label={<Typography variant="body2"><strong>Online payment (Razorpay: UPI & cards)</strong><br /><Box component="span" sx={{ color: brand.color.inkMuted }}>On hold. Switched on once the Razorpay account is ready.</Box></Typography>} sx={{ alignItems: "flex-start", m: 0 }} />
                        </Box>
                    </Panel>
                    <Panel title="UPI & bank details shown to customers">
                        <Box sx={{ display: "grid", gap: 2 }}>
                            <Box sx={grid2}>{tf("payment.upiId", "UPI ID", { placeholder: "kiranbooks@okbank" })}{tf("payment.upiName", "Name on UPI")}</Box>
                            <Box sx={grid2}>{tf("payment.bankName", "Bank name")}{tf("payment.bankHolder", "Account holder")}</Box>
                            <Box sx={grid2}>{tf("payment.bankAccount", "Account number")}{tf("payment.bankIfsc", "IFSC", { slotProps: { htmlInput: { style: { textTransform: "uppercase" }, maxLength: 11 } } })}</Box>
                            <Typography variant="body2" sx={{ color: brand.color.inkMuted }}>UPI QR image upload arrives with the admin API.</Typography>
                        </Box>
                    </Panel>
                </Box>
            )}

            {tab === 3 && (
                <Box sx={{ display: "grid", gap: 2.5, maxWidth: 900 }}>
                    <Panel title="Delivery charges" pad={false}>
                        <Box sx={{ p: 2.25, display: "grid", gap: 2 }}>
                            {zones.map((z, i) => (
                                <Box key={z.Code} sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "1.4fr 1fr 1fr 0.8fr auto" }, gap: 1.5, alignItems: "center", pb: 2, borderBottom: i < zones.length - 1 ? `1px dashed ${brand.color.line}` : 0 }}>
                                    <Box sx={{ gridColumn: { xs: "1 / -1", md: "auto" } }}>
                                        <Typography sx={{ fontWeight: 700 }}>{z.Name}</Typography>
                                        <Typography variant="caption" sx={{ color: brand.color.inkMuted }}>{z.Code === "LOCAL" ? "Pincodes in the list below" : z.Code === "STATE" ? `Anywhere in ${s["shop.state"]}` : "Rest of India"}</Typography>
                                    </Box>
                                    <TextField size="small" label="Charge" value={z.Charge} onChange={(e) => setZones(zones.map((x) => (x.Code === z.Code ? { ...x, Charge: e.target.value.replace(/[^\d.]/g, "") } : x)))} {...moneyInput} />
                                    <TextField size="small" label="Free above" value={z.FreeAbove ?? ""} onChange={(e) => setZones(zones.map((x) => (x.Code === z.Code ? { ...x, FreeAbove: e.target.value.replace(/[^\d.]/g, "") } : x)))} helperText="Empty = never free" {...moneyInput} />
                                    <TextField size="small" label="Days" value={z.EtaDays || ""} onChange={(e) => setZones(zones.map((x) => (x.Code === z.Code ? { ...x, EtaDays: e.target.value } : x)))} placeholder="2-4" />
                                    <FormControlLabel control={<Switch checked={z.IsActive !== false} onChange={(e) => setZones(zones.map((x) => (x.Code === z.Code ? { ...x, IsActive: e.target.checked } : x)))} />} label="On" sx={{ m: 0 }} />
                                </Box>
                            ))}
                        </Box>
                    </Panel>
                    <Panel title={`Local delivery pincodes (${pins.length})`}>
                        <Box sx={{ display: "flex", gap: 1, mb: 2, flexWrap: "wrap" }}>
                            <TextField size="small" placeholder="Type pincodes, separated by commas" value={pinInput} onChange={(e) => setPinInput(e.target.value.replace(/[^\d,\s]/g, ""))} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addPins())} sx={{ flex: 1, minWidth: 220 }} />
                            <Button variant="outlined" onClick={addPins} sx={{ bgcolor: brand.color.card }}>Add</Button>
                        </Box>
                        <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap" }}>
                            {pins.map((p) => <Chip key={p} label={p} onDelete={() => setPins(pins.filter((x) => x !== p))} sx={{ fontFamily: brand.font.mono, bgcolor: brand.color.bg, border: `1px solid ${brand.color.line}` }} />)}
                            {!pins.length && <Typography variant="body2" sx={{ color: brand.color.inkMuted }}>No local pincodes yet: every address is charged the state or national rate.</Typography>}
                        </Box>
                    </Panel>
                </Box>
            )}
        </>
    );
}
