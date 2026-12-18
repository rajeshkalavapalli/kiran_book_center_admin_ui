import { createContext, useCallback, useContext, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Skeleton, Snackbar, TextField, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";

import { toneOf } from "../../configurations/shopRules";

/* ---------------- page header ---------------- */
export function PageHeader({ kicker, title, subtitle, actions }) {
    const { brand } = useTheme();
    return (
        <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 2, flexWrap: "wrap", mb: 3 }}>
            <Box sx={{ minWidth: 0 }}>
                {kicker && <Typography sx={{ fontSize: 13, fontWeight: 600, color: brand.color.inkMuted, mb: 0.5 }}>{kicker}</Typography>}
                <Typography variant="h3" component="h1" sx={{ fontSize: { xs: 22, md: 26 }, letterSpacing: "-0.02em" }}>{title}</Typography>
                {subtitle && <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 0.5 }}>{subtitle}</Typography>}
            </Box>
            {actions && <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>{actions}</Box>}
        </Box>
    );
}

/* ---------------- panel (white card on the grey canvas) ---------------- */
export function Panel({ title, subtitle, action, children, sx, pad = true }) {
    const { brand } = useTheme();
    return (
        <Box sx={{ bgcolor: brand.color.card, border: `1px solid ${brand.color.line}`, borderRadius: `${brand.radius.md}px`, boxShadow: "0 1px 2px rgba(60,40,20,0.05)", minWidth: 0, overflow: "hidden", ...sx }}>
            {(title || action) && (
                <Box sx={{ px: 2.5, minHeight: 56, py: 1.25, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, borderBottom: `1px solid ${brand.color.line}` }}>
                    <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{title}</Typography>
                        {subtitle && <Typography sx={{ fontSize: 12.5, color: brand.color.inkMuted, mt: 0.1 }}>{subtitle}</Typography>}
                    </Box>
                    {action}
                </Box>
            )}
            <Box sx={{ p: pad ? 2.5 : 0 }}>{children}</Box>
        </Box>
    );
}

/* ---------------- status stamp ---------------- */
export function StatusStamp({ status, label, size = "sm" }) {
    const { brand } = useTheme();
    const c = brand.color;
    const tone = { info: ["#1D4ED8", "#EEF3FF"], action: [c.amberDark, c.amberMist], progress: [c.steelDark, c.steelMist], done: [c.accentDark, c.accentMist], muted: [c.inkMuted, c.surface] }[toneOf(status)];
    return (
        <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, px: 1.1, height: size === "lg" ? 28 : 24, borderRadius: `${brand.radius.pill}px`, color: tone[0], bgcolor: tone[1], fontSize: size === "lg" ? 13 : 12, fontWeight: 700, whiteSpace: "nowrap", fontFamily: brand.font.body }}>
            <Box component="span" sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: tone[0] }} />
            {label}
        </Box>
    );
}

export function PayTag({ status }) {
    const { brand } = useTheme();
    const map = { PAID: [brand.color.success, "Paid"], PENDING: [brand.color.warn, "Unpaid"], REFUNDED: [brand.color.inkMuted, "Refunded"] };
    const [colour, label] = map[status] || map.PENDING;
    return (
        <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.6, fontSize: 12.5, fontWeight: 700, color: colour, whiteSpace: "nowrap" }}>
            <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: colour }} />
            {label}
        </Box>
    );
}

/* ---------------- KPI card ---------------- */
// delta: % change vs the comparison period (positive = up). spark: numbers for a mini trend line.
export function StatTile({ label, value, note, tone = "ink", onClick, icon: Icon, delta, spark }) {
    const { brand } = useTheme();
    const accent = { ink: brand.color.inkSoft, warn: brand.color.warn, action: brand.color.accent, good: brand.color.success }[tone];
    const iconBg = { ink: brand.color.surface, warn: brand.color.amberMist, action: brand.color.accentMist, good: brand.color.successMist }[tone];
    return (
        <Box
            component={onClick ? "button" : "div"}
            onClick={onClick}
            sx={{ width: "100%", display: "flex", flexDirection: "column", textAlign: "left", font: "inherit", color: "inherit", cursor: onClick ? "pointer" : "default", p: 2.25, bgcolor: brand.color.card, border: `1px solid ${brand.color.line}`, borderRadius: `${brand.radius.md}px`, boxShadow: "0 1px 2px rgba(60,40,20,0.05)", minWidth: 0, transition: `border-color ${brand.motion.fast}, box-shadow ${brand.motion.base}`, "&:hover": onClick ? { borderColor: brand.color.lineStrong, boxShadow: brand.shadow.lift } : {} }}
        >
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 600, color: brand.color.inkMuted }}>{label}</Typography>
                {Icon && <Box sx={{ width: 32, height: 32, borderRadius: "9px", bgcolor: iconBg, color: accent, display: "grid", placeItems: "center" }}><Icon sx={{ fontSize: 18 }} /></Box>}
            </Box>
            <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 1, mt: 1.25 }}>
                <Typography sx={{ fontFamily: brand.font.display, fontSize: 26, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{value}</Typography>
                {spark && spark.length > 1 && <Sparkline values={spark} colour={tone === "warn" ? brand.color.warn : brand.color.accent} />}
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 0.75, minHeight: 20, flexWrap: "wrap" }}>
                {delta != null && Number.isFinite(delta) && (
                    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", px: 0.75, height: 20, borderRadius: 10, fontSize: 11.5, fontWeight: 800, bgcolor: delta >= 0 ? brand.color.successMist : brand.color.dangerMist, color: delta >= 0 ? brand.color.success : brand.color.danger }}>
                        {delta >= 0 ? "▲" : "▼"} {Math.abs(Math.round(delta))}%
                    </Box>
                )}
                {note && <Typography sx={{ fontSize: 12.5, color: brand.color.inkMuted }}>{note}</Typography>}
            </Box>
        </Box>
    );
}

// Tiny trend line (single series, no axes): the shape matters, not the values.
export function Sparkline({ values, colour, width = 84, height = 30 }) {
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const step = width / (values.length - 1);
    const y = (v) => height - 3 - ((v - min) / (max - min || 1)) * (height - 6);
    const pts = values.map((v, i) => `${(i * step).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    return (
        <Box component="svg" viewBox={`0 0 ${width} ${height}`} sx={{ width, height, flexShrink: 0 }} aria-hidden>
            <polyline points={`0,${height} ${pts} ${width},${height}`} fill={colour} opacity="0.08" stroke="none" />
            <polyline points={pts} fill="none" stroke={colour} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        </Box>
    );
}

/* ---------------- status tabs with counts ---------------- */
// tabs: [{ value, label, count }]
export function StatusTabs({ tabs, value, onChange }) {
    const { brand } = useTheme();
    return (
        <Box role="tablist" sx={{ display: "flex", gap: 0.5, overflowX: "auto", px: 1.5, borderBottom: `1px solid ${brand.color.line}`, scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
            {tabs.map((t) => {
                const on = t.value === value;
                return (
                    <Box
                        key={t.value}
                        component="button"
                        role="tab"
                        aria-selected={on}
                        onClick={() => onChange(t.value)}
                        sx={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 0.75, height: 48, px: 1.25, border: 0, bgcolor: "transparent", cursor: "pointer", font: "inherit", fontSize: 13.5, fontWeight: on ? 700 : 600, color: on ? brand.color.ink : brand.color.inkMuted, whiteSpace: "nowrap", "&:hover": { color: brand.color.ink }, "&::after": { content: '""', position: "absolute", left: 8, right: 8, bottom: -1, height: 2, borderRadius: 2, bgcolor: on ? brand.color.accent : "transparent" } }}
                    >
                        {t.label}
                        {t.count != null && (
                            <Box component="span" sx={{ minWidth: 20, height: 20, px: 0.6, borderRadius: 10, display: "grid", placeItems: "center", fontSize: 11.5, fontWeight: 800, bgcolor: on ? brand.color.ink : brand.color.surface, color: on ? brand.color.white : brand.color.inkMuted }}>{t.count}</Box>
                        )}
                    </Box>
                );
            })}
        </Box>
    );
}

/* ---------------- empty state ---------------- */
export function EmptyState({ icon: Icon, title, body, action }) {
    const { brand } = useTheme();
    return (
        <Box sx={{ textAlign: "center", py: 6, px: 2 }}>
            {Icon && <Box sx={{ width: 48, height: 48, mx: "auto", mb: 1.5, borderRadius: "14px", bgcolor: brand.color.surface, display: "grid", placeItems: "center", color: brand.color.inkMuted }}><Icon /></Box>}
            <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
            {body && <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 0.5, maxWidth: 360, mx: "auto" }}>{body}</Typography>}
            {action && <Box sx={{ mt: 2 }}>{action}</Box>}
        </Box>
    );
}

/* ---------------- table ---------------- */
// columns: [{ key, label, align, width, render(row) }]; onRow(row) makes rows clickable.
export function DataTable({ columns, rows, onRow, empty = "Nothing here yet.", loading, dense }) {
    const { brand } = useTheme();
    if (loading) return <Box sx={{ p: 2 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={38} />)}</Box>;
    if (!rows.length) return <EmptyState icon={InboxOutlinedIcon} title={empty} />;
    const cellPad = dense ? "9px 16px" : "13px 16px";
    return (
        <Box sx={{ overflowX: "auto" }}>
            <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                    <tr>
                        {columns.map((c) => (
                            <Box component="th" key={c.key} sx={{ textAlign: c.align || "left", p: cellPad, fontSize: 12, fontWeight: 700, color: brand.color.inkMuted, borderBottom: `1px solid ${brand.color.line}`, whiteSpace: "nowrap", width: c.width, bgcolor: brand.color.surface }}>
                                {c.label}
                            </Box>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r, i) => (
                        <Box
                            component="tr"
                            key={r.id ?? i}
                            onClick={onRow ? () => onRow(r) : undefined}
                            tabIndex={onRow ? 0 : undefined}
                            onKeyDown={onRow ? (e) => e.key === "Enter" && onRow(r) : undefined}
                            sx={{ cursor: onRow ? "pointer" : "default", "&:hover td": onRow ? { bgcolor: brand.color.surface } : {}, "&:last-of-type td": { borderBottom: 0 }, "&:focus-visible td": { bgcolor: brand.color.steelMist } }}
                        >
                            {columns.map((c) => (
                                <Box component="td" key={c.key} sx={{ textAlign: c.align || "left", p: cellPad, borderBottom: `1px solid ${brand.color.line}`, verticalAlign: "middle", fontVariantNumeric: c.align === "right" ? "tabular-nums" : "normal" }}>
                                    {c.render ? c.render(r) : r[c.key]}
                                </Box>
                            ))}
                        </Box>
                    ))}
                </tbody>
            </Box>
        </Box>
    );
}

/* ---------------- filters row ---------------- */
export function FilterBar({ children, inCard = false }) {
    const { brand } = useTheme();
    return <Box sx={{ display: "flex", gap: 1.25, flexWrap: "wrap", alignItems: "center", mb: inCard ? 0 : 2, p: inCard ? 1.75 : 0, borderBottom: inCard ? `1px solid ${brand.color.line}` : 0 }}>{children}</Box>;
}

export function SelectFilter({ label, value, onChange, options, width = 170 }) {
    return (
        <TextField select size="small" label={label} value={value} onChange={(e) => onChange(e.target.value)} sx={{ width }}>
            {options.map(([v, l]) => (
                <MenuItem key={v} value={v}>{l}</MenuItem>
            ))}
        </TextField>
    );
}

/* ---------------- dialogs ---------------- */
export function FormDialog({ open, title, children, onClose, onSubmit, submitLabel = "Save", busy, disabled, error, danger, maxWidth = "xs" }) {
    const { brand } = useTheme();
    return (
        <Dialog open={open} onClose={() => !busy && onClose()} maxWidth={maxWidth} fullWidth>
            <Box component="form" onSubmit={(e) => { e.preventDefault(); onSubmit(); }} noValidate>
                <DialogTitle sx={{ fontFamily: brand.font.display, fontWeight: 600 }}>{title}</DialogTitle>
                <DialogContent sx={{ display: "grid", gap: 2, pt: "8px !important" }}>
                    {children}
                    {error && <Alert severity="error">{error}</Alert>}
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2.5 }}>
                    <Button onClick={onClose} disabled={busy} sx={{ color: brand.color.inkSoft }}>Cancel</Button>
                    <Button type="submit" variant="contained" color={danger ? "primary" : "secondary"} disabled={busy || disabled}>{busy ? "Saving…" : submitLabel}</Button>
                </DialogActions>
            </Box>
        </Dialog>
    );
}

/* ---------------- toast ---------------- */
const ToastContext = createContext(() => {});
export function ToastProvider({ children }) {
    const { brand } = useTheme();
    const [toast, setToast] = useState(null);
    const show = useCallback((message, severity = "success") => setToast({ message, severity, id: Date.now() }), []);
    return (
        <ToastContext.Provider value={show}>
            {children}
            <Snackbar key={toast?.id} open={Boolean(toast)} autoHideDuration={3000} onClose={() => setToast(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
                <Alert severity={toast?.severity || "success"} variant="filled" onClose={() => setToast(null)} sx={{ bgcolor: toast?.severity === "error" ? brand.color.danger : brand.color.success, color: brand.color.white, "& .MuiAlert-icon, & .MuiAlert-action": { color: brand.color.white } }}>
                    {toast?.message}
                </Alert>
            </Snackbar>
        </ToastContext.Provider>
    );
}
export const useToast = () => useContext(ToastContext);

/* ---------------- money input ---------------- */
export const moneyInput = { slotProps: { input: { startAdornment: <Box component="span" sx={{ mr: 0.5, color: "text.secondary" }}>₹</Box> }, htmlInput: { inputMode: "decimal" } } };
