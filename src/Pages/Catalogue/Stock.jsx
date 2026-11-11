import { useEffect, useMemo, useState } from "react";
import { Box, Button, Drawer, IconButton, InputAdornment, MenuItem, TextField, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { useSearchParams } from "react-router-dom";

import BookCover from "../../components/BookCover/BookCover";
import { DataTable, FilterBar, FormDialog, PageHeader, Panel, SelectFilter, useToast } from "../../components/Kit/Kit";
import { adjustStock, getProduct, listProducts, stockLedger } from "../../services/admin";
import { formatDate } from "../../configurations/shopRules";

const REASONS = { RESTOCK: "Restock (new copies arrived)", DAMAGE: "Damaged / lost", CORRECTION: "Correction after counting" };
const REASON_LABEL = { ORDER: "Online order", CANCEL: "Order cancelled", REQUEST: "Request", RESTOCK: "Restock", DAMAGE: "Damage", CORRECTION: "Correction" };

export default function Stock() {
    const { brand } = useTheme();
    const toast = useToast();
    const [params, setParams] = useSearchParams();
    const [rows, setRows] = useState(null);
    const [q, setQ] = useState("");
    const filter = params.get("filter") || "";
    const [adjust, setAdjust] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [ledgerFor, setLedgerFor] = useState(null);
    const [ledger, setLedger] = useState([]);

    const load = () => listProducts({ q, stock: filter }).then(setRows);
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q, filter]);

    // Deep link from the product editor: /stock?product=<id>
    useEffect(() => {
        const id = params.get("product");
        if (id) getProduct(id).then(openLedger).catch(() => null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const openLedger = async (p) => {
        setLedgerFor(p);
        setLedger(await stockLedger(p.ProductId));
    };

    const save = async () => {
        setBusy(true);
        setError("");
        try {
            const updated = await adjustStock(adjust.product.ProductId, { change: adjust.sign * Math.abs(Number(adjust.qty)), reason: adjust.reason, note: adjust.note });
            toast(`Stock is now ${updated.StockQty}`);
            setAdjust(null);
            load();
            if (ledgerFor?.ProductId === updated.ProductId) openLedger(updated);
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    const startAdjust = (p, e) => {
        e?.stopPropagation();
        setError("");
        setAdjust({ product: p, sign: 1, qty: "", reason: "RESTOCK", note: "" });
    };

    const after = useMemo(() => (adjust ? adjust.product.StockQty + adjust.sign * (Math.abs(Number(adjust.qty)) || 0) : 0), [adjust]);

    return (
        <>
            <PageHeader title="Stock" subtitle="Online orders take stock automatically. Use Adjust for new arrivals, damage, or a count correction." />
            <Panel pad={false}>
                <FilterBar inCard>
                <TextField size="small" placeholder="Find a product" value={q} onChange={(e) => setQ(e.target.value)} sx={{ width: { xs: "100%", sm: 280 } }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> } }} />
                <SelectFilter label="Show" value={filter} onChange={(v) => setParams(v ? { filter: v } : {}, { replace: true })} options={[["", "All products"], ["low", "Running low"], ["out", "Out of stock"]]} />
            </FilterBar>
                <DataTable
                    loading={!rows}
                    rows={rows || []}
                    onRow={openLedger}
                    columns={[
                        { key: "t", label: "Product", render: (p) => <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}><Box sx={{ width: 30, flexShrink: 0 }}><BookCover product={p} mini /></Box><Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{p.Title}</Typography></Box> },
                        { key: "a", label: "Alert at", align: "right", render: (p) => p.LowStockAt },
                        { key: "s", label: "In stock", align: "right", render: (p) => <Box sx={{ fontWeight: 700, fontSize: 15, color: p.StockQty === 0 ? brand.color.danger : p.StockQty <= p.LowStockAt ? brand.color.warn : brand.color.ink }}>{p.StockQty}</Box> },
                        { key: "x", label: "", align: "right", render: (p) => <Button size="small" variant="outlined" onClick={(e) => startAdjust(p, e)} sx={{ bgcolor: brand.color.card }}>Adjust</Button> },
                    ]}
                />
            </Panel>

            <FormDialog open={Boolean(adjust)} title={`Adjust stock: ${adjust?.product.Title || ""}`} onClose={() => setAdjust(null)} onSubmit={save} busy={busy} error={error} submitLabel="Save adjustment">
                {adjust && (
                    <>
                        <TextField
                            select
                            size="small"
                            label="Reason"
                            value={adjust.reason}
                            onChange={(e) => setAdjust({ ...adjust, reason: e.target.value, sign: e.target.value === "RESTOCK" ? 1 : e.target.value === "DAMAGE" ? -1 : adjust.sign })}
                        >
                            {Object.entries(REASONS).map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}
                        </TextField>
                        <Box sx={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 1.5, alignItems: "start" }}>
                            <TextField select size="small" value={adjust.sign} disabled={adjust.reason !== "CORRECTION"} onChange={(e) => setAdjust({ ...adjust, sign: Number(e.target.value) })} sx={{ width: 110 }} slotProps={{ htmlInput: { "aria-label": "Add or remove" } }}>
                                <MenuItem value={1}>Add +</MenuItem>
                                <MenuItem value={-1}>Remove −</MenuItem>
                            </TextField>
                            <TextField size="small" label="How many" type="number" value={adjust.qty} onChange={(e) => setAdjust({ ...adjust, qty: e.target.value.replace(/\D/g, "") })} autoFocus slotProps={{ htmlInput: { min: 1 } }} helperText={`${adjust.product.StockQty} now → ${after} after`} error={after < 0} />
                        </Box>
                        <TextField size="small" label="Note (optional)" value={adjust.note} onChange={(e) => setAdjust({ ...adjust, note: e.target.value })} placeholder="E.g. supplier bill no., or what was damaged" />
                    </>
                )}
            </FormDialog>

            <Drawer anchor="right" open={Boolean(ledgerFor)} onClose={() => setLedgerFor(null)} slotProps={{ paper: { sx: { width: { xs: "100%", sm: 440 } } } }}>
                {ledgerFor && (
                    <Box sx={{ p: 2.5 }}>
                        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2 }}>
                            <Box>
                                <Typography variant="overline" sx={{ color: brand.color.inkMuted }}>Stock history</Typography>
                                <Typography variant="h5">{ledgerFor.Title}</Typography>
                            </Box>
                            <IconButton onClick={() => setLedgerFor(null)} aria-label="Close"><CloseRoundedIcon /></IconButton>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", my: 2, p: 2, bgcolor: brand.color.card, border: `1px solid ${brand.color.line}`, borderRadius: `${brand.radius.sm}px` }}>
                            <Box><Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>In stock now</Typography><Typography sx={{ fontSize: 26, fontWeight: 700 }}>{ledgerFor.StockQty}</Typography></Box>
                            <Button variant="contained" onClick={() => startAdjust(ledgerFor)}>Adjust</Button>
                        </Box>
                        <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
                            {ledger.map((l) => (
                                <Box component="li" key={l.EntryId} sx={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 2, alignItems: "center", py: 1.25, borderBottom: `1px solid ${brand.color.line}` }}>
                                    <Box>
                                        <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{REASON_LABEL[l.Reason]}</Typography>
                                        <Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>{formatDate(l.CreatedOn, true)}{l.Note ? ` · ${l.Note}` : ""}</Typography>
                                    </Box>
                                    <Typography sx={{ fontWeight: 700, color: l.Change > 0 ? brand.color.success : brand.color.danger, fontVariantNumeric: "tabular-nums" }}>{l.Change > 0 ? `+${l.Change}` : l.Change}</Typography>
                                    <Typography sx={{ fontSize: 12.5, color: brand.color.inkMuted, minWidth: 44, textAlign: "right" }}>= {l.QtyAfter}</Typography>
                                </Box>
                            ))}
                        </Box>
                    </Box>
                )}
            </Drawer>
        </>
    );
}
